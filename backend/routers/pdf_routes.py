import base64
import html as html_lib
import io
import json
import os
import re
import shutil
import subprocess
import tempfile
import time
import zipfile
from collections import Counter
from pathlib import Path
from typing import Any, Dict, List, Optional
from xml.sax.saxutils import escape as xml_escape

import fitz  # PyMuPDF
from docx import Document as DocxDocument
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt, RGBColor
from fastapi import APIRouter, Body, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.responses import JSONResponse, Response
from PIL import Image
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import HRFlowable, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

try:
    from pillow_heif import register_heif_opener
    register_heif_opener()
except ImportError:
    pass

try:
    from pdf2docx import Converter as Pdf2DocxConverter
    HAS_PDF2DOCX = True
except ImportError:
    HAS_PDF2DOCX = False

from helpers import BASE_DIR

router = APIRouter(prefix="/api/pdf", tags=["pdf"])


def parse_page_ranges(range_str: str, max_pages: int) -> List[int]:
    if not range_str or range_str.strip().lower() == "all":
        return list(range(1, max_pages + 1))
    pages = set()
    for part in range_str.split(","):
        part = part.strip()
        if not part:
            continue
        if "-" in part:
            bounds = part.split("-", 1)
            try:
                s, e = int(bounds[0].strip()), int(bounds[1].strip())
                start = max(1, min(s, e))
                end = min(max_pages, max(s, e))
                for p in range(start, end + 1):
                    pages.add(p)
            except ValueError:
                continue
        else:
            try:
                p = int(part)
                if 1 <= p <= max_pages:
                    pages.add(p)
            except ValueError:
                continue
    return sorted(pages)


def render_pdf_preview_pages(
    pdf_bytes: bytes, dpi: int = 150, quality: int = 88, max_pages: int = 20
) -> List[Dict[str, Any]]:
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    limit = min(len(doc), max_pages)
    pages_out: List[Dict[str, Any]] = []
    for idx in range(limit):
        pix = doc[idx].get_pixmap(dpi=dpi, alpha=False)
        jpg_bytes = pix.tobytes("jpeg", jpg_quality=quality)
        pages_out.append(
            {
                "pageNumber": idx + 1,
                "dataUrl": f"data:image/jpeg;base64,{base64.b64encode(jpg_bytes).decode('ascii')}",
            }
        )
    return pages_out


def wants_bundle_response(request: Request, bundle_form: Optional[str] = None) -> bool:
    if bundle_form == "1":
        return True
    if request.query_params.get("bundle") == "1":
        return True
    if request.headers.get("x-accept-bundle") == "1":
        return True
    return False


def send_pdf_or_bundle(
    request: Request,
    pdf_bytes: bytes,
    file_name: str,
    bundle_form: Optional[str] = None,
    meta: Optional[Dict[str, Any]] = None,
    extra_headers: Optional[Dict[str, str]] = None,
) -> Response:
    meta = meta or {}
    if wants_bundle_response(request, bundle_form):
        try:
            doc = fitz.open(stream=pdf_bytes, filetype="pdf")
            page_count = int(meta.get("pageCount") or len(doc))
        except Exception:
            page_count = int(meta.get("pageCount") or 1)

        previews = render_pdf_preview_pages(pdf_bytes, dpi=150, quality=88, max_pages=min(page_count, 20))
        payload = {
            "fileName": file_name,
            "sizeBytes": len(pdf_bytes),
            "pageCount": page_count,
            "pdfBase64": base64.b64encode(pdf_bytes).decode("ascii"),
            "previewPages": previews,
            **meta,
        }
        return JSONResponse(payload)

    headers = {
        "Content-Disposition": f'attachment; filename="{file_name}"',
        **(extra_headers or {}),
    }
    return Response(content=pdf_bytes, media_type="application/pdf", headers=headers)


def safe_filename(name: Optional[str], fallback: str = "document.pdf") -> str:
    base = Path(name or fallback).name
    cleaned = re.sub(r"[^a-zA-Z0-9._-]", "_", base)
    return cleaned or fallback


def html_to_reportlab_pdf(html_content: str, title: str = "Converted Document") -> bytes:
    buf = io.BytesIO()
    styles = getSampleStyleSheet()
    body_style = ParagraphStyle(
        "SwiftBody",
        parent=styles["BodyText"],
        fontSize=10.5,
        leading=15,
        spaceAfter=6,
    )
    h1_style = ParagraphStyle(
        "SwiftH1",
        parent=styles["Heading1"],
        fontSize=17,
        leading=22,
        spaceBefore=8,
        spaceAfter=8,
        textColor=colors.HexColor("#111827"),
    )
    h2_style = ParagraphStyle(
        "SwiftH2",
        parent=styles["Heading2"],
        fontSize=13,
        leading=18,
        spaceBefore=10,
        spaceAfter=5,
        textColor=colors.HexColor("#B91C1C"),
    )

    story: List[Any] = []
    # Extract tables and blocks in order
    token_pattern = re.compile(
        r"(<table\b[^>]*>[\s\S]*?</table>|<h1\b[^>]*>[\s\S]*?</h1>|<h2\b[^>]*>[\s\S]*?</h2>|<h3\b[^>]*>[\s\S]*?</h3>|<li\b[^>]*>[\s\S]*?</li>|<p\b[^>]*>[\s\S]*?</p>|<hr\b[^>]*/?>)",
        re.IGNORECASE,
    )
    matches = token_pattern.findall(html_content or "")
    if not matches and html_content:
        for para in re.split(r"\n\n+", html_content.strip()):
            clean = xml_escape(re.sub(r"<[^>]+>", "", html_lib.unescape(para)).strip())
            if clean:
                story.append(Paragraph(clean, body_style))

    for block in matches:
        low = block.lower()
        if low.startswith("<hr"):
            story.append(HRFlowable(width="100%", thickness=0.8, color=colors.HexColor("#E4E4E7")))
            story.append(Spacer(1, 6))
        elif low.startswith("<table"):
            rows_data: List[List[str]] = []
            for tr in re.findall(r"<tr\b[^>]*>([\s\S]*?)</tr>", block, re.IGNORECASE):
                cells = re.findall(r"<t[dh]\b[^>]*>([\s\S]*?)</t[dh]>", tr, re.IGNORECASE)
                row_vals = [
                    html_lib.unescape(re.sub(r"<[^>]+>", " ", c)).strip() for c in cells
                ]
                if row_vals:
                    rows_data.append(row_vals)
            if rows_data:
                col_count = max(len(r) for r in rows_data)
                padded = [r + [""] * (col_count - len(r)) for r in rows_data]
                wrapped_rows = [
                    [Paragraph(xml_escape(str(c)), body_style) for c in r] for r in padded
                ]
                t = Table(wrapped_rows, hAlign="LEFT", repeatRows=1)
                t.setStyle(
                    TableStyle(
                        [
                            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#F4F4F5")),
                            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                            ("GRID", (0, 0), (-1, -1), 0.6, colors.HexColor("#D4D4D8")),
                            ("VALIGN", (0, 0), (-1, -1), "TOP"),
                            ("PADDING", (0, 0), (-1, -1), 6),
                        ]
                    )
                )
                story.append(t)
                story.append(Spacer(1, 10))
        else:
            txt = html_lib.unescape(re.sub(r"<[^>]+>", "", block)).strip()
            if not txt:
                continue
            safe_txt = xml_escape(txt)
            if low.startswith("<h1"):
                story.append(Paragraph(safe_txt, h1_style))
            elif low.startswith("<h2"):
                story.append(Paragraph(safe_txt, h2_style))
            elif low.startswith("<h3"):
                story.append(Paragraph(f"<b>{safe_txt}</b>", body_style))
            elif low.startswith("<li"):
                story.append(Paragraph(f"&bull; {safe_txt}", body_style))
            else:
                story.append(Paragraph(safe_txt, body_style))

    if not story:
        story.append(Paragraph(xml_escape(title), h1_style))

    SimpleDocTemplate(buf, pagesize=A4, title=title).build(story)
    return buf.getvalue()


