"""
TheSwiftTools — Unified FastAPI Backend
=======================================
Handles PDF, Document, Image, GIF, Audio, Video, Voice Cloning,
AI Dubbing, ASR Transcription, Persisted Voice Catalog, and Contact APIs.

Run locally:
  pip install -r requirements.txt
  uvicorn main:app --host 0.0.0.0 --port 8000 --reload
"""

from __future__ import annotations

import os
import re

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from helpers import GENERATED_VOICES_DIR, PUBLIC_DIR
from routers.contact_routes import router as contact_router
from routers.dubbing_routes import router as dubbing_router
from routers.media_routes import router as media_router
from routers.pdf_routes import router as pdf_router
from routers.voice_routes import router as voice_router

app = FastAPI(
    title="TheSwiftTools Unified FastAPI Backend",
    version="2.0.0",
    description="Unified Server-Side PDF, Document, Image, Audio, Video, Voice Cloning & AI Dubbing API",
)


def _parse_allowed_origins() -> list[str]:
    raw = os.environ.get("ALLOWED_ORIGINS", "")
    origins = [item.strip().rstrip("/") for item in raw.split(",") if item.strip()]
    defaults = [
        "https://theswifttools.com",
        "https://www.theswifttools.com",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]
    merged: list[str] = []
    for origin in [*origins, *defaults]:
        if origin and origin not in merged:
            merged.append(origin)
    return merged


# Browser fetch(..., { credentials: "include" }) forbids wildcard "*".
# Allowing explicit origins + regex lets Cloudflare Pages preview/prod subdomains work seamlessly.
ALLOWED_ORIGIN_REGEX = os.environ.get(
    "ALLOWED_ORIGIN_REGEX",
    r"^https://([a-z0-9-]+\.)*pages\.dev$|^https://([a-z0-9-]+\.)*theswifttools\.com$|^http://localhost(:\d+)?$|^http://127\.0\.0\.1(:\d+)?$",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_parse_allowed_origins(),
    allow_origin_regex=ALLOWED_ORIGIN_REGEX,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=[
        "Content-Disposition",
        "X-Original-Size",
        "X-Compressed-Size",
        "X-Page-Count",
        "X-Compression-Method",
        "X-Conversion-Engine",
        "X-Extracted-Count",
        "X-Output-Size",
    ],
)


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    detail = exc.detail if isinstance(exc.detail, str) else "Request failed"
    return JSONResponse(status_code=exc.status_code, content={"error": detail, "detail": exc.detail})


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    return JSONResponse(status_code=500, content={"error": str(exc) or "Internal server error"})


@app.get("/api/health")
async def health_check():
    return {
        "ok": True,
        "service": "theswifttools-backend",
        "version": "2.0.0",
    }


app.include_router(pdf_router)
app.include_router(voice_router)
app.include_router(dubbing_router)
app.include_router(media_router)
app.include_router(contact_router)

# Serve generated audio/video files and public samples directly
GENERATED_VOICES_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/generated-voices", StaticFiles(directory=str(GENERATED_VOICES_DIR)), name="generated-voices")

samples_dir = PUBLIC_DIR / "samples"
if samples_dir.exists():
    app.mount("/samples", StaticFiles(directory=str(samples_dir)), name="samples")
