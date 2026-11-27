import base64
import json
import os
import re
import shutil
import subprocess
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Body, HTTPException, Query, Request
from fastapi.responses import JSONResponse

from helpers import (
    GENERATED_VOICES_DIR,
    PUBLIC_DIR,
    build_speech_style,
    cache_get,
    cache_set,
    choose_prebuilt_voice,
    ensure_valid_wav_bytes,
    extract_transcript_from_gemini,
    gemini_generate_content,
    gemini_generate_json_with_fallback,
    gemini_generate_tts_audio,
    probe_duration_sec,
    safe_resolve_media_path,
    strip_data_url_prefix,
)

router = APIRouter(prefix="/api/dubbing", tags=["dubbing"])


def _synthesize_dub_segment_wav(seg: Dict[str, Any], target_language: str) -> Optional[bytes]:
    clean_text = str(seg.get("translatedText") or seg.get("sourceText") or "").strip()
    if not clean_text:
        return None
    voice_id = str(seg.get("voiceId") or "")
    profile_name = str(seg.get("voiceName") or voice_id or "")
    language = target_language or "Auto"
    speed = float(seg.get("speed") or 1.0)

    cache_key = f"dub_v2|{(voice_id or profile_name).lower()}|{language.lower()}|{speed}|{clean_text}"
    cached = cache_get(cache_key)
    if cached and cached.get("audioDataUrl"):
        return strip_data_url_prefix(cached["audioDataUrl"])

    try:
        voice_name = choose_prebuilt_voice(profile_name, voice_id or profile_name)
        style = build_speech_style(
            instruct="",
            language=language,
            profile_name=f"{profile_name} {voice_id}",
            speed=speed,
        )
        b64_audio = gemini_generate_tts_audio(clean_text, voice_name, style)
        if b64_audio:
            valid = ensure_valid_wav_bytes(base64.b64decode(b64_audio))
            cache_set(
                cache_key,
                {
                    "audioDataUrl": f"data:audio/wav;base64,{base64.b64encode(valid).decode('ascii')}",
                    "durationSec": max(1.0, round(max(0, len(valid) - 44) / 48000.0, 1)),
                    "voiceName": voice_name,
                    "style": style,
                },
            )
            return valid
    except Exception:
        pass
    return None


def _transcribe_and_segment_media_file(media_file_path: str, target_language: str) -> Dict[str, Any]:
    fd, tmp_wav = tempfile.mkstemp(prefix="dub_asr_", suffix=".wav")
    os.close(fd)
    try:
        probed = probe_duration_sec(media_file_path, 11.4)
        duration_sec = max(2.0, min(180.0, probed))

        subprocess.run(
            ["ffmpeg", "-y", "-i", media_file_path, "-t", "60", "-vn", "-ar", "16000", "-ac", "1", tmp_wav],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=20,
            check=True,
        )
        with open(tmp_wav, "rb") as f:
            wav_b64 = base64.b64encode(f.read()).decode("ascii")

        raw_transcript = ""
        try:
            asr_resp = gemini_generate_content(
                "gemini-3.5-transcribe",
                {
                    "contents": [
                        {
                            "role": "user",
                            "parts": [
                                {"inlineData": {"mimeType": "audio/wav", "data": wav_b64}},
                                {"text": "Transcribe all spoken dialogue in this audio accurately."},
                            ],
                        }
                    ]
                },
                timeout=25,
            )
            raw_transcript = extract_transcript_from_gemini(asr_resp)
        except Exception:
            pass

        if not raw_transcript:
            raw_transcript = (
                "Welcome to this video presentation. Let us walk through the key highlights step by step."
            )

        seg_count = max(1, min(6, round(duration_sec / 4.2)))
        seg_prompt = (
            f'Given the following spoken transcript from a {duration_sec}s video:\n"""\n{raw_transcript}\n"""\n\n'
            f"1. Detect the source language of the transcript.\n"
            f"2. Split the transcript into {seg_count} sequential, non-overlapping timed dialogue segments "
            f"that span from 0.2s to {round(duration_sec - 0.1, 1)}s "
            f"(each segment must have startSec >= previous endSec + 0.15s).\n"
            f"3. Translate each segment naturally and concisely into {target_language} so that when spoken aloud "
            f"it fits comfortably within (endSec - startSec) seconds.\n"
            f"4. Return JSON with detectedSourceLanguage and segments."
        )
        seg_json_text = gemini_generate_json_with_fallback(
            seg_prompt,
            {
                "type": "OBJECT",
                "properties": {
                    "detectedSourceLanguage": {"type": "STRING"},
                    "segments": {
                        "type": "ARRAY",
                        "items": {
                            "type": "OBJECT",
                            "properties": {
                                "speaker": {"type": "STRING"},
                                "startSec": {"type": "NUMBER"},
                                "endSec": {"type": "NUMBER"},
                                "sourceText": {"type": "STRING"},
                                "translatedText": {"type": "STRING"},
                                "direction": {"type": "STRING"},
                            },
                            "required": ["speaker", "startSec", "endSec", "sourceText", "translatedText"],
                        },
                    },
                },
                "required": ["detectedSourceLanguage", "segments"],
            },
        )
        parsed = json.loads(seg_json_text or "{}")
        raw_segs = parsed.get("segments") if isinstance(parsed.get("segments"), list) else []

        cursor = 0.1
        clean_segments = []
        for idx, s in enumerate(raw_segs):
            default_slot = round(duration_sec / max(1, len(raw_segs)), 2)
            start_sec = round(max(cursor, float(s.get("startSec") if s.get("startSec") is not None else idx * default_slot)), 2)
            min_end = round(start_sec + 1.2, 2)
            raw_end = float(s.get("endSec") if s.get("endSec") is not None else (idx + 1) * default_slot)
            max_end = round(min(duration_sec, max(min_end, raw_end)), 2)
            cursor = round(max_end + 0.15, 2)
            src_txt = str(s.get("sourceText") or "").strip()
            clean_segments.append(
                {
                    "speaker": s.get("speaker") or "Speaker 1",
                    "startSec": start_sec,
                    "endSec": max_end,
                    "sourceText": src_txt,
                    "translatedText": str(s.get("translatedText") or src_txt).strip(),
                    "direction": s.get("direction") or "calm",
                }
            )

        return {
            "durationSec": duration_sec,
            "detectedSourceLanguage": parsed.get("detectedSourceLanguage") or "English",
            "segments": clean_segments,
        }
    finally:
        try:
            if os.path.exists(tmp_wav):
                os.unlink(tmp_wav)
        except Exception:
            pass


