import base64
import html as html_lib
import json
import os
import re
import shutil
import struct
import subprocess
import tempfile
import threading
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlparse

import requests

BASE_DIR = Path(__file__).resolve().parent


def _detect_public_dir() -> Path:
    env_pub = os.environ.get("PUBLIC_DIR")
    if env_pub:
        return Path(env_pub).resolve()
    app_pub = Path("/app/public")
    if app_pub.exists():
        return app_pub.resolve()
    repo_pub = BASE_DIR.parent / "public"
    if repo_pub.exists():
        return repo_pub.resolve()
    return (BASE_DIR / "public").resolve()


def _detect_voices_dir() -> Path:
    env_voices = os.environ.get("GENERATED_VOICES_DIR")
    if env_voices:
        p = Path(env_voices).resolve()
    elif Path("/app/generated-voices").exists() or Path("/app/public").exists():
        p = Path("/app/generated-voices").resolve()
    else:
        p = (PUBLIC_DIR / "generated-voices").resolve()
    p.mkdir(parents=True, exist_ok=True)
    return p


PUBLIC_DIR = _detect_public_dir()
GENERATED_VOICES_DIR = _detect_voices_dir()

BABAR_CLEAN_REF_TRANSCRIPT = (
    "آپ کو اچھی پارٹنرشپ کرنی پڑتی ہے، اچھی پارٹنرشپ میں بولنگ کرنی پڑتی ہے، "
    "اس پارٹنرشپ کو جو ہے وہ لانگ لے کے جانا پڑتا ہے"
)

_babar_lock = threading.Lock()
_cached_babar_wav: Optional[bytes] = None
_cached_boffire_babar_path: Optional[str] = None

_tts_cache_lock = threading.Lock()
tts_server_cache: Dict[str, Dict[str, Any]] = {}


def cache_get(key: str) -> Optional[Dict[str, Any]]:
    with _tts_cache_lock:
        return tts_server_cache.get(key)


def cache_set(key: str, val: Dict[str, Any]) -> None:
    with _tts_cache_lock:
        if len(tts_server_cache) > 150:
            oldest_key = next(iter(tts_server_cache))
            tts_server_cache.pop(oldest_key, None)
        tts_server_cache[key] = val


def safe_resolve_media_path(raw_url: str) -> Optional[Path]:
    """
    Safely resolves a relative URL (or full URL matching our backend routes)
    to a local file inside GENERATED_VOICES_DIR or PUBLIC_DIR using strict
    path confinement (blocks path traversal and SSRF).
    """
    if not raw_url:
        return None
    s = str(raw_url).strip()
    if s.startswith("http://") or s.startswith("https://"):
        parsed = urlparse(s)
        s = parsed.path
    else:
        s = s.split("?", 1)[0]

    if not s.startswith("/"):
        return None

    rel = s.lstrip("/")
    if rel.startswith("generated-voices/"):
        sub = rel[len("generated-voices/"):]
        candidate = (GENERATED_VOICES_DIR / sub).resolve()
        try:
            if candidate.is_relative_to(GENERATED_VOICES_DIR) and candidate.is_file():
                return candidate
        except ValueError:
            return None

    candidate_pub = (PUBLIC_DIR / rel).resolve()
    try:
        if candidate_pub.is_relative_to(PUBLIC_DIR) and candidate_pub.is_file():
            return candidate_pub
    except ValueError:
        return None

    return None


def strip_data_url_prefix(data_str: str) -> bytes:
    cleaned = re.sub(r"^data:[^;]+;base64,", "", str(data_str or "").strip(), flags=re.IGNORECASE)
    return base64.b64decode(cleaned)


def ensure_valid_wav_bytes(buf: bytes, sample_rate: int = 24000) -> bytes:
    if len(buf) > 44 and buf[:4] == b"RIFF" and buf[8:12] == b"WAVE":
        return buf
    data_size = len(buf) - (len(buf) % 2)
    header = struct.pack(
        "<4sI4s4sIHHIIHH4sI",
        b"RIFF",
        36 + data_size,
        b"WAVE",
        b"fmt ",
        16,
        1,
        1,
        sample_rate,
        sample_rate * 2,
        2,
        16,
        b"data",
        data_size,
    )
    return header + buf[:data_size]


