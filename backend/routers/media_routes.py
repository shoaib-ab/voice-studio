import io
import os
import re
import shutil
import subprocess
import tempfile
import time
from typing import Any, Dict, List

from fastapi import APIRouter, HTTPException, Query, Request
from fastapi.responses import Response
from PIL import Image, ImageOps

try:
    from pillow_heif import register_heif_opener
    register_heif_opener()
except ImportError:
    pass

from helpers import (
    GENERATED_VOICES_DIR,
    PUBLIC_DIR,
    get_babar_clean_8s_wav,
    probe_duration_sec,
    safe_resolve_media_path,
    strip_data_url_prefix,
)

router = APIRouter(tags=["media"])


@router.post("/api/image/convert")
async def convert_image(request: Request):
    raw = await request.body()
    if len(raw) < 32:
        raise HTTPException(status_code=400, detail="Valid image file payload is required.")

    try:
        img = Image.open(io.BytesIO(raw))
        img = ImageOps.exif_transpose(img)
        if img.mode in ("RGBA", "LA", "P"):
            bg = Image.new("RGB", img.size, (255, 255, 255))
            rgba = img.convert("RGBA")
            bg.paste(rgba, mask=rgba.split()[3])
            img = bg
        else:
            img = img.convert("RGB")
        out = io.BytesIO()
        img.save(out, format="JPEG", quality=92, optimize=True)
        return Response(content=out.getvalue(), media_type="image/jpeg")
    except Exception:
        stamp = int(time.time() * 1000)
        in_fd, in_path = tempfile.mkstemp(prefix=f"img_in_{stamp}_", suffix=".bin")
        out_fd, out_path = tempfile.mkstemp(prefix=f"img_out_{stamp}_", suffix=".jpg")
        os.close(in_fd)
        os.close(out_fd)
        try:
            with open(in_path, "wb") as f:
                f.write(raw)
            subprocess.run(
                ["ffmpeg", "-y", "-i", in_path, "-frames:v", "1", "-q:v", "2", out_path],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                timeout=15,
                check=True,
            )
            with open(out_path, "rb") as f:
                jpg_bytes = f.read()
            if not jpg_bytes:
                raise HTTPException(status_code=422, detail="Unable to decode image container.")
            return Response(content=jpg_bytes, media_type="image/jpeg")
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(status_code=422, detail="Unable to decode image container.")
        finally:
            for p in (in_path, out_path):
                try:
                    if os.path.exists(p):
                        os.unlink(p)
                except Exception:
                    pass


@router.post("/api/gif/convert")
async def convert_gif(
    request: Request,
    mode: str = Query("video-to-gif"),
    start: float = Query(0.0),
    end: float = Query(5.0),
    fps: int = Query(10),
    width: int = Query(480),
    loop: int = Query(0),
):
    raw = await request.body()
    if len(raw) < 32:
        raise HTTPException(status_code=400, detail="Valid media payload is required.")

    is_to_mp4 = mode == "gif-to-mp4"
    in_fd, in_path = tempfile.mkstemp(prefix="gif_in_", suffix=".gif" if is_to_mp4 else ".mp4")
    out_fd, out_path = tempfile.mkstemp(prefix="gif_out_", suffix=".mp4" if is_to_mp4 else ".gif")
    os.close(in_fd)
    os.close(out_fd)

    try:
        with open(in_path, "wb") as f:
            f.write(raw)

        if is_to_mp4:
            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-i",
                    in_path,
                    "-movflags",
                    "+faststart",
                    "-pix_fmt",
                    "yuv420p",
                    "-vf",
                    "scale=trunc(iw/2)*2:trunc(ih/2)*2",
                    "-c:v",
                    "libx264",
                    "-preset",
                    "ultrafast",
                    "-crf",
                    "23",
                    out_path,
                ],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                timeout=30,
                check=True,
            )
            with open(out_path, "rb") as f:
                return Response(content=f.read(), media_type="video/mp4")

        c_start = max(0.0, float(start or 0))
        c_end = max(c_start + 0.3, float(end or (c_start + 5)))
        c_dur = min(30.0, c_end - c_start)
        c_fps = max(5, min(30, int(fps or 10)))
        c_width = max(120, min(800, int(width or 480)))
        c_loop = max(0, int(loop or 0))

        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-ss",
                str(c_start),
                "-t",
                str(c_dur),
                "-i",
                in_path,
                "-vf",
                f"fps={c_fps},scale={c_width}:-1:flags=lanczos,split[s0][s1];"
                "[s0]palettegen=max_colors=256[p];"
                "[s1][p]paletteuse=dither=bayer:bayer_scale=5",
                "-loop",
                str(c_loop),
                out_path,
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=35,
            check=True,
        )
        with open(out_path, "rb") as f:
            return Response(content=f.read(), media_type="image/gif")
    finally:
        for p in (in_path, out_path):
            try:
                if os.path.exists(p):
                    os.unlink(p)
            except Exception:
                pass