@router.get("/ping")
async def pdf_ping():
    return JSONResponse(
        {"ok": True, "ts": int(time.time() * 1000)},
        headers={"Cache-Control": "no-store, no-cache, must-revalidate, max-age=0"},
    )


@router.get("/fastapi-source")
async def get_fastapi_source():
    main_py = (BASE_DIR / "main.py").read_text(encoding="utf-8")
    req_txt = (BASE_DIR / "requirements.txt").read_text(encoding="utf-8")
    return {"mainPy": main_py, "requirementsTxt": req_txt}


@router.get("/sample")
async def get_sample_pdf(type: str = Query("report")):
    if type == "table-invoice":
        sample_html = """
          <h1>TheSwiftTools Enterprise Financial &amp; Operations Report (Q1-Q4)</h1>
          <p>Prepared For: Global Operations &amp; Finance Committee | Document ID: TST-2026-FIN-09</p>
          <p>This document contains multi-column financial and operational tables designed for testing 1:1 PDF-to-Word (.DOCX) table reconstruction and cell editing.</p>
          <h2>1. Quarterly Cloud &amp; AI Compute Expenditure Breakdown</h2>
          <table>
            <tr><th>Cost Center</th><th>Q1 Actual</th><th>Q2 Actual</th><th>Q3 Actual</th><th>Q4 Forecast</th></tr>
            <tr><td>24kHz Voice Synthesis Nodes</td><td>$18,400.00</td><td>$21,250.00</td><td>$24,800.00</td><td>$27,500.00</td></tr>
            <tr><td>FFmpeg Video &amp; GIF Clusters</td><td>$12,100.00</td><td>$13,900.00</td><td>$15,600.00</td><td>$16,800.00</td></tr>
            <tr><td>Document &amp; PDF Processing</td><td>$6,450.00</td><td>$7,120.00</td><td>$7,890.00</td><td>$8,400.00</td></tr>
            <tr><td>CDN &amp; Edge Caching</td><td>$4,200.00</td><td>$4,550.00</td><td>$4,920.00</td><td>$5,300.00</td></tr>
            <tr><td>Total Quarterly Spend</td><td>$41,150.00</td><td>$46,820.00</td><td>$53,210.00</td><td>$58,000.00</td></tr>
          </table>
          <h2>2. Engineering Deliverable &amp; SLA Compliance Matrix</h2>
          <table>
            <tr><th>Suite Module</th><th>Lead Team</th><th>Target Latency</th><th>SLA Status</th></tr>
            <tr><td>PDF to Editable Word (pdf2docx)</td><td>Document Core</td><td>&lt; 2.8 seconds</td><td>Verified 99.98%</td></tr>
            <tr><td>Voice Cloning &amp; Dubbing Studio</td><td>Audio AI Lab</td><td>&lt; 2.5 seconds</td><td>Verified 99.96%</td></tr>
            <tr><td>Lossless Video Trimmer &amp; LUTs</td><td>Media Pipeline</td><td>&lt; 1.4 seconds</td><td>Verified 99.99%</td></tr>
          </table>
        """
        pdf_bytes = html_to_reportlab_pdf(sample_html, "TheSwiftTools Financial & Table Report")
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": 'attachment; filename="TheSwiftTools_Financial_Tables_Report.pdf"'},
        )

    doc = fitz.open()
    sample_pages = [
        (
            "TheSwiftTools -- Page 1: Executive Overview",
            "High-Precision Server-Side PDF Processing Suite",
            (0.86, 0.15, 0.15),
            [
                "This multi-page document is generated for testing Merge, Split, Rotate, Compress, and PDF-to-JPG.",
                "* Powered by Ghostscript + PyMuPDF vector stream manipulation.",
                "* 100% accurate font embedding, vector graphics, and DPI scaling.",
                "* Zero client-side worker crashes or browser memory limits.",
            ],
        ),
        (
            "TheSwiftTools -- Page 2: Financial & Tax Summary",
            "Quarterly Revenue & Amortization Breakdown",
            (0.15, 0.39, 0.92),
            [
                "Q1 Revenue: $142,500.00   |   Operating Margin: 34.2%",
                "Q2 Revenue: $168,900.00   |   Operating Margin: 38.7%",
                "Q3 Revenue: $194,200.00   |   Operating Margin: 41.5%",
                "Q4 Revenue: $231,800.00   |   Operating Margin: 44.0%",
            ],
        ),
        (
            "TheSwiftTools -- Page 3: Architecture & Security",
            "Zero-Retention Ephemeral File Processing",
            (0.02, 0.59, 0.41),
            [
                "All uploaded PDF, Word, and Image files are processed in isolated temporary buffers.",
                "Files are immediately unlinked after response streaming completes.",
                "Try rotating this page 90 degrees or extracting Pages 1-2 in Split PDF!",
            ],
        ),
        (
            "TheSwiftTools -- Page 4: Appendix & Verification",
            "End-to-End Checksum & Render Verification",
            (0.49, 0.23, 0.93),
            [
                "Page 4 of 4 -- Verify multi-page range extraction (e.g., 1, 3-4).",
                "Verify 200 DPI / 300 DPI JPG rendering and 1-click ZIP bundle export.",
            ],
        ),
    ]
    for idx, (title, subtitle, color, lines) in enumerate(sample_pages):
        page = doc.new_page(width=595.28, height=841.89)
        page.draw_rect(fitz.Rect(45, 50, 550, 130), color=color, fill=color)
        page.insert_text((65, 84), title, fontsize=16, fontname="helv", color=(1, 1, 1))
        page.insert_text((65, 110), subtitle, fontsize=10.5, fontname="helv", color=(0.95, 0.95, 0.95))
        page.draw_rect(fitz.Rect(45, 160, 550, 420), color=color, width=1.5, fill=(0.98, 0.98, 0.99))
        y = 195
        for ln in lines:
            page.insert_text((65, y), ln, fontsize=11, fontname="helv", color=(0.15, 0.15, 0.2))
            y += 34
        page.draw_rect(fitz.Rect(195, 490, 400, 650), color=color, width=2, fill=(0.94, 0.95, 0.97))
        page.insert_text((248, 570), f"PAGE {idx + 1}", fontsize=24, fontname="helv", color=color)
        page.insert_text((225, 605), "TOP ^ ORIENTATION MARKER", fontsize=10, fontname="helv", color=(0.35, 0.35, 0.4))

    out_bytes = doc.tobytes(deflate=True)
    safe_type = re.sub(r"[^a-zA-Z0-9_-]", "", type) or "report"
    return Response(
        content=out_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="theswifttools-sample-{safe_type}.pdf"'},
    )


