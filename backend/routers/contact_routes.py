import hashlib
import math
import os
import re
import secrets
import time
from datetime import datetime, timezone
from typing import Any, Dict, List

import requests
from fastapi import APIRouter, Body, Request
from fastapi.responses import JSONResponse

router = APIRouter(prefix="/api/contact", tags=["contact"])

CONTACT_RATE_WINDOW_SEC = 15 * 60
CONTACT_MAX_PER_WINDOW = 3
CONTACT_MIN_COOLDOWN_SEC = 60
CONTACT_MIN_DWELL_MS = 2500

DISPOSABLE_EMAIL_DOMAINS = {
    "mailinator.com",
    "tempmail.com",
    "temp-mail.org",
    "10minutemail.com",
    "guerrillamail.com",
    "yopmail.com",
    "trashmail.com",
    "sharklasers.com",
    "getnada.com",
    "maildrop.cc",
    "throwawaymail.com",
    "fakeinbox.com",
}

ALLOWED_TOPICS = {
    "bug-report",
    "feature-request",
    "voice-ai-studio",
    "video-gif-tools",
    "image-pdf-tools",
    "privacy-security",
    "partnership-general",
}

EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$")

_contact_ip_history: Dict[str, List[float]] = {}
_contact_challenges: Dict[str, Dict[str, Any]] = {}
_contact_submissions: List[Dict[str, Any]] = []


def _get_client_ip(request: Request) -> str:
    xff = request.headers.get("x-forwarded-for")
    if xff and xff.strip():
        return xff.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


@router.get("/challenge")
async def get_contact_challenge():
    now_ms = int(time.time() * 1000)
    expired = [
        cid
        for cid, entry in _contact_challenges.items()
        if now_ms - entry["issuedAt"] > 30 * 60 * 1000 or entry["used"]
    ]
    for cid in expired:
        _contact_challenges.pop(cid, None)

    challenge_id = secrets.token_hex(12)
    nonce = secrets.token_hex(16)
    answer_hash = hashlib.sha256(
        f"{challenge_id}:{nonce}:theswifttools-human-v1".encode("utf-8")
    ).hexdigest()

    _contact_challenges[challenge_id] = {
        "answerHash": answer_hash,
        "issuedAt": now_ms,
        "used": False,
    }
    return {
        "challengeId": challenge_id,
        "nonce": nonce,
        "issuedAt": now_ms,
    }