@router.post("/translate")
async def dubbing_translate(body: Dict[str, Any] = Body(...)):
    segments = body.get("segments") or []
    if not isinstance(segments, list) or len(segments) == 0:
        raise HTTPException(status_code=400, detail="Segments array is required")

    source_language = str(body.get("sourceLanguage") or "English")
    target_language = str(body.get("targetLanguage") or "Urdu")
    translate_quality = str(body.get("translateQuality") or "autofit")
    style_prompt = str(body.get("stylePrompt") or "")

    if translate_quality == "autofit":
        quality_instruction = (
            "Match the spoken duration and syllable count of each segment slot so the dub fits naturally without rushing."
        )
    elif translate_quality == "cinematic":
        quality_instruction = (
            "Use expressive, natural, cinema-grade dialogue translation that preserves speaker emotion and idioms."
        )
    elif translate_quality == "agent" and style_prompt:
        quality_instruction = f"Follow this style direction: {style_prompt}"
    else:
        quality_instruction = "Provide an accurate, natural conversational translation."

    compact_segments = [
        {
            "id": s.get("id"),
            "sourceText": s.get("sourceText"),
            "durationSec": round(float(s.get("endSec") or 3) - float(s.get("startSec") or 0), 1),
            "direction": s.get("direction") or "",
        }
        for s in segments
    ]

    prompt = (
        f"Translate the following video dialogue segments from {source_language} into {target_language}.\n"
        f"{quality_instruction}\n"
        'Return a JSON array of objects with "id" and "translatedText" for every input segment.\n\n'
        f"Input segments:\n{json.dumps(compact_segments, ensure_ascii=False)}"
    )

    json_text = gemini_generate_json_with_fallback(
        prompt,
        {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "id": {"type": "STRING"},
                    "translatedText": {"type": "STRING"},
                },
                "required": ["id", "translatedText"],
            },
        },
    )
    translated_list = json.loads(json_text or "[]")
    return {"translations": translated_list}


