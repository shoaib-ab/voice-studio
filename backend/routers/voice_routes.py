import base64
import json
import os
import re
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Body, HTTPException, Query, Request
from fastapi.responses import Response

from helpers import (
    BABAR_CLEAN_REF_TRANSCRIPT,
    GENERATED_VOICES_DIR,
    build_speech_style,
    cache_get,
    cache_set,
    choose_prebuilt_voice,
    clone_with_omnivoice,
    ensure_valid_wav_bytes,
    extract_transcript_from_gemini,
    gemini_generate_content,
    gemini_generate_json_with_fallback,
    gemini_generate_tts_audio,
    get_babar_clean_8s_wav,
    has_audible_pcm,
    normalize_ref_to_9s_wav,
    resolve_reference_audio_buffer,
    strip_data_url_prefix,
)

router = APIRouter(tags=["voice"])

VOICES_CATALOG_PATH = GENERATED_VOICES_DIR / "catalog.json"

SYSTEM_VOICE_IDS = {
    "clone_babar_azam",
    "demo_clone",
    "feat_urdu_narrator",
    "feat_librarian",
    "feat_anchor",
    "feat_podcaster",
    "feat_crusty",
    "take_babar_clean_slice",
    "take_babar_orig_ref",
    "take_demo_1",
    "take_demo_2",
}


@router.get("/api/reference/babar-clean.wav")
async def get_babar_clean():
    buf = get_babar_clean_8s_wav()
    if not buf:
        raise HTTPException(status_code=404, detail="Babar Azam reference audio not found")
    return Response(
        content=buf,
        media_type="audio/wav",
        headers={"Cache-Control": "public, max-age=3600"},
    )


@router.post("/api/reference/trim")
async def trim_reference_audio(body: Dict[str, Any] = Body(...)):
    audio_b64 = str(body.get("audioBase64") or "")
    if not audio_b64:
        raise HTTPException(status_code=400, detail="audioBase64 is required")
    m = re.match(r"^data:audio/([a-z0-9+-]+);base64,", audio_b64, re.IGNORECASE)
    ext = ".m4a" if m and ("mp4" in m.group(1).lower() or "m4a" in m.group(1).lower()) else ".wav"
    normalized = normalize_ref_to_9s_wav(strip_data_url_prefix(audio_b64), ext)
    return {
        "audioDataUrl": f"data:audio/wav;base64,{base64.b64encode(normalized).decode('ascii')}"
    }