@router.get("/sample-docx")
async def get_sample_docx():
    d = DocxDocument()
    h1 = d.add_heading("TheSwiftTools Enterprise Proposal", level=1)
    for run in h1.runs:
        run.font.color.rgb = RGBColor(0x18, 0x18, 0x1B)

    d.add_paragraph(
        "Prepared by TheSwiftTools Document & Media Engineering Suite. "
        "This sample Word (.DOCX) file is pre-formatted for testing Word-to-PDF conversion."
    )
    d.add_heading("1. Key Architecture Highlights", level=2)
    for bullet in [
        "100% Zero-Retention ephemeral processing in isolated buffers",
        "High-fidelity PDF generation with clean typography & multi-column tables",
        "Direct Cloudflare Pages + Oracle Cloud FastAPI deployment ready",
    ]:
        d.add_paragraph(bullet, style="List Bullet")

    d.add_heading("2. Suite Benchmarks", level=2)
    tbl = d.add_table(rows=4, cols=3)
    rows = [
        ["Module", "Engine", "Status"],
        ["PDF Compressor", "Ghostscript + PyMuPDF", "Active"],
        ["PDF to Editable Word", "Artifex pdf2docx", "Active"],
        ["Voice & Video Studio", "FFmpeg + OmniVoice", "Active"],
    ]
    for r_i, row_vals in enumerate(rows):
        for c_i, val in enumerate(row_vals):
            tbl.cell(r_i, c_i).text = val

    buf = io.BytesIO()
    d.save(buf)
    return Response(
        content=buf.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": 'attachment; filename="TheSwiftTools_Enterprise_Proposal.docx"'},
    )


@router.post("/inspect")
async def inspect_pdf(file: UploadFile = File(...)):
    raw = await file.read()
    try:
        doc = fitz.open(stream=raw, filetype="pdf")
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid or encrypted PDF: {exc}")

    pages_info = []
    max_thumbs = min(len(doc), 24)
    for idx in range(len(doc)):
        page = doc[idx]
        rect = page.rect
        thumb_b64 = None
        if idx < max_thumbs:
            pix = page.get_pixmap(dpi=72, alpha=False)
            jpg_bytes = pix.tobytes("jpeg", jpg_quality=80)
            thumb_b64 = f"data:image/jpeg;base64,{base64.b64encode(jpg_bytes).decode('ascii')}"
        pages_info.append(
            {
                "pageNumber": idx + 1,
                "width": round(rect.width),
                "height": round(rect.height),
                "rotation": page.rotation,
                "thumbnailDataUrl": thumb_b64,
            }
        )

    return {
        "fileName": file.filename or "document.pdf",
        "fileSize": len(raw),
        "pageCount": len(doc),
        "pages": pages_info,
    }


@router.post("/preview-pages")
async def preview_pdf_pages(
    file: UploadFile = File(...),
    dpi: int = Form(150),
):
    raw = await file.read()
    try:
        doc = fitz.open(stream=raw, filetype="pdf")
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid PDF: {exc}")

    clamped_dpi = max(96, min(200, dpi))
    pages = render_pdf_preview_pages(raw, dpi=clamped_dpi, quality=90, max_pages=20)
    return {
        "pageCount": len(doc),
        "renderedCount": len(pages),
        "dpi": clamped_dpi,
        "pages": pages,
    }