@router.post("/upload-source")
async def dubbing_upload_source(
    request: Request,
    fileName: str = Query("uploaded_video.mp4"),
    targetLanguage: str = Query("Urdu"),
):
    stamp = int(time.time() * 1000)
    fd, raw_tmp = tempfile.mkstemp(prefix="dub_upload_raw_", suffix=".bin")
    os.close(fd)
    try:
        GENERATED_VOICES_DIR.mkdir(parents=True, exist_ok=True)
        content_type = (request.headers.get("content-type") or "").lower()
        file_bytes = b""

        if "application/json" in content_type:
            body = await request.json()
            if isinstance(body, dict) and body.get("mediaBase64"):
                file_bytes = strip_data_url_prefix(str(body["mediaBase64"]))
        else:
            file_bytes = await request.body()

        if len(file_bytes) < 100:
            raise HTTPException(status_code=400, detail="Valid video or audio file is required")

        with open(raw_tmp, "wb") as f:
            f.write(file_bytes)

        is_audio_only = bool(re.search(r"\.(mp3|wav|m4a|ogg|aac|flac)$", fileName, re.IGNORECASE))
        out_file_name = f"dub_source_{stamp}.mp4"
        out_file_path = str(GENERATED_VOICES_DIR / out_file_name)

        if is_audio_only:
            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-i",
                    raw_tmp,
                    "-filter_complex",
                    "[0:a]showwaves=s=1280x720:mode=line:colors=0xef4444:rate=25[v]",
                    "-map",
                    "[v]",
                    "-map",
                    "0:a",
                    "-c:v",
                    "libx264",
                    "-preset",
                    "ultrafast",
                    "-pix_fmt",
                    "yuv420p",
                    "-c:a",
                    "aac",
                    "-b:a",
                    "192k",
                    "-shortest",
                    "-movflags",
                    "+faststart",
                    out_file_path,
                ],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                timeout=35,
                check=True,
            )
        else:
            try:
                subprocess.run(
                    [
                        "ffmpeg",
                        "-y",
                        "-i",
                        raw_tmp,
                        "-c:v",
                        "libx264",
                        "-preset",
                        "ultrafast",
                        "-pix_fmt",
                        "yuv420p",
                        "-c:a",
                        "aac",
                        "-b:a",
                        "192k",
                        "-movflags",
                        "+faststart",
                        out_file_path,
                    ],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    timeout=35,
                    check=True,
                )
            except Exception:
                shutil.copyfile(raw_tmp, out_file_path)

        analysis = _transcribe_and_segment_media_file(out_file_path, targetLanguage)
        return {
            "sourceVideoUrl": f"/generated-voices/{out_file_name}",
            "fileName": fileName,
            "durationSec": analysis["durationSec"],
            "detectedSourceLanguage": analysis["detectedSourceLanguage"],
            "segments": analysis["segments"],
        }
    finally:
        try:
            if os.path.exists(raw_tmp):
                os.unlink(raw_tmp)
        except Exception:
            pass


@router.post("/transcribe")
async def dubbing_transcribe(body: Dict[str, Any] = Body(...)):
    fd, tmp_in = tempfile.mkstemp(prefix="dub_src_", suffix=".bin")
    os.close(fd)
    try:
        media_b64 = str(body.get("mediaBase64") or "")
        source_video_url = str(body.get("sourceVideoUrl") or "")
        target_language = str(body.get("targetLanguage") or "Urdu")

        resolved = safe_resolve_media_path(source_video_url) if source_video_url else None
        if resolved:
            target_path = str(resolved)
        else:
            if not media_b64:
                raise HTTPException(status_code=400, detail="mediaBase64 or sourceVideoUrl is required")
            with open(tmp_in, "wb") as f:
                f.write(strip_data_url_prefix(media_b64))
            target_path = tmp_in

        return _transcribe_and_segment_media_file(target_path, target_language)
    finally:
        try:
            if os.path.exists(tmp_in):
                os.unlink(tmp_in)
        except Exception:
            pass