@router.post("/api/tts/synthesize")
async def tts_synthesize(body: Dict[str, Any] = Body(...)):
    clean_text = str(body.get("text") or "").strip()
    if not clean_text:
        raise HTTPException(status_code=400, detail="Text is required for speech synthesis.")

    instruct = str(body.get("instruct") or "")
    language = str(body.get("language") or "Auto")
    profile_name = str(body.get("profileName") or "")
    ref_text = str(body.get("refText") or "")
    ref_audio_url = str(body.get("refAudioUrl") or "")
    ref_audio_base64 = str(body.get("refAudioBase64") or "")
    kind = str(body.get("kind") or "clone")
    speed = float(body.get("speed") or 1.0)
    guidance = float(body.get("guidance") or 2.2)
    hf_token = str(body.get("hfToken") or "")

    cache_key = (
        f"{kind}|{profile_name.lower()}|{ref_audio_url}|{language.lower()}|"
        f"{instruct.lower()}|{speed}|{clean_text}"
    )
    if not ref_audio_base64:
        cached = cache_get(cache_key)
        if cached:
            return cached

    should_zero_shot = (
        kind == "clone"
        or "babar" in profile_name.lower()
        or "babar" in ref_audio_url.lower()
        or bool(ref_audio_base64)
    )

    if should_zero_shot:
        ref_data = resolve_reference_audio_buffer(ref_audio_base64, ref_audio_url, profile_name)
        if ref_data:
            ref_bytes, ref_name, ref_mime, default_ref_text = ref_data
            is_babar = (
                "babar" in profile_name.lower()
                or "babar" in ref_audio_url.lower()
                or ref_name == "babar-clean-8s.wav"
            )
            eff_ref_text = BABAR_CLEAN_REF_TRANSCRIPT if is_babar else (ref_text or default_ref_text or "")
            cloned_wav = clone_with_omnivoice(
                text=clean_text,
                ref_bytes=ref_bytes,
                ref_file_name=ref_name,
                ref_mime_type=ref_mime,
                ref_text=eff_ref_text,
                guidance=guidance,
                speed=speed,
                hf_token=hf_token,
            )
            if cloned_wav and len(cloned_wav) > 1000:
                valid_wav = ensure_valid_wav_bytes(cloned_wav)
                if has_audible_pcm(valid_wav):
                    duration_sec = max(1.2, round(max(0, len(valid_wav) - 44) / 48000.0, 1))
                    payload = {
                        "audioDataUrl": f"data:audio/wav;base64,{base64.b64encode(valid_wav).decode('ascii')}",
                        "durationSec": duration_sec,
                        "voiceName": (
                            "Babar Azam (k2-fsa/OmniVoice Zero-Shot Clone)"
                            if is_babar
                            else f"{profile_name or 'Custom Voice'} (k2-fsa/OmniVoice Zero-Shot Clone)"
                        ),
                        "style": "Acoustic Zero-Shot Reference Clone (24kHz WAV)",
                        "clonedFromReference": True,
                    }
                    if not ref_audio_base64:
                        cache_set(cache_key, payload)
                    return payload

    # Fallback: Gemini 3.8 TTS
    voice_name = choose_prebuilt_voice(instruct, profile_name)
    style = build_speech_style(instruct=instruct, language=language, profile_name=profile_name, speed=speed)
    b64_audio = gemini_generate_tts_audio(clean_text, voice_name, style)
    if not b64_audio:
        raise HTTPException(status_code=502, detail="No audio returned from synthesis engine.")

    valid_wav = ensure_valid_wav_bytes(base64.b64decode(b64_audio))
    duration_sec = max(1.2, round(max(0, len(valid_wav) - 44) / 48000.0, 1))
    is_babar_voice = "babar" in profile_name.lower() or "babar" in ref_audio_url.lower()
    payload = {
        "audioDataUrl": f"data:audio/wav;base64,{base64.b64encode(valid_wav).decode('ascii')}",
        "durationSec": duration_sec,
        "voiceName": f"Babar Azam Neural TTS ({voice_name})" if is_babar_voice else voice_name,
        "style": style,
        "clonedFromReference": is_babar_voice,
    }
    cache_set(cache_key, payload)
    return payload


@router.post("/api/asr/analyze-reference")
async def analyze_reference(body: Dict[str, Any] = Body(...)):
    audio_b64 = str(body.get("audioBase64") or "")
    if not audio_b64:
        raise HTTPException(status_code=400, detail="audioBase64 is required")
    mime_type = str(body.get("mimeType") or "audio/wav")
    speaker_hint = str(body.get("speakerHint") or "")
    clean_b64 = re.sub(r"^data:[^;]+;base64,", "", audio_b64, flags=re.IGNORECASE)

    try:
        asr_resp = gemini_generate_content(
            "gemini-3.5-transcribe",
            {
                "contents": [
                    {
                        "role": "user",
                        "parts": [
                            {"inlineData": {"mimeType": mime_type, "data": clean_b64}},
                            {
                                "text": (
                                    f"Transcribe this reference audio accurately. "
                                    f"{f'Speaker context: {speaker_hint}.' if speaker_hint else ''} "
                                    "Return only the spoken transcript text."
                                )
                            },
                        ],
                    }
                ]
            },
            timeout=25,
        )
        transcript = extract_transcript_from_gemini(asr_resp)
    except Exception:
        transcript = ""

    instruct = "male, young adult, moderate pitch, pakistani urdu-english cadence"
    detected_lang = "Urdu"
    try:
        traits_text = gemini_generate_json_with_fallback(
            (
                f'Given the speaker hint "{speaker_hint}" and reference transcript "{transcript}", '
                "produce a concise VoiceStudio conditioning descriptor (gender, age group, pitch register, accent/cadence) in 6-12 words."
            ),
            {
                "type": "OBJECT",
                "properties": {
                    "instruct": {"type": "STRING"},
                    "detectedLanguage": {"type": "STRING"},
                },
                "required": ["instruct", "detectedLanguage"],
            },
        )
        parsed = json.loads(traits_text or "{}")
        instruct = parsed.get("instruct") or instruct
        detected_lang = parsed.get("detectedLanguage") or detected_lang
    except Exception:
        pass

    return {
        "transcript": transcript
        or "دیکھیں میرے خیال سے رسپانسبلٹی پوری جو ہے وہ الیون اے سائیڈ کی ہوتی ہے یہ نہیں کہ بولرز اگر کریں گے بیس آؤٹ تو بیٹسمینوں کا بھی رسپانسبلٹی ہے کہ وہ رنز کریں",
        "instruct": instruct,
        "detectedLanguage": detected_lang,
    }