@router.post("/api/audio/convert")
async def convert_audio(
    request: Request,
    format: str = Query("mp3"),
    bitrate: str = Query("192k"),
    sampleRate: int = Query(44100),
    channels: int = Query(2),
    normalize: str = Query("true"),
    trimSilence: str = Query("false"),
    fileName: str = Query("audio_input.wav"),
):
    stamp = int(time.time() * 1000)
    in_fd, in_path = tempfile.mkstemp(prefix=f"aud_in_{stamp}_", suffix=".bin")
    os.close(in_fd)
    try:
        GENERATED_VOICES_DIR.mkdir(parents=True, exist_ok=True)
        raw = await request.body()
        in_bytes = raw if len(raw) > 64 else (get_babar_clean_8s_wav() or b"")
        if len(in_bytes) < 64:
            raise HTTPException(status_code=400, detail="Valid audio file is required.")

        with open(in_path, "wb") as f:
            f.write(in_bytes)

        orig_base = re.sub(r"\.[^.]+$", "", fileName or "audio_input")
        ext = format.lower() if format.lower() in ("mp3", "wav", "m4a", "ogg") else "mp3"
        safe_base = re.sub(r"[^a-zA-Z0-9_-]", "_", orig_base)[:32] or "audio"
        out_file_name = f"converted_{safe_base}_{stamp}.{ext}"
        out_file_path = str(GENERATED_VOICES_DIR / out_file_name)

        do_trim = trimSilence.lower() == "true"
        do_norm = normalize.lower() != "false"
        filters: List[str] = []
        if do_trim:
            filters.append(
                "silenceremove=start_periods=1:start_silence=0.05:start_threshold=-42dB,areverse,"
                "silenceremove=start_periods=1:start_silence=0.05:start_threshold=-42dB,areverse"
            )
        if do_norm:
            filters.append("loudnorm=I=-16:TP=-1.0:LRA=11")

        sr = sampleRate if sampleRate > 0 else 44100
        ch = 1 if channels == 1 else 2

        args = ["ffmpeg", "-y", "-i", in_path, "-vn"]
        if filters:
            args.extend(["-af", ",".join(filters)])
        args.extend(["-ar", str(sr), "-ac", str(ch)])

        if ext == "mp3":
            br = bitrate if bitrate in ("128k", "192k", "320k") else "192k"
            args.extend(["-c:a", "libmp3lame", "-b:a", br])
        elif ext == "m4a":
            args.extend(["-c:a", "aac", "-b:a", "192k"])
        elif ext == "ogg":
            args.extend(["-c:a", "libvorbis", "-q:a", "5"])
        else:
            args.extend(["-c:a", "pcm_s16le"])

        args.append(out_file_path)
        subprocess.run(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=30, check=True)

        size_bytes = os.path.getsize(out_file_path)
        dur_sec = probe_duration_sec(out_file_path, 8.2)
        return {
            "outputUrl": f"/generated-voices/{out_file_name}",
            "fileName": f"{orig_base}.{ext}",
            "format": ext.upper(),
            "sizeBytes": size_bytes,
            "durationSec": dur_sec,
            "sampleRate": sr,
            "channels": ch,
            "normalized": do_norm,
            "trimmedSilence": do_trim,
        }
    finally:
        try:
            if os.path.exists(in_path):
                os.unlink(in_path)
        except Exception:
            pass