def has_audible_pcm(buf: bytes, min_peak: int = 120) -> bool:
    if not buf or len(buf) <= 46:
        return False
    pcm = buf[44:] if (buf[:4] == b"RIFF" and buf[8:12] == b"WAVE") else buf
    usable = len(pcm) - (len(pcm) % 2)
    if usable < 2:
        return False
    step = max(2, (usable // 4000) * 2)
    for offset in range(0, usable - 1, step):
        val = abs(struct.unpack_from("<h", pcm, offset)[0])
        if val >= min_peak:
            return True
    return False


def probe_duration_sec(file_path: str, fallback: float = 4.0) -> float:
    ffprobe = shutil.which("ffprobe")
    if not ffprobe:
        return fallback
    try:
        res = subprocess.run(
            [
                ffprobe,
                "-v",
                "error",
                "-show_entries",
                "format=duration",
                "-of",
                "default=noprint_wrappers=1:nokey=1",
                file_path,
            ],
            capture_output=True,
            text=True,
            timeout=6,
            check=False,
        )
        val = float((res.stdout or "").strip())
        if val > 0.05:
            return round(val, 2)
    except Exception:
        pass
    return fallback


def get_babar_clean_8s_wav() -> Optional[bytes]:
    global _cached_babar_wav
    with _babar_lock:
        if _cached_babar_wav and len(_cached_babar_wav) > 10000:
            return _cached_babar_wav

        candidates = [
            PUBLIC_DIR / "assets" / "aistudio" / "babar-voice-sample_74691ef6.wav",
            PUBLIC_DIR / "assets" / "aistudio" / "babar-voice-sample_1de63eeb.m4a",
            BASE_DIR / "assets" / "babar-voice-sample_1de63eeb.m4a",
        ]
        src_path = next((p for p in candidates if p.is_file()), None)
        if not src_path:
            return None

        tmp_fd, tmp_out = tempfile.mkstemp(prefix="babar_clean_8s_", suffix=".wav")
        os.close(tmp_fd)
        try:
            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-ss",
                    "25.2",
                    "-t",
                    "6.6",
                    "-i",
                    str(src_path),
                    "-af",
                    "highpass=f=80,lowpass=f=10000,dynaudnorm",
                    "-ar",
                    "24000",
                    "-ac",
                    "1",
                    tmp_out,
                ],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                timeout=12,
                check=True,
            )
            if os.path.exists(tmp_out) and os.path.getsize(tmp_out) > 1000:
                with open(tmp_out, "rb") as f:
                    _cached_babar_wav = f.read()
                return _cached_babar_wav
        except Exception:
            try:
                return src_path.read_bytes()
            except Exception:
                return None
        finally:
            try:
                if os.path.exists(tmp_out):
                    os.unlink(tmp_out)
            except Exception:
                pass
    return None


def normalize_ref_to_9s_wav(raw_bytes: bytes, ext: str = ".wav") -> bytes:
    if len(raw_bytes) > 40000 and len(raw_bytes) <= 550000 and ext == ".wav":
        return raw_bytes
    safe_ext = ext if ext in {".wav", ".m4a", ".mp3", ".ogg", ".webm"} else ".wav"
    in_fd, tmp_in = tempfile.mkstemp(prefix="vs_ref_in_", suffix=safe_ext)
    out_fd, tmp_out = tempfile.mkstemp(prefix="vs_ref_out_", suffix=".wav")
    os.close(in_fd)
    os.close(out_fd)
    try:
        with open(tmp_in, "wb") as f:
            f.write(raw_bytes)
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-ss",
                "0.3",
                "-t",
                "9.0",
                "-i",
                tmp_in,
                "-af",
                "highpass=f=80,dynaudnorm",
                "-ar",
                "24000",
                "-ac",
                "1",
                tmp_out,
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=12,
            check=True,
        )
        if os.path.exists(tmp_out) and os.path.getsize(tmp_out) > 44:
            with open(tmp_out, "rb") as f:
                return f.read()
    except Exception:
        pass
    finally:
        for p in (tmp_in, tmp_out):
            try:
                if os.path.exists(p):
                    os.unlink(p)
            except Exception:
                pass
    return raw_bytes