@router.post("/compress")
async def compress_pdf(
    request: Request,
    file: UploadFile = File(...),
    level: str = Form("recommended"),
    bundle: Optional[str] = Form(None),
):
    raw = await file.read()
    try:
        doc = fitz.open(stream=raw, filetype="pdf")
        page_count = len(doc)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid PDF: {exc}")

    safe_level = level if level in ("extreme", "high_quality", "recommended") else "recommended"
    candidates = [(raw, "original-already-optimal")]

    try:
        doc.subset_fonts()
        pymupdf_bytes = doc.tobytes(garbage=4, deflate=True, clean=True)
        candidates.append((pymupdf_bytes, f"pymupdf-{safe_level}"))
    except Exception:
        pass

    if shutil.which("gs"):
        tmp_dir = tempfile.mkdtemp(prefix="swift_cmp_")
        try:
            in_path = os.path.join(tmp_dir, "in.pdf")
            out_path = os.path.join(tmp_dir, "out.pdf")
            with open(in_path, "wb") as f:
                f.write(raw)
            pdf_setting = (
                "/screen"
                if safe_level == "extreme"
                else "/printer"
                if safe_level == "high_quality"
                else "/ebook"
            )
            dpi = 72 if safe_level == "extreme" else 220 if safe_level == "high_quality" else 130
            subprocess.run(
                [
                    "gs",
                    "-sDEVICE=pdfwrite",
                    "-dCompatibilityLevel=1.4",
                    f"-dPDFSETTINGS={pdf_setting}",
                    "-dEmbedAllFonts=true",
                    "-dSubsetFonts=true",
                    "-dDetectDuplicateImages=true",
                    "-dDownsampleColorImages=true",
                    "-dDownsampleGrayImages=true",
                    "-dDownsampleMonoImages=true",
                    f"-dColorImageResolution={dpi}",
                    f"-dGrayImageResolution={dpi}",
                    f"-dMonoImageResolution={dpi * 2}",
                    "-dNOPAUSE",
                    "-dQUIET",
                    "-dBATCH",
                    f"-sOutputFile={out_path}",
                    in_path,
                ],
                check=True,
                timeout=45,
            )
            if os.path.exists(out_path):
                with open(out_path, "rb") as f:
                    gs_bytes = f.read()
                if len(gs_bytes) > 100:
                    candidates.append((gs_bytes, f"ghostscript-{safe_level}"))
        except Exception:
            pass
        finally:
            shutil.rmtree(tmp_dir, ignore_errors=True)

    candidates.sort(key=lambda item: len(item[0]))
    best_bytes, best_method = candidates[0]
    out_name = f"compressed-{safe_filename(file.filename)}"

    return send_pdf_or_bundle(
        request,
        best_bytes,
        out_name,
        bundle_form=bundle,
        meta={
            "originalSize": len(raw),
            "compressedSize": len(best_bytes),
            "pageCount": page_count,
            "method": best_method,
        },
        extra_headers={
            "X-Original-Size": str(len(raw)),
            "X-Compressed-Size": str(len(best_bytes)),
            "X-Page-Count": str(page_count),
            "X-Compression-Method": best_method,
        },
    )