@router.post("/api/video/process")
async def process_video(request: Request):
    stamp = int(time.time() * 1000)
    work_dir = tempfile.mkdtemp(prefix=f"vid_studio_{stamp}_")
    try:
        GENERATED_VOICES_DIR.mkdir(parents=True, exist_ok=True)
        content_type = (request.headers.get("content-type") or "").lower()
        body: Dict[str, Any] = {}
        raw_bin = b""
        if "application/json" in content_type:
            parsed = await request.json()
            if isinstance(parsed, dict):
                body = parsed
        else:
            raw_bin = await request.body()

        mode = str(body.get("mode") or request.query_params.get("mode") or "trim").lower()
        orig_name = re.sub(
            r"\.[^.]+$",
            "",
            str(body.get("fileName") or request.query_params.get("fileName") or "video.mp4"),
        )
        safe_base = re.sub(r"[^a-zA-Z0-9_-]", "_", orig_name)[:28] or "video"

        default_demo = PUBLIC_DIR / "samples" / "demo" / "dubbing" / "source.mp4"
        in_video_path = str(default_demo)
        if len(raw_bin) > 100:
            in_video_path = os.path.join(work_dir, "input_video.mp4")
            with open(in_video_path, "wb") as f:
                f.write(raw_bin)
        elif body.get("videoBase64") and len(str(body.get("videoBase64"))) > 100:
            in_video_path = os.path.join(work_dir, "input_video.mp4")
            with open(in_video_path, "wb") as f:
                f.write(strip_data_url_prefix(str(body["videoBase64"])))
        elif body.get("sourceVideoUrl"):
            resolved = safe_resolve_media_path(str(body["sourceVideoUrl"]))
            if resolved:
                in_video_path = str(resolved)

        if not os.path.exists(in_video_path):
            raise HTTPException(status_code=400, detail="Source video not found on server.")

        src_dur = probe_duration_sec(in_video_path, 11.4)

        # 1. EXTRACT VOICE / AUDIO FROM VIDEO
        if mode == "extract-audio":
            fmt = str(body.get("audioFormat") or request.query_params.get("audioFormat") or "mp3").lower()
            ext = fmt if fmt in ("mp3", "wav", "m4a") else "mp3"
            br_raw = str(body.get("audioBitrate") or "320k")
            br = br_raw if br_raw in ("128k", "192k", "320k") else "320k"
            isolate_voice = bool(body.get("isolateVoice"))
            normalize_audio = body.get("normalizeAudio") is not False
            start_s = max(0.0, float(body.get("startSec") or 0))
            end_s = float(body.get("endSec") or 0)

            out_name = f"extracted_voice_{safe_base}_{stamp}.{ext}"
            out_path = str(GENERATED_VOICES_DIR / out_name)

            args = ["ffmpeg", "-y"]
            if start_s > 0:
                args.extend(["-ss", f"{start_s:.2f}"])
            if end_s > start_s + 0.2:
                args.extend(["-t", f"{end_s - start_s:.2f}"])
            args.extend(["-i", in_video_path, "-vn"])

            af = []
            if isolate_voice:
                af.append("highpass=f=140,lowpass=f=3800")
            if normalize_audio:
                af.append("loudnorm=I=-16:TP=-1.0:LRA=11")
            if af:
                args.extend(["-af", ",".join(af)])

            if ext == "mp3":
                args.extend(["-ar", "44100", "-ac", "2", "-c:a", "libmp3lame", "-b:a", br])
            elif ext == "m4a":
                args.extend(["-ar", "44100", "-ac", "2", "-c:a", "aac", "-b:a", "192k"])
            else:
                args.extend(
                    [
                        "-ar",
                        "24000" if isolate_voice else "44100",
                        "-ac",
                        "1" if isolate_voice else "2",
                        "-c:a",
                        "pcm_s16le",
                    ]
                )
            args.append(out_path)
            subprocess.run(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=30, check=True)
            return {
                "outputUrl": f"/generated-voices/{out_name}",
                "outputType": "audio",
                "fileName": f"{safe_base}_voice.{ext}",
                "format": ext.upper(),
                "sizeBytes": os.path.getsize(out_path),
                "durationSec": probe_duration_sec(out_path, src_dur),
                "isolateVoice": isolate_voice,
                "normalizeAudio": normalize_audio,
            }

        safe_mode = re.sub(r"[^a-z0-9]", "_", mode) or "trim"
        out_video_name = f"video_{safe_mode}_{safe_base}_{stamp}.mp4"
        out_video_path = str(GENERATED_VOICES_DIR / out_video_name)

        # 2. TRIM
        if mode == "trim":
            start_s = max(0.0, float(body.get("startSec") or 0))
            raw_end = float(body.get("endSec") if body.get("endSec") is not None else src_dur)
            end_s = max(start_s + 0.4, min(src_dur, raw_end if raw_end > start_s else src_dur))
            dur_s = max(0.4, end_s - start_s)
            stream_copy = bool(body.get("streamCopy"))
            ok = False
            if stream_copy:
                try:
                    subprocess.run(
                        [
                            "ffmpeg",
                            "-y",
                            "-ss",
                            f"{start_s:.2f}",
                            "-t",
                            f"{dur_s:.2f}",
                            "-i",
                            in_video_path,
                            "-c",
                            "copy",
                            "-movflags",
                            "+faststart",
                            out_video_path,
                        ],
                        stdout=subprocess.DEVNULL,
                        stderr=subprocess.DEVNULL,
                        timeout=20,
                        check=True,
                    )
                    ok = os.path.exists(out_video_path) and os.path.getsize(out_video_path) > 500
                except Exception:
                    ok = False
            if not ok:
                subprocess.run(
                    [
                        "ffmpeg",
                        "-y",
                        "-ss",
                        f"{start_s:.2f}",
                        "-t",
                        f"{dur_s:.2f}",
                        "-i",
                        in_video_path,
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
                    timeout=30,
                    check=True,
                )

        # 3. ADD AUDIO
        elif mode == "add-audio":
            in_audio_path = os.path.join(work_dir, "input_audio.wav")
            if body.get("audioBase64") and len(str(body.get("audioBase64"))) > 80:
                with open(in_audio_path, "wb") as f:
                    f.write(strip_data_url_prefix(str(body["audioBase64"])))
            elif body.get("sourceAudioUrl"):
                resolved_aud = safe_resolve_media_path(str(body["sourceAudioUrl"]))
                if resolved_aud:
                    in_audio_path = str(resolved_aud)
                else:
                    with open(in_audio_path, "wb") as f:
                        f.write(get_babar_clean_8s_wav() or b"")
            else:
                with open(in_audio_path, "wb") as f:
                    f.write(get_babar_clean_8s_wav() or b"")

            orig_vol = max(0.0, min(2.0, float(body.get("origVolume") or 0)))
            added_vol = max(0.1, min(2.5, float(body.get("addedVolume") if body.get("addedVolume") is not None else 1.0)))
            delay_s = max(0.0, min(src_dur, float(body.get("audioDelaySec") or 0)))
            delay_ms = round(delay_s * 1000)

            muxed = False
            if orig_vol > 0.01:
                try:
                    flt = (
                        f"[0:a]volume={orig_vol:.2f}[a0];[1:a]adelay={delay_ms}|{delay_ms},volume={added_vol:.2f}[a1];"
                        "[a0][a1]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[aout]"
                        if delay_ms > 0
                        else f"[0:a]volume={orig_vol:.2f}[a0];[1:a]volume={added_vol:.2f}[a1];"
                        "[a0][a1]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[aout]"
                    )
                    subprocess.run(
                        [
                            "ffmpeg",
                            "-y",
                            "-i",
                            in_video_path,
                            "-i",
                            in_audio_path,
                            "-filter_complex",
                            flt,
                            "-map",
                            "0:v:0",
                            "-map",
                            "[aout]",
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
                        timeout=30,
                        check=True,
                    )
                    muxed = os.path.exists(out_video_path) and os.path.getsize(out_video_path) > 500
                except Exception:
                    muxed = False

            if not muxed:
                af_chain = (
                    f"adelay={delay_ms}|{delay_ms},volume={added_vol:.2f},apad=whole_dur={src_dur:.2f}"
                    if delay_ms > 0
                    else f"volume={added_vol:.2f},apad=whole_dur={src_dur:.2f}"
                )
                subprocess.run(
                    [
                        "ffmpeg",
                        "-y",
                        "-i",
                        in_video_path,
                        "-i",
                        in_audio_path,
                        "-filter_complex",
                        f"[1:a]{af_chain}[aout]",
                        "-map",
                        "0:v:0",
                        "-map",
                        "[aout]",
                        "-t",
                        f"{src_dur:.2f}",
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
                    timeout=30,
                    check=True,
                )

        # 4. FILTERS
        elif mode == "filters":
            preset = str(body.get("filterPreset") or "cinematic").lower()
            brightness = max(-0.5, min(0.5, float(body.get("brightness") or 0)))
            contrast = max(0.5, min(2.0, float(body.get("contrast") if body.get("contrast") is not None else 1.0)))
            saturation = max(0.0, min(2.5, float(body.get("saturation") if body.get("saturation") is not None else 1.0)))
            hue = max(-180.0, min(180.0, float(body.get("hue") or 0)))
            sharpen = bool(body.get("sharpen"))

            vf_parts: List[str] = []
            if preset == "cinematic":
                vf_parts.append("colorbalance=rs=-0.06:gs=-0.02:bs=0.08:rh=0.08:gh=0.02:bh=-0.06")
            elif preset == "vintage":
                vf_parts.append("colorbalance=rs=0.12:gs=0.05:bs=-0.10")
            elif preset == "noir":
                vf_parts.append("hue=s=0")
            elif preset == "sepia":
                vf_parts.append("colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131")
            elif preset == "cyber":
                vf_parts.append("colorbalance=rs=-0.08:gs=0.02:bs=0.16:rh=0.10:bh=0.12")

            vf_parts.append(f"eq=brightness={brightness:.2f}:contrast={contrast:.2f}:saturation={saturation:.2f}")
            if abs(hue) > 0.5:
                vf_parts.append(f"hue=h={hue:.0f}")
            if sharpen or preset == "crisp":
                vf_parts.append("unsharp=5:5:1.0:5:5:0.0")

            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-i",
                    in_video_path,
                    "-vf",
                    ",".join(vf_parts),
                    "-c:v",
                    "libx264",
                    "-preset",
                    "ultrafast",
                    "-pix_fmt",
                    "yuv420p",
                    "-c:a",
                    "copy",
                    "-movflags",
                    "+faststart",
                    out_video_path,
                ],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                timeout=35,
                check=True,
            )

        # 5. MUTE
        elif mode == "mute":
            mute_range_only = bool(body.get("muteRangeOnly"))
            start_s = max(0.0, float(body.get("startSec") or 0))
            end_s = max(start_s + 0.5, float(body.get("endSec") if body.get("endSec") is not None else src_dur))
            if mute_range_only:
                subprocess.run(
                    [
                        "ffmpeg",
                        "-y",
                        "-i",
                        in_video_path,
                        "-af",
                        f"volume=enable='between(t,{start_s:.2f},{end_s:.2f})':volume=0",
                        "-c:v",
                        "copy",
                        "-c:a",
                        "aac",
                        "-movflags",
                        "+faststart",
                        out_video_path,
                    ],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    timeout=25,
                    check=True,
                )
            else:
                subprocess.run(
                    ["ffmpeg", "-y", "-i", in_video_path, "-c:v", "copy", "-an", "-movflags", "+faststart", out_video_path],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    timeout=20,
                    check=True,
                )

        # 6. SPEED
        elif mode == "speed":
            spd = max(0.25, min(4.0, float(body.get("speed") if body.get("speed") is not None else 1.5)))
            mute_aud = bool(body.get("muteAudio"))
            pts_factor = f"{1.0 / spd:.4f}"
            stages: List[float] = []
            rem = spd
            while rem > 2.0:
                stages.append(2.0)
                rem /= 2.0
            while rem < 0.5:
                stages.append(0.5)
                rem /= 0.5
            stages.append(round(rem, 3))
            atempo_chain = ",".join(f"atempo={s}" for s in stages)

            ok = False
            if not mute_aud:
                try:
                    subprocess.run(
                        [
                            "ffmpeg",
                            "-y",
                            "-i",
                            in_video_path,
                            "-vf",
                            f"setpts={pts_factor}*PTS",
                            "-af",
                            atempo_chain,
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
                    ok = os.path.exists(out_video_path) and os.path.getsize(out_video_path) > 500
                except Exception:
                    ok = False
            if not ok:
                subprocess.run(
                    [
                        "ffmpeg",
                        "-y",
                        "-i",
                        in_video_path,
                        "-vf",
                        f"setpts={pts_factor}*PTS",
                        "-an",
                        "-c:v",
                        "libx264",
                        "-preset",
                        "ultrafast",
                        "-pix_fmt",
                        "yuv420p",
                        "-movflags",
                        "+faststart",
                        out_video_path,
                    ],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    timeout=35,
                    check=True,
                )

        # 7. COMPRESS
        elif mode == "compress":
            crf = max(18, min(36, int(body.get("crf") if body.get("crf") is not None else 26)))
            max_w = int(body.get("maxWidth") or 0)
            aud_br_raw = str(body.get("compressAudio") or "128k")
            aud_br = aud_br_raw if aud_br_raw in ("64k", "96k", "128k", "192k", "mute") else "128k"
            vf = f"scale='min({max_w},iw)':-2" if 240 <= max_w <= 1920 else "scale=trunc(iw/2)*2:trunc(ih/2)*2"
            args = [
                "ffmpeg",
                "-y",
                "-i",
                in_video_path,
                "-vf",
                vf,
                "-c:v",
                "libx264",
                "-preset",
                "veryfast",
                "-crf",
                str(crf),
                "-pix_fmt",
                "yuv420p",
            ]
            if aud_br == "mute":
                args.append("-an")
            else:
                args.extend(["-c:a", "aac", "-b:a", aud_br])
            args.extend(["-movflags", "+faststart", out_video_path])
            subprocess.run(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=40, check=True)

        # 8. CROP
        elif mode == "crop":
            aspect = str(body.get("aspectRatio") or "9:16")
            target_h = max(240, min(1920, int(body.get("targetHeight") or 720)))
            fit_style = str(body.get("fitStyle") or "crop")
            rw, rh = {"9:16": (9, 16), "1:1": (1, 1), "16:9": (16, 9), "4:5": (4, 5), "4:3": (4, 3)}.get(
                aspect, (9, 16)
            )
            out_h = round(target_h / 2) * 2
            out_w = round(((out_h * rw) / rh) / 2) * 2
            vf = (
                f"scale={out_w}:{out_h}:force_original_aspect_ratio=decrease,pad={out_w}:{out_h}:(ow-iw)/2:(oh-ih)/2:black,setsar=1"
                if fit_style == "pad"
                else f"scale={out_w}:{out_h}:force_original_aspect_ratio=increase,crop={out_w}:{out_h},setsar=1"
            )
            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-i",
                    in_video_path,
                    "-vf",
                    vf,
                    "-c:v",
                    "libx264",
                    "-preset",
                    "ultrafast",
                    "-crf",
                    "22",
                    "-pix_fmt",
                    "yuv420p",
                    "-c:a",
                    "copy",
                    "-movflags",
                    "+faststart",
                    out_video_path,
                ],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                timeout=35,
                check=True,
            )

        # 9. ROTATE
        elif mode == "rotate":
            rot = int(body.get("rotation") if body.get("rotation") is not None else 90)
            flip_h = bool(body.get("flipH"))
            flip_v = bool(body.get("flipV"))
            vf_parts = []
            if rot == 90:
                vf_parts.append("transpose=1")
            elif rot == 180:
                vf_parts.append("transpose=1,transpose=1")
            elif rot == 270:
                vf_parts.append("transpose=2")
            if flip_h:
                vf_parts.append("hflip")
            if flip_v:
                vf_parts.append("vflip")
            if not vf_parts:
                vf_parts.append("null")
            vf_parts.append("scale=trunc(iw/2)*2:trunc(ih/2)*2")
            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-i",
                    in_video_path,
                    "-vf",
                    ",".join(vf_parts),
                    "-c:v",
                    "libx264",
                    "-preset",
                    "ultrafast",
                    "-crf",
                    "22",
                    "-pix_fmt",
                    "yuv420p",
                    "-c:a",
                    "copy",
                    "-movflags",
                    "+faststart",
                    out_video_path,
                ],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                timeout=35,
                check=True,
            )

        # 10. REVERSE
        elif mode == "reverse":
            boomerang = bool(body.get("boomerang"))
            rev_audio_mode = str(body.get("reverseAudioMode") or "reverse")
            max_clip = min(12.0, src_dur)
            if boomerang:
                subprocess.run(
                    [
                        "ffmpeg",
                        "-y",
                        "-t",
                        f"{max_clip:.2f}",
                        "-i",
                        in_video_path,
                        "-filter_complex",
                        "[0:v]split[v1][v2];[v2]reverse[vr];[v1][vr]concat=n=2:v=1:a=0,scale=trunc(iw/2)*2:trunc(ih/2)*2[vout]",
                        "-map",
                        "[vout]",
                        "-an",
                        "-c:v",
                        "libx264",
                        "-preset",
                        "ultrafast",
                        "-crf",
                        "23",
                        "-pix_fmt",
                        "yuv420p",
                        "-movflags",
                        "+faststart",
                        out_video_path,
                    ],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    timeout=40,
                    check=True,
                )
            else:
                rev_ok = False
                if rev_audio_mode == "reverse":
                    try:
                        subprocess.run(
                            [
                                "ffmpeg",
                                "-y",
                                "-t",
                                f"{max_clip:.2f}",
                                "-i",
                                in_video_path,
                                "-vf",
                                "reverse,scale=trunc(iw/2)*2:trunc(ih/2)*2",
                                "-af",
                                "areverse",
                                "-c:v",
                                "libx264",
                                "-preset",
                                "ultrafast",
                                "-crf",
                                "23",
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
                            timeout=40,
                            check=True,
                        )
                        rev_ok = os.path.exists(out_video_path) and os.path.getsize(out_video_path) > 500
                    except Exception:
                        rev_ok = False
                if not rev_ok:
                    args = [
                        "ffmpeg",
                        "-y",
                        "-t",
                        f"{max_clip:.2f}",
                        "-i",
                        in_video_path,
                        "-vf",
                        "reverse,scale=trunc(iw/2)*2:trunc(ih/2)*2",
                        "-c:v",
                        "libx264",
                        "-preset",
                        "ultrafast",
                        "-crf",
                        "23",
                        "-pix_fmt",
                        "yuv420p",
                    ]
                    if rev_audio_mode == "original":
                        args.extend(["-c:a", "copy"])
                    else:
                        args.append("-an")
                    args.extend(["-movflags", "+faststart", out_video_path])
                    subprocess.run(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=40, check=True)
        else:
            raise HTTPException(status_code=400, detail=f"Unsupported video mode: {mode}")

        out_size = os.path.getsize(out_video_path)
        in_size = os.path.getsize(in_video_path) if os.path.exists(in_video_path) else out_size
        return {
            "outputUrl": f"/generated-voices/{out_video_name}",
            "outputType": "video",
            "fileName": f"{safe_base}_{mode}.mp4",
            "format": "MP4 (H.264)",
            "sizeBytes": out_size,
            "sourceSizeBytes": in_size,
            "durationSec": probe_duration_sec(out_video_path, src_dur),
            "sourceDurationSec": src_dur,
        }
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)