def resolve_reference_audio_buffer(
    ref_audio_base64: str = "",
    ref_audio_url: str = "",
    profile_name: str = "",
) -> Optional[Tuple[bytes, str, str, str]]:
    if ref_audio_base64:
        m = re.match(r"^data:audio/([a-z0-9+-]+);base64,", ref_audio_base64, re.IGNORECASE)
        ext = ".m4a" if m and ("mp4" in m.group(1).lower() or "m4a" in m.group(1).lower()) else ".wav"
        raw = strip_data_url_prefix(ref_audio_base64)
        normalized = normalize_ref_to_9s_wav(raw, ext)
        return (normalized, "reference-9s.wav", "audio/wav", "")

    if (profile_name and "babar" in profile_name.lower()) or (ref_audio_url and "babar" in ref_audio_url.lower()):
        clean_babar = get_babar_clean_8s_wav()
        if clean_babar:
            return (clean_babar, "babar-clean-8s.wav", "audio/wav", BABAR_CLEAN_REF_TRANSCRIPT)

    if ref_audio_url:
        resolved = safe_resolve_media_path(ref_audio_url)
        if resolved:
            ext = resolved.suffix or ".wav"
            return (normalize_ref_to_9s_wav(resolved.read_bytes(), ext), "reference-9s.wav", "audio/wav", "")

    fallback_babar = get_babar_clean_8s_wav()
    if fallback_babar:
        return (fallback_babar, "babar-clean-8s.wav", "audio/wav", BABAR_CLEAN_REF_TRANSCRIPT)
    return None


def clone_with_omnivoice(
    text: str,
    ref_bytes: bytes,
    ref_file_name: str,
    ref_mime_type: str,
    ref_text: str,
    guidance: float = 2.0,
    speed: float = 1.0,
    hf_token: str = "",
) -> Optional[bytes]:
    global _cached_boffire_babar_path
    host = "https://boffire-omnivoice-kabyle.hf.space"
    is_babar_ref = ref_file_name == "babar-clean-8s.wav"
    auth_headers: Dict[str, str] = {}
    if hf_token and hf_token.strip().startswith("hf_"):
        auth_headers["Authorization"] = f"Bearer {hf_token.strip()}"

    for _ in range(2):
        try:
            remote_path = _cached_boffire_babar_path if is_babar_ref else None
            if not remote_path:
                upload_resp = requests.post(
                    f"{host}/gradio_api/upload",
                    headers=auth_headers,
                    files={"files": (ref_file_name, ref_bytes, ref_mime_type)},
                    timeout=9,
                )
                if not upload_resp.ok:
                    continue
                uploaded = upload_resp.json()
                remote_path = uploaded[0] if isinstance(uploaded, list) and uploaded else None
                if not remote_path:
                    continue
                if is_babar_ref:
                    _cached_boffire_babar_path = remote_path

            call_payload = {
                "data": [
                    "OmniVoice",
                    text.strip(),
                    "Upload my own",
                    {"path": remote_path, "meta": {"_type": "gradio.FileData"}},
                    ref_text or "",
                    "Kabyle (default)",
                    min(1.5, max(0.5, float(speed or 1.0))),
                    0,
                    8,
                    float(guidance or 2.0),
                    False,
                    False,
                    0.7,
                    0.95,
                    50,
                    2048,
                    -1,
                    "cpu",
                ]
            }
            call_resp = requests.post(
                f"{host}/gradio_api/call/generate_clone",
                headers={"Content-Type": "application/json", **auth_headers},
                json=call_payload,
                timeout=9,
            )
            if not call_resp.ok:
                if is_babar_ref:
                    _cached_boffire_babar_path = None
                continue
            event_id = (call_resp.json() or {}).get("event_id")
            if not event_id:
                continue

            sse_resp = requests.get(
                f"{host}/gradio_api/call/generate_clone/{event_id}",
                headers=auth_headers,
                timeout=25,
            )
            if not sse_resp.ok:
                continue
            sse_text = sse_resp.text
            if "event: error" in sse_text:
                if is_babar_ref:
                    _cached_boffire_babar_path = None
                continue

            for line in sse_text.splitlines():
                trimmed = line.strip()
                if trimmed.startswith("data: ") and '"url"' in trimmed:
                    parsed = json.loads(trimmed[6:])
                    audio_url = parsed[0].get("url") if isinstance(parsed, list) and parsed else None
                    if audio_url:
                        wav_resp = requests.get(audio_url, headers=auth_headers, timeout=12)
                        if wav_resp.ok and len(wav_resp.content) > 1000:
                            return wav_resp.content
        except Exception:
            if is_babar_ref:
                _cached_boffire_babar_path = None
    return None