@router.post("")
async def submit_contact(request: Request, body: Dict[str, Any] = Body(...)):
    now_sec = time.time()
    now_ms = int(now_sec * 1000)
    client_ip = _get_client_ip(request)

    prev_timestamps = [
        ts for ts in _contact_ip_history.get(client_ip, []) if now_sec - ts < CONTACT_RATE_WINDOW_SEC
    ]
    if prev_timestamps:
        elapsed = now_sec - prev_timestamps[-1]
        if elapsed < CONTACT_MIN_COOLDOWN_SEC:
            retry_after = math.ceil(CONTACT_MIN_COOLDOWN_SEC - elapsed)
            return JSONResponse(
                status_code=429,
                headers={"Retry-After": str(retry_after)},
                content={
                    "error": f"Please wait {retry_after}s before sending another message.",
                    "code": "RATE_LIMIT_COOLDOWN",
                    "retryAfterSeconds": retry_after,
                },
            )

    if len(prev_timestamps) >= CONTACT_MAX_PER_WINDOW:
        retry_after = math.ceil(CONTACT_RATE_WINDOW_SEC - (now_sec - prev_timestamps[0]))
        return JSONResponse(
            status_code=429,
            headers={"Retry-After": str(retry_after)},
            content={
                "error": f"Rate limit reached ({CONTACT_MAX_PER_WINDOW} messages per 15 minutes). Please try again in {math.ceil(retry_after / 60)} minute(s).",
                "code": "RATE_LIMIT_WINDOW",
                "retryAfterSeconds": retry_after,
            },
        )

    # Honeypot check
    website_url = body.get("website_url")
    company_fax = body.get("company_fax")
    if (isinstance(website_url, str) and website_url.strip()) or (
        isinstance(company_fax, str) and company_fax.strip()
    ):
        return {"ok": True, "ticketId": f"TST-{secrets.token_hex(3).upper()}"}

    # Dwell time check
    try:
        loaded_at = float(body.get("formLoadedAt"))
    except (TypeError, ValueError):
        loaded_at = 0.0
    if loaded_at <= 0 or (now_ms - loaded_at) < CONTACT_MIN_DWELL_MS:
        return JSONResponse(
            status_code=400,
            content={
                "error": "Submission was too fast. Please complete the form and security check carefully.",
                "code": "BOT_SPEED_DETECTED",
            },
        )

    challenge_id = str(body.get("challengeId") or "")
    challenge_token = str(body.get("challengeToken") or "")
    if not challenge_id or not challenge_token:
        return JSONResponse(
            status_code=400,
            content={
                "error": "Please complete the security verification check before submitting.",
                "code": "CAPTCHA_REQUIRED",
            },
        )

    stored = _contact_challenges.get(challenge_id)
    if not stored or stored["used"] or (now_ms - stored["issuedAt"]) > 30 * 60 * 1000:
        return JSONResponse(
            status_code=400,
            content={
                "error": "Security verification expired. Please re-verify the security checkbox and try again.",
                "code": "CAPTCHA_EXPIRED",
            },
        )
    if stored["answerHash"] != challenge_token:
        return JSONResponse(
            status_code=400,
            content={
                "error": "Security verification failed. Please refresh the verification check.",
                "code": "CAPTCHA_INVALID",
            },
        )

    recaptcha_secret = (os.environ.get("RECAPTCHA_SECRET_KEY") or "").strip()
    recaptcha_token = body.get("recaptchaToken")
    if recaptcha_secret and recaptcha_token:
        try:
            verify_res = requests.post(
                "https://www.google.com/recaptcha/api/siteverify",
                data={
                    "secret": recaptcha_secret,
                    "response": str(recaptcha_token),
                    "remoteip": client_ip,
                },
                timeout=8,
            )
            if not (verify_res.json() or {}).get("success"):
                return JSONResponse(
                    status_code=400,
                    content={"error": "reCAPTCHA verification failed. Please try again.", "code": "RECAPTCHA_FAILED"},
                )
        except Exception:
            return JSONResponse(
                status_code=400,
                content={"error": "reCAPTCHA verification failed. Please try again.", "code": "RECAPTCHA_FAILED"},
            )

    clean_name = str(body.get("name") or "").strip()
    clean_email = str(body.get("email") or "").strip().lower()
    clean_topic = str(body.get("topic") or "").strip()
    clean_tool_url = str(body.get("toolUrl") or "").strip()
    clean_message = str(body.get("message") or "").strip()

    if len(clean_name) < 2 or len(clean_name) > 80:
        return JSONResponse(
            status_code=400,
            content={"error": "Please enter a valid name between 2 and 80 characters.", "field": "name"},
        )
    if re.search(r"https?://|<[^>]+>", clean_name, re.IGNORECASE):
        return JSONResponse(
            status_code=400,
            content={"error": "Name cannot contain URLs or HTML tags.", "field": "name"},
        )
    if not EMAIL_REGEX.match(clean_email) or len(clean_email) > 160:
        return JSONResponse(
            status_code=400,
            content={"error": "Please enter a valid email address.", "field": "email"},
        )
    email_domain = clean_email.split("@", 1)[1] if "@" in clean_email else ""
    if email_domain in DISPOSABLE_EMAIL_DOMAINS:
        return JSONResponse(
            status_code=400,
            content={
                "error": "Disposable or temporary email addresses are not permitted. Please use a permanent email.",
                "field": "email",
            },
        )
    if clean_topic not in ALLOWED_TOPICS:
        return JSONResponse(
            status_code=400,
            content={"error": "Please select a valid inquiry topic.", "field": "topic"},
        )
    if len(clean_tool_url) > 200:
        return JSONResponse(
            status_code=400,
            content={"error": "Tool name or URL must be under 200 characters.", "field": "toolUrl"},
        )
    if len(clean_message) < 20 or len(clean_message) > 2000:
        return JSONResponse(
            status_code=400,
            content={"error": "Message must be between 20 and 2,000 characters.", "field": "message"},
        )
    if len(re.findall(r"https?://", clean_message, re.IGNORECASE)) > 3:
        return JSONResponse(
            status_code=400,
            content={"error": "Message contains too many external links (maximum 3 allowed).", "field": "message"},
        )

    stored["used"] = True
    prev_timestamps.append(now_sec)
    _contact_ip_history[client_ip] = prev_timestamps

    ticket_id = f"TST-{secrets.token_hex(3).upper()}"
    created_at = datetime.now(timezone.utc).isoformat()
    _contact_submissions.append(
        {
            "ticketId": ticket_id,
            "name": clean_name,
            "email": clean_email,
            "topic": clean_topic,
            "toolUrl": clean_tool_url or None,
            "message": clean_message,
            "createdAt": created_at,
        }
    )
    if len(_contact_submissions) > 200:
        _contact_submissions.pop(0)

    return {
        "ok": True,
        "ticketId": ticket_id,
        "receivedAt": created_at,
        "cooldownSeconds": CONTACT_MIN_COOLDOWN_SEC,
        "remainingInWindow": max(0, CONTACT_MAX_PER_WINDOW - len(prev_timestamps)),
    }