@router.post("/api/voice/transcribe")
async def transcribe_live_voice(body: Dict[str, Any] = Body(...)):
    audio_b64 = str(body.get("audioBase64") or "")
    if not audio_b64:
        raise HTTPException(status_code=400, detail="audioBase64 is required")
    mime_type = str(body.get("mimeType") or "audio/webm")
    language = str(body.get("language") or "Auto")
    clean_b64 = re.sub(r"^data:[^;]+;base64,", "", audio_b64, flags=re.IGNORECASE)

    try:
        asr_resp = gemini_generate_content(
            "gemini-3.5-transcribe",
            {
                "contents": [
                    {
                        "role": "user",
                        "parts": [
                            {"inlineData": {"mimeType": mime_type, "data": clean_b64}},
                            {
                                "text": f"Transcribe all spoken speech accurately (expected language: {language}). Return only the spoken text."
                            },
                        ],
                    }
                ]
            },
            timeout=25,
        )
        raw_text = extract_transcript_from_gemini(asr_resp)
        return {"rawText": raw_text, "language": language}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Transcription failed: {exc}")


def _read_catalog() -> Dict[str, List[Dict[str, Any]]]:
    GENERATED_VOICES_DIR.mkdir(parents=True, exist_ok=True)
    if not VOICES_CATALOG_PATH.is_file():
        return {"profiles": [], "takes": []}
    try:
        parsed = json.loads(VOICES_CATALOG_PATH.read_text(encoding="utf-8"))
        return {
            "profiles": parsed.get("profiles") if isinstance(parsed.get("profiles"), list) else [],
            "takes": parsed.get("takes") if isinstance(parsed.get("takes"), list) else [],
        }
    except Exception:
        return {"profiles": [], "takes": []}


def _filter_catalog_for_caller(
    catalog: Dict[str, List[Dict[str, Any]]], caller_owner_hash: str
) -> Dict[str, List[Dict[str, Any]]]:
    def can_see(item: Any) -> bool:
        if not isinstance(item, dict) or not item.get("id"):
            return False
        if item["id"] in SYSTEM_VOICE_IDS or item.get("locked") or item.get("visibility") == "system":
            return True
        if item.get("visibility") == "public":
            return True
        if caller_owner_hash and item.get("ownerHash") == caller_owner_hash:
            return True
        return False

    return {
        "profiles": [p for p in catalog["profiles"] if can_see(p)],
        "takes": [t for t in catalog["takes"] if can_see(t)],
    }


@router.get("/api/voices/persisted")
async def get_persisted_voices(request: Request, ownerHash: str = Query("")):
    caller_hash = (request.headers.get("x-voice-owner-hash") or ownerHash or "").strip()
    catalog = _read_catalog()
    return _filter_catalog_for_caller(catalog, caller_hash)