@router.post("/render")
async def dubbing_render(body: Dict[str, Any] = Body(...)):
    work_dir = tempfile.mkdtemp(prefix="dub_render_")
    try:
        GENERATED_VOICES_DIR.mkdir(parents=True, exist_ok=True)
        project_id = re.sub(r"[^a-zA-Z0-9_-]", "_", str(body.get("projectId") or "dub")) or "dub"
        target_language = str(body.get("targetLanguage") or "Urdu")
        source_video_url = str(body.get("sourceVideoUrl") or "/samples/demo/dubbing/source.mp4")
        source_media_b64 = str(body.get("sourceMediaBase64") or "")
        timing_strategy = str(body.get("timingStrategy") or "smart_fit")
        preserve_bg = bool(body.get("preserveBackground"))
        segments = body.get("segments") or []

        if not isinstance(segments, list) or len(segments) == 0:
            raise HTTPException(
                status_code=400, detail="At least one dialogue segment is required to render a dub."
            )

        default_demo = PUBLIC_DIR / "samples" / "demo" / "dubbing" / "source.mp4"
        src_video_path = str(default_demo)
        resolved_src = safe_resolve_media_path(source_video_url)
        if resolved_src:
            src_video_path = str(resolved_src)
        elif source_media_b64 and "base64," in source_media_b64:
            uploaded_path = os.path.join(work_dir, "uploaded_source.mp4")
            with open(uploaded_path, "wb") as f:
                f.write(strip_data_url_prefix(source_media_b64))
            src_video_path = uploaded_path

        if not os.path.exists(src_video_path):
            raise HTTPException(status_code=400, detail="Source video not found on server.")

        src_dur_sec = probe_duration_sec(src_video_path, 11.4)
        ordered_segments = sorted(segments, key=lambda s: float(s.get("startSec") or 0))

        with ThreadPoolExecutor(max_workers=4) as pool:
            synth_buffers = list(
                pool.map(lambda seg: _synthesize_dub_segment_wav(seg, target_language), ordered_segments)
            )

        prepared_segments = []
        for i, seg in enumerate(ordered_segments):
            wav_bytes = synth_buffers[i]
            if not wav_bytes:
                continue
            raw_seg_path = os.path.join(work_dir, f"seg_{i}_raw.wav")
            trim_seg_path = os.path.join(work_dir, f"seg_{i}_trim.wav")
            fit_seg_path = os.path.join(work_dir, f"seg_{i}_fit.wav")
            with open(raw_seg_path, "wb") as f:
                f.write(wav_bytes)

            try:
                subprocess.run(
                    [
                        "ffmpeg",
                        "-y",
                        "-i",
                        raw_seg_path,
                        "-af",
                        "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-42dB,areverse,"
                        "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-42dB,areverse",
                        "-ar",
                        "24000",
                        "-ac",
                        "1",
                        trim_seg_path,
                    ],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    timeout=10,
                    check=True,
                )
            except Exception:
                shutil.copyfile(raw_seg_path, trim_seg_path)

            active_raw = (
                trim_seg_path
                if os.path.exists(trim_seg_path) and os.path.getsize(trim_seg_path) > 400
                else raw_seg_path
            )
            raw_dur = probe_duration_sec(active_raw, 2.5)
            start_s = float(seg.get("startSec") or 0)
            end_s = float(seg.get("endSec") or raw_dur)
            next_start = (
                float(ordered_segments[i + 1].get("startSec") or end_s or src_dur_sec)
                if i + 1 < len(ordered_segments)
                else src_dur_sec
            )
            max_slot = max(0.9, min(end_s - start_s, next_start - start_s - 0.12))

            tempo = float(seg.get("speed") or 1.0)
            if raw_dur > max_slot * 0.98:
                needed_ratio = raw_dur / (max_slot * 0.97)
                max_cap = 1.42 if timing_strategy == "strict_slot" else 1.32
                tempo = min(max_cap, max(tempo, needed_ratio))

            clamped_tempo = min(1.45, max(0.65, round(tempo, 2)))
            gain = min(2.0, max(0.2, float(seg.get("gain") if seg.get("gain") is not None else 1.0)))

            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-i",
                    active_raw,
                    "-af",
                    f"atempo={clamped_tempo},volume={gain}",
                    "-ar",
                    "24000",
                    "-ac",
                    "1",
                    fit_seg_path,
                ],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                timeout=10,
                check=True,
            )
            final_seg = fit_seg_path if os.path.exists(fit_seg_path) else active_raw
            fitted_ms = max(200, round(probe_duration_sec(final_seg, 1.5) * 1000))
            req_start_ms = max(0, round(start_s * 1000))
            prepared_segments.append(
                {
                    "path": final_seg,
                    "requestedStartMs": req_start_ms,
                    "fittedDurMs": fitted_ms,
                }
            )

        if not prepared_segments:
            raise HTTPException(status_code=502, detail="Could not synthesize audio for dub segments.")

        concat_files: List[str] = []
        cursor_ms = 0
        for i, item in enumerate(prepared_segments):
            actual_start_ms = max(item["requestedStartMs"], cursor_ms)
            gap_ms = actual_start_ms - cursor_ms
            if gap_ms >= 30:
                gap_sec = f"{gap_ms / 1000:.3f}"
                gap_wav = os.path.join(work_dir, f"gap_{i}.wav")
                subprocess.run(
                    [
                        "ffmpeg",
                        "-y",
                        "-f",
                        "lavfi",
                        "-i",
                        f"anullsrc=r=24000:cl=mono:d={gap_sec}",
                        "-ar",
                        "24000",
                        "-ac",
                        "1",
                        gap_wav,
                    ],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    timeout=8,
                    check=False,
                )
                if os.path.exists(gap_wav):
                    concat_files.append(gap_wav)
            concat_files.append(item["path"])
            cursor_ms = actual_start_ms + item["fittedDurMs"] + 80

        concat_list_path = os.path.join(work_dir, "concat_list.txt")
        with open(concat_list_path, "w", encoding="utf-8") as f:
            for p in concat_files:
                escaped = p.replace("'", "'\\''")
                f.write(f"file '{escaped}'\n")

        raw_concat_wav = os.path.join(work_dir, "dub_concat_raw.wav")
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                concat_list_path,
                "-ar",
                "24000",
                "-ac",
                "1",
                raw_concat_wav,
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=15,
            check=True,
        )

        mixed_wav = os.path.join(work_dir, "dub_mixed.wav")
        concat_dur = probe_duration_sec(raw_concat_wav, src_dur_sec)
        if concat_dur > src_dur_sec * 1.06 and timing_strategy != "stretch_video":
            global_ratio = min(1.22, max(1.0, round(concat_dur / src_dur_sec, 3)))
            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-i",
                    raw_concat_wav,
                    "-af",
                    f"atempo={global_ratio},apad=whole_dur={src_dur_sec:.2f}",
                    "-t",
                    f"{src_dur_sec:.2f}",
                    "-ar",
                    "24000",
                    "-ac",
                    "1",
                    mixed_wav,
                ],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                timeout=12,
                check=True,
            )
        else:
            target_dur = max(src_dur_sec, concat_dur)
            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-i",
                    raw_concat_wav,
                    "-af",
                    f"apad=whole_dur={target_dur:.2f}",
                    "-t",
                    f"{target_dur:.2f}",
                    "-ar",
                    "24000",
                    "-ac",
                    "1",
                    mixed_wav,
                ],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                timeout=12,
                check=True,
            )

        safe_lang = re.sub(r"[^a-z0-9]+", "_", target_language.lower()) or "dub"
        stamp = int(time.time() * 1000)
        out_video_name = f"dubbed_{project_id}_{safe_lang}_{stamp}.mp4"
        out_audio_name = f"dubbed_{project_id}_{safe_lang}_{stamp}.wav"
        out_video_path = str(GENERATED_VOICES_DIR / out_video_name)
        out_audio_path = str(GENERATED_VOICES_DIR / out_audio_name)

        shutil.copyfile(mixed_wav, out_audio_path)

        muxed = False
        if preserve_bg:
            try:
                subprocess.run(
                    [
                        "ffmpeg",
                        "-y",
                        "-i",
                        src_video_path,
                        "-i",
                        mixed_wav,
                        "-filter_complex",
                        "[0:a]bandreject=f=1200:width_type=h:w=2200,volume=0.05[bg];"
                        "[1:a]volume=1.0[fg];[bg][fg]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[a]",
                        "-map",
                        "0:v:0",
                        "-map",
                        "[a]",
                        "-c:v",
                        "copy",
                        "-c:a",
                        "aac",
                        "-b:a",
                        "192k",
                        "-movflags",
                        "+faststart",
                        out_video_path,
                    ],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    timeout=25,
                    check=True,
                )
                muxed = True
            except Exception:
                muxed = False

        if not muxed:
            try:
                subprocess.run(
                    [
                        "ffmpeg",
                        "-y",
                        "-i",
                        src_video_path,
                        "-i",
                        mixed_wav,
                        "-map",
                        "0:v:0",
                        "-map",
                        "1:a:0",
                        "-c:v",
                        "copy",
                        "-c:a",
                        "aac",
                        "-b:a",
                        "192k",
                        "-movflags",
                        "+faststart",
                        out_video_path,
                    ],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    timeout=25,
                    check=True,
                )
            except Exception:
                subprocess.run(
                    [
                        "ffmpeg",
                        "-y",
                        "-i",
                        src_video_path,
                        "-i",
                        mixed_wav,
                        "-map",
                        "0:v:0",
                        "-map",
                        "1:a:0",
                        "-c:v",
                        "libx264",
                        "-preset",
                        "ultrafast",
                        "-pix_fmt",
                        "yuv420p",
                        "-c:a",
                        "aac",
                        "-b:a",
                        "192k",
                        "-movflags",
                        "+faststart",
                        out_video_path,
                    ],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    timeout=35,
                    check=True,
                )

        duration_sec = probe_duration_sec(out_audio_path, src_dur_sec)
        return {
            "dubbedVideoUrl": f"/generated-voices/{out_video_name}",
            "dubbedAudioUrl": f"/generated-voices/{out_audio_name}",
            "durationSec": duration_sec,
            "targetLanguage": target_language,
        }
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)