@router.post("/pdf-to-jpg")
async def pdf_to_jpg(
    file: UploadFile = File(...),
    dpi: int = Form(150),
    quality: int = Form(92),
    ranges: str = Form("all"),
):
    raw = await file.read()
    try:
        doc = fitz.open(stream=raw, filetype="pdf")
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid PDF: {exc}")

    clamped_dpi = max(72, min(300, dpi))
    clamped_quality = max(50, min(100, quality))
    target_pages = parse_page_ranges(ranges, len(doc))
    base_name = (file.filename or "document.pdf").rsplit(".", 1)[0]

    zip_buf = io.BytesIO()
    pages_payload = []

    with zipfile.ZipFile(zip_buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for p_num in target_pages:
            page = doc[p_num - 1]
            pix = page.get_pixmap(dpi=clamped_dpi, alpha=False)
            jpg_bytes = pix.tobytes("jpeg", jpg_quality=clamped_quality)
            fname = f"{base_name}-page-{p_num:02d}.jpg"
            zf.writestr(fname, jpg_bytes)
            pages_payload.append(
                {
                    "pageNumber": p_num,
                    "fileName": fname,
                    "sizeBytes": len(jpg_bytes),
                    "dataUrl": f"data:image/jpeg;base64,{base64.b64encode(jpg_bytes).decode('ascii')}",
                }
            )

    zip_bytes = zip_buf.getvalue()
    return JSONResponse(
        {
            "fileName": file.filename,
            "totalPages": len(doc),
            "convertedCount": len(pages_payload),
            "dpi": clamped_dpi,
            "quality": clamped_quality,
            "pages": pages_payload,
            "zipFileName": f"{base_name}-jpg-pages.zip",
            "zipDataUrl": f"data:application/zip;base64,{base64.b64encode(zip_bytes).decode('ascii')}",
        }
    )


@router.post("/merge")
async def merge_pdfs(
    request: Request,
    files: List[UploadFile] = File(...),
    ranges: Optional[str] = Form(None),
    bundle: Optional[str] = Form(None),
):
    if len(files) < 2:
        raise HTTPException(status_code=400, detail="Upload at least 2 PDF files to merge.")

    ranges_list: List[str] = []
    if ranges:
        try:
            ranges_list = json.loads(ranges)
        except Exception:
            ranges_list = []

    merged = fitz.open()
    for idx, upload in enumerate(files):
        raw = await upload.read()
        src = fitz.open(stream=raw, filetype="pdf")
        r_spec = ranges_list[idx] if idx < len(ranges_list) else "all"
        selected_pages = parse_page_ranges(r_spec, len(src))
        for p_num in selected_pages:
            merged.insert_pdf(src, from_page=p_num - 1, to_page=p_num - 1)

    out_bytes = merged.tobytes(garbage=3, deflate=True)
    return send_pdf_or_bundle(
        request,
        out_bytes,
        "merged-document.pdf",
        bundle_form=bundle,
        meta={"pageCount": len(merged)},
        extra_headers={
            "X-Page-Count": str(len(merged)),
            "X-Output-Size": str(len(out_bytes)),
        },
    )


@router.post("/split")
async def split_pdf(
    request: Request,
    file: UploadFile = File(...),
    ranges: str = Form("1"),
    outputMode: Optional[str] = Form(None),
    mode: Optional[str] = Form(None),
    bundle: Optional[str] = Form(None),
):
    raw = await file.read()
    src = fitz.open(stream=raw, filetype="pdf")
    pages_to_extract = parse_page_ranges(ranges, len(src))
    if not pages_to_extract:
        raise HTTPException(status_code=400, detail="No valid page numbers matched your selection.")

    raw_mode = outputMode or mode or "single"
    is_zip = raw_mode in ("zip", "separate_zip")
    wants_json = (
        wants_bundle_response(request, bundle)
        or "application/json" in (request.headers.get("accept") or "").lower()
        or mode is not None
    )
    base_name = safe_filename(file.filename, "document.pdf").rsplit(".", 1)[0]

    if is_zip:
        zip_buf = io.BytesIO()
        with zipfile.ZipFile(zip_buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
            for p_num in pages_to_extract:
                single = fitz.open()
                single.insert_pdf(src, from_page=p_num - 1, to_page=p_num - 1)
                zf.writestr(
                    f"{base_name}-page-{p_num:02d}.pdf",
                    single.tobytes(garbage=2, deflate=True),
                )
        zip_bytes = zip_buf.getvalue()
        zip_file_name = f"{base_name}-split-pages.zip"
        if wants_json:
            zip_b64 = base64.b64encode(zip_bytes).decode("ascii")
            return JSONResponse(
                {
                    "mode": "separate_zip",
                    "extractedPages": pages_to_extract,
                    "zipFileName": zip_file_name,
                    "zipSizeBytes": len(zip_bytes),
                    "zipDataUrl": f"data:application/zip;base64,{zip_b64}",
                    "zipBase64": zip_b64,
                }
            )
        return Response(
            content=zip_bytes,
            media_type="application/zip",
            headers={
                "X-Extracted-Count": str(len(pages_to_extract)),
                "Content-Disposition": f'attachment; filename="{zip_file_name}"',
            },
        )

    out_doc = fitz.open()
    for p_num in pages_to_extract:
        out_doc.insert_pdf(src, from_page=p_num - 1, to_page=p_num - 1)
    out_bytes = out_doc.tobytes(garbage=3, deflate=True)
    out_file_name = f"split-{base_name}.pdf"

    return send_pdf_or_bundle(
        request,
        out_bytes,
        out_file_name,
        bundle_form="1" if wants_json else bundle,
        meta={
            "mode": "merged_pdf",
            "extractedPages": pages_to_extract,
            "extractedCount": len(pages_to_extract),
            "pageCount": len(pages_to_extract),
            "pdfDataUrl": f"data:application/pdf;base64,{base64.b64encode(out_bytes).decode('ascii')}",
        },
        extra_headers={
            "X-Extracted-Count": str(len(pages_to_extract)),
            "X-Output-Size": str(len(out_bytes)),
        },
    )


@router.post("/rotate")
async def rotate_pdf(
    request: Request,
    file: UploadFile = File(...),
    angle: int = Form(90),
    ranges: str = Form("all"),
    pageRotations: Optional[str] = Form(None),
    bundle: Optional[str] = Form(None),
):
    raw = await file.read()
    doc = fitz.open(stream=raw, filetype="pdf")

    per_page: Dict[str, int] = {}
    if pageRotations:
        try:
            per_page = json.loads(pageRotations)
        except Exception:
            per_page = {}

    if per_page:
        for p_str, delta in per_page.items():
            try:
                idx = int(p_str) - 1
                if 0 <= idx < len(doc) and delta:
                    page = doc[idx]
                    page.set_rotation((page.rotation + int(delta)) % 360)
            except Exception:
                continue
    else:
        for p_num in parse_page_ranges(ranges, len(doc)):
            page = doc[p_num - 1]
            page.set_rotation((page.rotation + angle) % 360)

    out_bytes = doc.tobytes(garbage=2, deflate=True)
    return send_pdf_or_bundle(
        request,
        out_bytes,
        f"rotated-{safe_filename(file.filename)}",
        bundle_form=bundle,
        meta={"pageCount": len(doc)},
        extra_headers={"X-Page-Count": str(len(doc))},
    )


@router.post("/images-to-pdf")
async def images_to_pdf(
    request: Request,
    files: List[UploadFile] = File(...),
    pageSize: str = Form("a4"),
    orientation: str = Form("portrait"),
    margin: int = Form(24),
    bundle: Optional[str] = Form(None),
):
    if not files:
        raise HTTPException(status_code=400, detail="Please upload at least one image file.")

    clamped_margin = max(0, min(100, margin))
    out_doc = fitz.open()
    for upload in files:
        raw = await upload.read()
        img = Image.open(io.BytesIO(raw)).convert("RGB")
        jpg_buf = io.BytesIO()
        img.save(jpg_buf, format="JPEG", quality=92)
        jpg_bytes = jpg_buf.getvalue()

        if pageSize == "fit":
            p_w, p_h = img.width + clamped_margin * 2, img.height + clamped_margin * 2
            page = out_doc.new_page(width=p_w, height=p_h)
            page.insert_image(
                fitz.Rect(clamped_margin, clamped_margin, p_w - clamped_margin, p_h - clamped_margin),
                stream=jpg_bytes,
            )
        else:
            base_w, base_h = (612, 792) if pageSize == "letter" else (595.28, 841.89)
            use_landscape = orientation == "landscape" or (
                orientation == "auto" and img.width > img.height
            )
            p_w, p_h = (base_h, base_w) if use_landscape else (base_w, base_h)
            page = out_doc.new_page(width=p_w, height=p_h)
            avail_w, avail_h = max(50, p_w - clamped_margin * 2), max(50, p_h - clamped_margin * 2)
            scale = min(avail_w / img.width, avail_h / img.height)
            draw_w, draw_h = img.width * scale, img.height * scale
            x0, y0 = (p_w - draw_w) / 2, (p_h - draw_h) / 2
            page.insert_image(fitz.Rect(x0, y0, x0 + draw_w, y0 + draw_h), stream=jpg_bytes)

    out_bytes = out_doc.tobytes(deflate=True)
    return send_pdf_or_bundle(
        request,
        out_bytes,
        "images-combined.pdf",
        bundle_form=bundle,
        meta={"pageCount": len(out_doc)},
        extra_headers={"X-Page-Count": str(len(out_doc))},
    )


@router.post("/word-to-pdf")
async def word_to_pdf(
    request: Request,
    file: Optional[UploadFile] = File(None),
    html: Optional[str] = Form(None),
    title: Optional[str] = Form(None),
    bundle: Optional[str] = Form(None),
):
    if file is None and not html:
        raise HTTPException(
            status_code=400, detail="Please upload a .docx file or provide document HTML."
        )

    if file is not None:
        raw = await file.read()
        orig_name = safe_filename(file.filename, "document.docx")
        base_name = orig_name.rsplit(".", 1)[0]
        lower_name = orig_name.lower()

        # 1. Native LibreOffice if installed
        soffice = shutil.which("libreoffice") or shutil.which("soffice")
        if soffice and lower_name.endswith((".docx", ".doc", ".rtf", ".odt")):
            tmp_dir = tempfile.mkdtemp(prefix="swift_docx_")
            try:
                in_path = os.path.join(tmp_dir, orig_name)
                profile_dir = os.path.join(tmp_dir, "lo_profile")
                with open(in_path, "wb") as f:
                    f.write(raw)
                subprocess.run(
                    [
                        soffice,
                        "--headless",
                        "--nologo",
                        "--nofirststartwizard",
                        "--norestore",
                        f"-env:UserInstallation=file://{profile_dir}",
                        "--convert-to",
                        "pdf:writer_pdf_Export",
                        "--outdir",
                        tmp_dir,
                        in_path,
                    ],
                    check=True,
                    timeout=60,
                )
                pdf_files = [f for f in os.listdir(tmp_dir) if f.endswith(".pdf")]
                if pdf_files:
                    with open(os.path.join(tmp_dir, pdf_files[0]), "rb") as f:
                        pdf_bytes = f.read()
                    return send_pdf_or_bundle(
                        request,
                        pdf_bytes,
                        f"{base_name}.pdf",
                        bundle_form=bundle,
                        meta={"engine": "libreoffice-writer-native-1to1"},
                        extra_headers={"X-Conversion-Engine": "libreoffice-writer-native-1to1"},
                    )
            except Exception:
                pass
            finally:
                shutil.rmtree(tmp_dir, ignore_errors=True)

        # 2. High-precision python-docx -> ReportLab multi-page vector PDF
        if lower_name.endswith(".docx"):
            doc = DocxDocument(io.BytesIO(raw))
            pdf_buf = io.BytesIO()
            styles = getSampleStyleSheet()
            story: List[Any] = []

            para_map = {id(p._p): p for p in doc.paragraphs}
            tbl_map = {id(t._tbl): t for t in doc.tables}
            for child in doc.element.body.iterchildren():
                cid = id(child)
                if cid in para_map:
                    para = para_map[cid]
                    txt = para.text.strip()
                    if not txt:
                        story.append(Spacer(1, 6))
                        continue
                    safe_txt = xml_escape(txt)
                    style_name = (para.style.name or "").lower()
                    if "heading 1" in style_name or "title" in style_name:
                        story.append(Paragraph(safe_txt, styles["Heading1"]))
                    elif "heading 2" in style_name:
                        story.append(Paragraph(safe_txt, styles["Heading2"]))
                    elif "heading 3" in style_name:
                        story.append(Paragraph(safe_txt, styles["Heading3"]))
                    elif "list" in style_name:
                        story.append(Paragraph(f"&bull; {safe_txt}", styles["BodyText"]))
                    else:
                        story.append(Paragraph(safe_txt, styles["BodyText"]))
                    story.append(Spacer(1, 5))
                elif cid in tbl_map:
                    table = tbl_map[cid]
                    data = [
                        [Paragraph(xml_escape(cell.text.strip()), styles["BodyText"]) for cell in row.cells]
                        for row in table.rows
                    ]
                    if data:
                        t = Table(data, hAlign="LEFT")
                        t.setStyle(
                            TableStyle(
                                [
                                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#F4F4F5")),
                                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#D4D4D8")),
                                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                                    ("PADDING", (0, 0), (-1, -1), 6),
                                ]
                            )
                        )
                        story.append(t)
                        story.append(Spacer(1, 10))

            if not story:
                story.append(Paragraph(xml_escape(base_name), styles["Heading1"]))
            SimpleDocTemplate(pdf_buf, pagesize=A4).build(story)
            out_bytes = pdf_buf.getvalue()
        else:
            raw_text = raw.decode("utf-8", errors="replace")
            html_in = raw_text if ("<p>" in raw_text or "<h1>" in raw_text) else "<p>" + "</p><p>".join(raw_text.splitlines()) + "</p>"
            out_bytes = html_to_reportlab_pdf(html_in, base_name)

        return send_pdf_or_bundle(
            request,
            out_bytes,
            f"{base_name}.pdf",
            bundle_form=bundle,
            meta={"engine": "reportlab-vector-docx"},
            extra_headers={"X-Conversion-Engine": "reportlab-vector-docx"},
        )

    doc_title = (title or "Converted Document").strip() or "Converted Document"
    out_bytes = html_to_reportlab_pdf(html or "", doc_title)
    safe_title = re.sub(r"[^a-zA-Z0-9._-]", "_", doc_title) or "document"
    return send_pdf_or_bundle(
        request,
        out_bytes,
        f"{safe_title}.pdf",
        bundle_form=bundle,
        meta={"engine": "vector-html-ast"},
        extra_headers={"X-Conversion-Engine": "vector-html-ast"},
    )


BULLET_CHARS = set("•●▪◦‣⁃∙·-*+›»➢➣➤\uf0b7\uf0a7\uf0d8\u2022\u2023\u25cf\u25cb\u25aa\u25ab")


def _is_bullet_only(txt: str) -> bool:
    s = "".join(ch for ch in (txt or "") if not ch.isspace())
    return bool(s) and all(ch in BULLET_CHARS for ch in s)


def _clean_pdf_font_name(raw: str) -> str:
    if not raw:
        return ""
    s = re.sub(r"^[A-Z]{6}\+", "", str(raw).strip())
    low = s.lower()
    if any(k in low for k in ("simsun", "song", "ming", "cidfont", "symbol", "wingdings", "zapf")):
        return ""
    if any(k in low for k in ("times", "georgia", "garamond", "cambria", "serif", "palatino")):
        return "Times New Roman"
    if any(k in low for k in ("arial", "helvetica", "liberation sans")):
        return "Arial"
    if "inter" in low:
        return "Inter"
    return "Calibri"


def _set_element_rfonts(rPr, font_name: str):
    if rPr is None:
        return
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.insert(0, rFonts)
    for attr in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
        rFonts.set(qn(attr), font_name)
    for theme_attr in ("w:asciiTheme", "w:hAnsiTheme", "w:cstheme", "w:eastAsiaTheme"):
        if qn(theme_attr) in rFonts.attrib:
            del rFonts.attrib[qn(theme_attr)]


def _apply_font_to_paragraph(p, font_name: str):
    pPr = p._p.find(qn("w:pPr"))
    if pPr is not None:
        p_rPr = pPr.find(qn("w:rPr"))
        if p_rPr is not None:
            _set_element_rfonts(p_rPr, font_name)
    for r in p.runs:
        txt = r.text or ""
        if txt.strip() and _is_bullet_only(txt):
            r.text = re.sub(r"[\uf0b7\uf0a7\uf0d8]", "•", txt)
        r.font.name = font_name
        rPr = r._r.get_or_add_rPr()
        _set_element_rfonts(rPr, font_name)


@router.post("/pdf-to-word")
async def pdf_to_word(
    file: UploadFile = File(...),
    ranges: str = Form("all"),
    fontFamily: str = Form("Calibri"),
):
    raw = await file.read()
    try:
        src_doc = fitz.open(stream=raw, filetype="pdf")
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid PDF: {exc}")

    total_pages = len(src_doc)
    selected_one_based = parse_page_ranges(ranges, total_pages)
    zero_based_pages = [p - 1 for p in selected_one_based]
    req_font = (fontFamily or "Calibri").strip() or "Calibri"
    base_name = safe_filename(file.filename, "document.pdf").rsplit(".", 1)[0]
    out_file_name = f"{base_name}-editable.docx"

    tables_out: List[Dict[str, Any]] = []
    paras_out: List[Dict[str, Any]] = []
    resolved_font = "Calibri" if req_font.lower() == "auto" else req_font
    engine_used = "Artifex pdf2docx (1:1 Vector Table & Layout Engine)"
    docx_bytes: Optional[bytes] = None

    tmp_dir = tempfile.mkdtemp(prefix="swift_pdf2docx_")
    try:
        in_pdf_path = os.path.join(tmp_dir, "input.pdf")
        out_docx_path = os.path.join(tmp_dir, "output.docx")
        with open(in_pdf_path, "wb") as f:
            f.write(raw)

        if HAS_PDF2DOCX:
            try:
                cv = Pdf2DocxConverter(in_pdf_path)
                cv.convert(out_docx_path, pages=zero_based_pages if zero_based_pages else None)
                cv.close()

                d = DocxDocument(out_docx_path)
                if req_font.lower() == "auto":
                    counts: Counter = Counter()
                    for p in d.paragraphs:
                        for r in p.runs:
                            cleaned = _clean_pdf_font_name(r.font.name or "")
                            if cleaned and r.text.strip():
                                counts[cleaned] += len(r.text.strip())
                    resolved_font = counts.most_common(1)[0][0] if counts else "Calibri"

                for style in d.styles:
                    try:
                        if hasattr(style, "font") and style.font is not None:
                            style.font.name = resolved_font
                        if hasattr(style, "_element") and style._element is not None:
                            s_rPr = style._element.find(qn("w:rPr"))
                            if s_rPr is not None:
                                _set_element_rfonts(s_rPr, resolved_font)
                    except Exception:
                        pass

                for p in d.paragraphs:
                    _apply_font_to_paragraph(p, resolved_font)
                for tbl in d.tables:
                    for row in tbl.rows:
                        for cell in row.cells:
                            for cp in cell.paragraphs:
                                _apply_font_to_paragraph(cp, resolved_font)

                para_map = {id(p._p): p for p in d.paragraphs}
                table_map = {id(t._tbl): (idx, t) for idx, t in enumerate(d.tables)}

                for child in d.element.body.iterchildren():
                    cid = id(child)
                    if cid in para_map:
                        p = para_map[cid]
                        raw_txt = p.text.strip()
                        if not raw_txt or _is_bullet_only(raw_txt):
                            continue
                        st = p.style.name if p.style and p.style.name else "Normal"
                        is_h = "heading" in st.lower() or "title" in st.lower() or (len(raw_txt) <= 55 and raw_txt.isupper())
                        for ln in [x.strip() for x in raw_txt.splitlines() if x.strip()]:
                            if _is_bullet_only(ln):
                                continue
                            has_b = ln[0] in BULLET_CHARS
                            clean_ln = re.sub(r"^[•●▪◦‣⁃∙·\-\*\uf0b7\uf0a7]+\s*", "", ln).strip()
                            if not clean_ln:
                                continue
                            paras_out.append(
                                {
                                    "index": len(paras_out),
                                    "style": "Bullet Point" if has_b else ("Heading" if is_h else st),
                                    "text": f"• {clean_ln}" if has_b else clean_ln,
                                    "originalText": clean_ln,
                                    "isHeading": is_h and not has_b,
                                    "isBullet": has_b,
                                }
                            )
                    elif cid in table_map:
                        t_idx, tbl = table_map[cid]
                        rows_text: List[List[str]] = []
                        max_cols = 0
                        for row in tbl.rows:
                            seen_tc = set()
                            u_cells = []
                            for c in row.cells:
                                if id(c._tc) not in seen_tc:
                                    seen_tc.add(id(c._tc))
                                    u_cells.append(c.text.strip())
                            max_cols = max(max_cols, len(u_cells))
                            rows_text.append(u_cells)
                        if rows_text and max_cols >= 2 and len(rows_text) >= 2:
                            norm = [r + [""] * (max_cols - len(r)) for r in rows_text]
                            tables_out.append(
                                {
                                    "id": f"table-{len(tables_out) + 1}",
                                    "index": t_idx,
                                    "rowCount": len(norm),
                                    "colCount": max_cols,
                                    "rows": norm,
                                }
                            )
                        else:
                            for r in rows_text:
                                for cell_str in r:
                                    if cell_str and not _is_bullet_only(cell_str):
                                        paras_out.append(
                                            {
                                                "index": len(paras_out),
                                                "style": "Normal",
                                                "text": cell_str,
                                                "originalText": cell_str,
                                                "isHeading": False,
                                                "isBullet": False,
                                            }
                                        )

                d.save(out_docx_path)
                with open(out_docx_path, "rb") as f:
                    docx_bytes = f.read()
            except Exception:
                docx_bytes = None
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)

    # Fallback via PyMuPDF text extraction + python-docx
    if not docx_bytes or len(docx_bytes) < 100:
        engine_used = "PyMuPDF + OpenXML Table & Layout Reconstructor"
        d = DocxDocument()
        for p_idx in zero_based_pages:
            txt = src_doc[p_idx].get_text("text").strip()
            for line in txt.splitlines():
                clean = line.strip()
                if not clean:
                    continue
                is_h = len(clean) <= 55 and clean.isupper()
                paras_out.append(
                    {
                        "index": len(paras_out),
                        "style": "Heading 1" if is_h else "Normal",
                        "text": clean,
                        "originalText": clean,
                        "isHeading": is_h,
                        "isBullet": False,
                    }
                )
                d.add_paragraph(clean)
        buf = io.BytesIO()
        d.save(buf)
        docx_bytes = buf.getvalue()

    preview_pages = render_pdf_preview_pages(raw, dpi=130, quality=86, max_pages=min(total_pages, 12))
    return {
        "fileName": out_file_name,
        "originalFileName": file.filename or "document.pdf",
        "originalSize": len(raw),
        "sizeBytes": len(docx_bytes),
        "pageCount": total_pages,
        "convertedPagesCount": len(selected_one_based),
        "engine": engine_used,
        "fontFamily": resolved_font,
        "docxBase64": base64.b64encode(docx_bytes).decode("ascii"),
        "tables": tables_out,
        "paragraphs": paras_out,
        "previewPages": preview_pages,
    }


@router.post("/rebuild-docx")
async def rebuild_docx(payload: Dict[str, Any] = Body(...)):
    original_b64 = payload.get("originalDocxBase64") or ""
    edited_tables = payload.get("tables") or []
    edited_paras = payload.get("paragraphs") or []
    file_name = str(payload.get("fileName") or "edited-document.docx")
    req_font = str(payload.get("fontFamily") or "Calibri")
    target_font = req_font if req_font.lower() != "auto" else "Calibri"
    clean_name = file_name if file_name.endswith(".docx") else f"{file_name.rsplit('.', 1)[0]}.docx"

    if original_b64:
        try:
            d = DocxDocument(io.BytesIO(base64.b64decode(original_b64)))
            replacements: Dict[str, str] = {}
            for item in edited_paras:
                orig = str(item.get("originalText") or "").strip()
                cur = str(item.get("text") or "").strip()
                clean_cur = re.sub(r"^[•●▪◦‣⁃∙·\-\*]\s*", "", cur).strip()
                if orig and clean_cur and orig != clean_cur:
                    replacements[orig] = clean_cur

            if replacements:
                for p in d.paragraphs:
                    for orig, new_val in replacements.items():
                        if orig in p.text:
                            p.text = p.text.replace(orig, new_val)
                for tbl in d.tables:
                    for row in tbl.rows:
                        for cell in row.cells:
                            for cp in cell.paragraphs:
                                for orig, new_val in replacements.items():
                                    if orig in cp.text:
                                        cp.text = cp.text.replace(orig, new_val)

            for t_item in edited_tables:
                t_idx = int(t_item.get("index", -1))
                new_rows = t_item.get("rows") or []
                if 0 <= t_idx < len(d.tables) and new_rows:
                    tbl = d.tables[t_idx]
                    while len(tbl.rows) < len(new_rows):
                        tbl.add_row()
                    for r_i, row_vals in enumerate(new_rows):
                        if r_i < len(tbl.rows):
                            seen_tc = set()
                            u_cells = []
                            for c in tbl.rows[r_i].cells:
                                if id(c._tc) not in seen_tc:
                                    seen_tc.add(id(c._tc))
                                    u_cells.append(c)
                            for c_i, val in enumerate(row_vals):
                                if c_i < len(u_cells) and u_cells[c_i].text.strip() != str(val).strip():
                                    u_cells[c_i].text = str(val)

            for p in d.paragraphs:
                _apply_font_to_paragraph(p, target_font)
            for tbl in d.tables:
                for row in tbl.rows:
                    for cell in row.cells:
                        for cp in cell.paragraphs:
                            _apply_font_to_paragraph(cp, target_font)

            out_buf = io.BytesIO()
            d.save(out_buf)
            out_bytes = out_buf.getvalue()
            return {
                "fileName": clean_name,
                "sizeBytes": len(out_bytes),
                "docxBase64": base64.b64encode(out_bytes).decode("ascii"),
            }
        except Exception:
            pass

    d = DocxDocument()
    for p_item in edited_paras:
        txt = str(p_item.get("text") or "").strip()
        if not txt:
            continue
        p = d.add_heading(txt, level=1 if "1" in str(p_item.get("style", "")).lower() else 2) if p_item.get("isHeading") else d.add_paragraph(txt)
        _apply_font_to_paragraph(p, target_font)

    for t_item in edited_tables:
        rows = t_item.get("rows") or []
        if not rows:
            continue
        cols = max(1, max(len(r) for r in rows))
        tbl = d.add_table(rows=len(rows), cols=cols)
        for r_i, row_vals in enumerate(rows):
            for c_i in range(cols):
                if c_i < len(row_vals):
                    tbl.cell(r_i, c_i).text = str(row_vals[c_i])

    out_buf = io.BytesIO()
    d.save(out_buf)
    out_bytes = out_buf.getvalue()
    return {
        "fileName": clean_name,
        "sizeBytes": len(out_bytes),
        "docxBase64": base64.b64encode(out_bytes).decode("ascii"),
    }