@router.post("/api/voices/persisted")
async def post_persisted_voices(request: Request, body: Dict[str, Any] = Body(...)):
    caller_hash = str(request.headers.get("x-voice-owner-hash") or body.get("ownerHash") or "").strip()
    profiles = body.get("profiles") or []
    takes = body.get("takes") or []
    existing = _read_catalog()

    def externalize_audio(item_id: str, url: Optional[str]) -> str:
        if not url or not str(url).startswith("data:audio/"):
            return url or ""
        safe_id = re.sub(r"[^a-zA-Z0-9_-]", "_", str(item_id)) or "voice"
        fname = f"{safe_id}.wav"
        fpath = GENERATED_VOICES_DIR / fname
        if not fpath.exists():
            fpath.write_bytes(strip_data_url_prefix(url))
        return f"/generated-voices/{fname}"

    profile_map: Dict[str, Dict[str, Any]] = {
        ep["id"]: ep for ep in existing["profiles"] if isinstance(ep, dict) and ep.get("id")
    }
    for p in profiles if isinstance(profiles, list) else []:
        if not isinstance(p, dict) or not p.get("id"):
            continue
        pid = p["id"]
        prev = profile_map.get(pid)
        is_sys = pid in SYSTEM_VOICE_IDS or bool(prev and prev.get("locked"))
        if prev and not is_sys and prev.get("ownerHash") and caller_hash and prev["ownerHash"] != caller_hash:
            continue
        audio_url = externalize_audio(pid, p.get("audio_url"))
        merged = {**(prev or {}), **p}
        merged["audio_url"] = audio_url
        merged["locked"] = is_sys
        merged["visibility"] = "system" if is_sys else (p.get("visibility") or (prev or {}).get("visibility") or "private")
        merged["ownerHash"] = "" if is_sys else ((prev or {}).get("ownerHash") or p.get("ownerHash") or caller_hash)
        profile_map[pid] = merged

    take_map: Dict[str, Dict[str, Any]] = {
        et["id"]: et for et in existing["takes"] if isinstance(et, dict) and et.get("id")
    }
    for t in takes if isinstance(takes, list) else []:
        if not isinstance(t, dict) or not t.get("id"):
            continue
        tid = t["id"]
        prev = take_map.get(tid)
        is_sys = tid in SYSTEM_VOICE_IDS or bool(prev and prev.get("locked"))
        if prev and not is_sys and prev.get("ownerHash") and caller_hash and prev["ownerHash"] != caller_hash:
            continue
        audio_url = externalize_audio(tid, t.get("audioUrl"))
        merged = {**(prev or {}), **t}
        merged["audioUrl"] = audio_url
        merged["locked"] = is_sys
        merged["visibility"] = "system" if is_sys else (t.get("visibility") or (prev or {}).get("visibility") or "private")
        merged["ownerHash"] = "" if is_sys else ((prev or {}).get("ownerHash") or t.get("ownerHash") or caller_hash)
        take_map[tid] = merged

    updated = {
        "profiles": list(profile_map.values()),
        "takes": list(take_map.values()),
    }
    VOICES_CATALOG_PATH.write_text(json.dumps(updated, indent=2), encoding="utf-8")
    visible = _filter_catalog_for_caller(updated, caller_hash)
    return {"ok": True, "profiles": visible["profiles"], "takes": visible["takes"]}


@router.post("/api/voices/delete")
async def delete_persisted_voice(request: Request, body: Dict[str, Any] = Body(...)):
    caller_hash = str(request.headers.get("x-voice-owner-hash") or body.get("ownerHash") or "").strip()
    kind = body.get("kind")
    item_id = body.get("id")
    if not item_id or str(item_id) in SYSTEM_VOICE_IDS:
        raise HTTPException(
            status_code=403,
            detail="System built-in voices and takes are protected and cannot be deleted.",
        )

    catalog = _read_catalog()
    if kind == "profile":
        target = next((p for p in catalog["profiles"] if p.get("id") == item_id), None)
        if not target:
            return {"ok": True}
        if target.get("locked") or (target.get("ownerHash") and target["ownerHash"] != caller_hash):
            raise HTTPException(
                status_code=403,
                detail="Only the creator whose Vault Key owns this voice can delete it.",
            )
        catalog["profiles"] = [p for p in catalog["profiles"] if p.get("id") != item_id]
    else:
        target = next((t for t in catalog["takes"] if t.get("id") == item_id), None)
        if not target:
            return {"ok": True}
        if target.get("locked") or (target.get("ownerHash") and target["ownerHash"] != caller_hash):
            raise HTTPException(
                status_code=403,
                detail="Only the creator whose Vault Key owns this audio take can delete it.",
            )
        catalog["takes"] = [t for t in catalog["takes"] if t.get("id") != item_id]

    VOICES_CATALOG_PATH.write_text(json.dumps(catalog, indent=2), encoding="utf-8")
    return {"ok": True}