def choose_prebuilt_voice(instruct: str = "", profile_name: str = "") -> str:
    lower = f"{instruct} {profile_name}".lower()
    is_female = any(
        k in lower for k in ("female", "librarian", "podcaster", "helpdesk", "sichuan")
    )
    if is_female:
        if "high pitch" in lower or "young adult" in lower:
            return "Zephyr"
        return "Kore"
    if any(k in lower for k in ("very low pitch", "elderly", "crusty", "gravelly")):
        return "Fenrir"
    if any(k in lower for k in ("babar", "young adult", "high pitch")):
        return "Puck"
    return "Charon"


def build_speech_style(
    instruct: str = "",
    language: str = "English",
    profile_name: str = "",
    speed: float = 1.0,
) -> str:
    lower_name = f"{profile_name} {instruct}".lower()
    parts: List[str] = []
    if "babar" in lower_name:
        parts.append(
            "Calm, humble, composed Pakistani cricket captain in a post-match press conference, "
            "warm mid-baritone voice, authentic Pakistani Urdu and English accent, steady measured pacing"
        )
    elif "urdu" in (language or "").lower() or "urdu" in lower_name or "dastaan" in lower_name:
        parts.append(
            "Natural, fluent Pakistani Urdu speaker with clear pronunciation, warm studio vocal presence"
        )
    if instruct.strip():
        parts.append(instruct.strip())
    if language and language != "Auto":
        parts.append(f"Speaking fluently in {language}")
    if speed >= 1.2:
        parts.append("brisk, energetic pace")
    elif speed <= 0.85:
        parts.append("slow, deliberate, measured pace")
    return ". ".join(parts) or "Natural, clear, expressive studio voice"


def _get_gemini_api_key() -> str:
    key = (os.environ.get("GEMINI_API_KEY") or "").strip()
    if not key:
        raise RuntimeError("GEMINI_API_KEY is not configured on the backend server.")
    return key


def gemini_generate_content(model: str, payload: Dict[str, Any], timeout: int = 20) -> Dict[str, Any]:
    api_key = _get_gemini_api_key()
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    resp = requests.post(
        url,
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
        },
        json=payload,
        timeout=timeout,
    )
    if not resp.ok:
        raise RuntimeError(f"Gemini {model} error ({resp.status_code}): {resp.text[:250]}")
    return resp.json()


def gemini_generate_tts_audio(clean_text: str, voice_name: str, style: str) -> Optional[str]:
    payload = {
        "contents": [
            {
                "role": "user",
                "parts": [
                    {
                        "text": clean_text,
                        "speechMetadata": {"style": style},
                    }
                ],
            }
        ],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {"voiceName": voice_name}
                }
            },
        },
    }
    for model in ("gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts"):
        try:
            data = gemini_generate_content(model, payload, timeout=22)
            parts = (
                data.get("candidates", [{}])[0]
                .get("content", {})
                .get("parts", [])
            )
            for p in parts:
                inline = p.get("inlineData") or {}
                b64 = inline.get("data")
                if b64:
                    return b64
        except Exception:
            continue
    return None


def extract_transcript_from_gemini(data: Dict[str, Any]) -> str:
    parts = (
        data.get("candidates", [{}])[0]
        .get("content", {})
        .get("parts", [])
    )
    collected: List[str] = []
    for p in parts:
        txt = p.get("text")
        if isinstance(txt, str) and txt.strip():
            collected.append(txt.strip())
        else:
            at = p.get("audioTranscription") or {}
            if isinstance(at.get("text"), str) and at["text"].strip():
                collected.append(at["text"].strip())
    return " ".join(collected).strip()


def gemini_generate_json_with_fallback(contents: Any, response_schema: Dict[str, Any]) -> str:
    formatted_contents = (
        contents
        if isinstance(contents, list)
        else [{"role": "user", "parts": [{"text": str(contents)}]}]
    )
    payload = {
        "contents": formatted_contents,
        "generationConfig": {
            "responseMimeType": "application/json",
            "responseSchema": response_schema,
        },
    }
    last_err: Optional[Exception] = None
    for model in ("gemini-3.1-flash-lite", "gemini-flash-latest", "gemini-3.8-flash"):
        try:
            data = gemini_generate_content(model, payload, timeout=15)
            txt = extract_transcript_from_gemini(data)
            if txt:
                return txt
        except Exception as exc:
            last_err = exc
    raise RuntimeError(str(last_err) if last_err else "JSON generation failed across all models")
