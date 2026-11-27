"""
TheSwiftTools — High-Accuracy FastAPI PDF & Document Backend
============================================================
Endpoints (100% compatible with the Next.js frontend):
  - POST /api/pdf/inspect       -> Returns page count, dimensions, and base64 page thumbnails
  - POST /api/pdf/compress      -> True Ghostscript / PyMuPDF stream & image downsampling compression
  - POST /api/pdf/pdf-to-jpg    -> High-DPI (150/200/300) page rendering + 1-click ZIP archive
  - POST /api/pdf/merge         -> Multi-PDF merge with per-file page range filtering
  - POST /api/pdf/split         -> Page range extraction (single merged PDF or ZIP of separate PDFs)
  - POST /api/pdf/rotate        -> Global or per-page independent rotation (90°, 180°, 270°)
  - POST /api/pdf/images-to-pdf -> JPG/PNG/WebP/HEIC to A4/Letter/Fit PDF with custom margins
  - POST /api/pdf/word-to-pdf   -> DOCX to formatted multi-page PDF (headings, tables, lists, images)

Run locally:
  pip install -r requirements.txt
  uvicorn main:app --host 0.0.0.0 --port 8000 --reload
"""

import base64
import io
import json
import os
import shutil
import subprocess
import tempfile
import zipfile
from typing import Dict, List, Optional

import fitz  # PyMuPDF
from docx import Document as DocxDocument
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from PIL import Image
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

try:
    from pillow_heif import register_heif_opener
    register_heif_opener()
except ImportError:
    pass

app = FastAPI(
    title="TheSwiftTools FastAPI Backend",
    version="1.0.0",
    description="100% Accurate Server-Side PDF, Document, Image & Audio Processing API",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=[
        "X-Original-Size",
        "X-Compressed-Size",
        "X-Page-Count",
        "X-Compression-Method",
        "X-Conversion-Engine",
        "X-Extracted-Count",
        "X-Output-Size",
    ],
)


@app.get("/api/pdf/ping")
async def pdf_ping():
    return {"ok": True}


def parse_page_ranges(range_str: str, max_pages: int) -> List[int]:
    """Parses '1-3, 5, 8-10' or 'all' into sorted 1-based page numbers."""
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


@app.post("/api/pdf/inspect")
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


@app.post("/api/pdf/compress")
async def compress_pdf(
    file: UploadFile = File(...),
    level: str = Form("recommended"),
):
    raw = await file.read()
    try:
        doc = fitz.open(stream=raw, filetype="pdf")
        page_count = len(doc)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid PDF: {exc}")

    candidates = [(raw, "original")]

    # 1. PyMuPDF garbage collection + deflate + font subsetting
    try:
        doc.subset_fonts()
        pymupdf_bytes = doc.tobytes(garbage=4, deflate=True, clean=True)
        candidates.append((pymupdf_bytes, f"pymupdf-{level}"))
    except Exception:
        pass

    # 2. Ghostscript image downsampling + stream compression (if gs binary is installed)
    if shutil.which("gs"):
        tmp_dir = tempfile.mkdtemp(prefix="swift_cmp_")
        try:
            in_path = os.path.join(tmp_dir, "in.pdf")
            out_path = os.path.join(tmp_dir, "out.pdf")
            with open(in_path, "wb") as f:
                f.write(raw)
            pdf_setting = (
                "/screen"
                if level == "extreme"
                else "/printer"
                if level == "high_quality"
                else "/ebook"
            )
            dpi = 72 if level == "extreme" else 220 if level == "high_quality" else 130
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
                    f"-dColorImageResolution={dpi}",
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
                    candidates.append((gs_bytes, f"ghostscript-{level}"))
        except Exception:
            pass
        finally:
            shutil.rmtree(tmp_dir, ignore_errors=True)

    candidates.sort(key=lambda item: len(item[0]))
    best_bytes, best_method = candidates[0]

    return Response(
        content=best_bytes,
        media_type="application/pdf",
        headers={
            "X-Original-Size": str(len(raw)),
            "X-Compressed-Size": str(len(best_bytes)),
            "X-Page-Count": str(page_count),
            "X-Compression-Method": best_method,
            "Content-Disposition": f'attachment; filename="compressed-{file.filename or "document.pdf"}"',
        },
    )


@app.post("/api/pdf/pdf-to-jpg")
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

    dpi = max(72, min(300, dpi))
    quality = max(50, min(100, quality))
    target_pages = parse_page_ranges(ranges, len(doc))
    base_name = (file.filename or "document.pdf").rsplit(".", 1)[0]

    zip_buf = io.BytesIO()
    pages_payload = []

    with zipfile.ZipFile(zip_buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for p_num in target_pages:
            page = doc[p_num - 1]
            pix = page.get_pixmap(dpi=dpi, alpha=False)
            jpg_bytes = pix.tobytes("jpeg", jpg_quality=quality)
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
            "dpi": dpi,
            "quality": quality,
            "pages": pages_payload,
            "zipFileName": f"{base_name}-jpg-pages.zip",
            "zipDataUrl": f"data:application/zip;base64,{base64.b64encode(zip_bytes).decode('ascii')}",
        }
    )


@app.post("/api/pdf/merge")
async def merge_pdfs(
    files: List[UploadFile] = File(...),
    ranges: Optional[str] = Form(None),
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
    return Response(
        content=out_bytes,
        media_type="application/pdf",
        headers={
            "X-Page-Count": str(len(merged)),
            "X-Output-Size": str(len(out_bytes)),
            "Content-Disposition": 'attachment; filename="merged-document.pdf"',
        },
    )


@app.post("/api/pdf/split")
async def split_pdf(
    file: UploadFile = File(...),
    ranges: str = Form("1"),
    outputMode: str = Form("single"),
):
    raw = await file.read()
    src = fitz.open(stream=raw, filetype="pdf")
    pages_to_extract = parse_page_ranges(ranges, len(src))
    if not pages_to_extract:
        raise HTTPException(status_code=400, detail="No valid pages selected.")

    base_name = (file.filename or "document.pdf").rsplit(".", 1)[0]

    if outputMode == "zip":
        zip_buf = io.BytesIO()
        with zipfile.ZipFile(zip_buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
            for p_num in pages_to_extract:
                single = fitz.open()
                single.insert_pdf(src, from_page=p_num - 1, to_page=p_num - 1)
                zf.writestr(
                    f"{base_name}-page-{p_num:02d}.pdf",
                    single.tobytes(garbage=2, deflate=True),
                )
        return Response(
            content=zip_buf.getvalue(),
            media_type="application/zip",
            headers={
                "X-Extracted-Count": str(len(pages_to_extract)),
                "Content-Disposition": f'attachment; filename="{base_name}-split-pages.zip"',
            },
        )

    out_doc = fitz.open()
    for p_num in pages_to_extract:
        out_doc.insert_pdf(src, from_page=p_num - 1, to_page=p_num - 1)
    out_bytes = out_doc.tobytes(garbage=3, deflate=True)
    return Response(
        content=out_bytes,
        media_type="application/pdf",
        headers={
            "X-Extracted-Count": str(len(pages_to_extract)),
            "X-Output-Size": str(len(out_bytes)),
            "Content-Disposition": f'attachment; filename="split-{base_name}.pdf"',
        },
    )


@app.post("/api/pdf/rotate")
async def rotate_pdf(
    file: UploadFile = File(...),
    angle: int = Form(90),
    ranges: str = Form("all"),
    pageRotations: Optional[str] = Form(None),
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
            idx = int(p_str) - 1
            if 0 <= idx < len(doc):
                page = doc[idx]
                page.set_rotation((page.rotation + int(delta)) % 360)
    else:
        for p_num in parse_page_ranges(ranges, len(doc)):
            page = doc[p_num - 1]
            page.set_rotation((page.rotation + angle) % 360)

    out_bytes = doc.tobytes(garbage=2, deflate=True)
    return Response(
        content=out_bytes,
        media_type="application/pdf",
        headers={
            "X-Page-Count": str(len(doc)),
            "Content-Disposition": f'attachment; filename="rotated-{file.filename or "document.pdf"}"',
        },
    )


@app.post("/api/pdf/images-to-pdf")
async def images_to_pdf(
    files: List[UploadFile] = File(...),
    pageSize: str = Form("a4"),
    orientation: str = Form("portrait"),
    margin: int = Form(24),
):
    out_doc = fitz.open()
    for upload in files:
        raw = await upload.read()
        img = Image.open(io.BytesIO(raw)).convert("RGB")
        jpg_buf = io.BytesIO()
        img.save(jpg_buf, format="JPEG", quality=92)
        jpg_bytes = jpg_buf.getvalue()

        if pageSize == "fit":
            p_w, p_h = img.width + margin * 2, img.height + margin * 2
            page = out_doc.new_page(width=p_w, height=p_h)
            page.insert_image(fitz.Rect(margin, margin, p_w - margin, p_h - margin), stream=jpg_bytes)
        else:
            base_w, base_h = (612, 792) if pageSize == "letter" else (595.28, 841.89)
            use_landscape = orientation == "landscape" or (
                orientation == "auto" and img.width > img.height
            )
            p_w, p_h = (base_h, base_w) if use_landscape else (base_w, base_h)
            page = out_doc.new_page(width=p_w, height=p_h)
            avail_w, avail_h = max(50, p_w - margin * 2), max(50, p_h - margin * 2)
            scale = min(avail_w / img.width, avail_h / img.height)
            draw_w, draw_h = img.width * scale, img.height * scale
            x0, y0 = (p_w - draw_w) / 2, (p_h - draw_h) / 2
            page.insert_image(fitz.Rect(x0, y0, x0 + draw_w, y0 + draw_h), stream=jpg_bytes)

    out_bytes = out_doc.tobytes(deflate=True)
    return Response(
        content=out_bytes,
        media_type="application/pdf",
        headers={
            "X-Page-Count": str(len(out_doc)),
            "Content-Disposition": 'attachment; filename="images-combined.pdf"',
        },
    )


@app.post("/api/pdf/word-to-pdf")
async def word_to_pdf(file: UploadFile = File(...)):
    raw = await file.read()
    base_name = (file.filename or "document.docx").rsplit(".", 1)[0]

    # 1:1 Native Word Layout Engine via LibreOffice Writer headless
    soffice = shutil.which("libreoffice") or shutil.which("soffice")
    if soffice:
        tmp_dir = tempfile.mkdtemp(prefix="swift_docx_")
        try:
            in_path = os.path.join(tmp_dir, file.filename or "input.docx")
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
                return Response(
                    content=pdf_bytes,
                    media_type="application/pdf",
                    headers={
                        "X-Conversion-Engine": "libreoffice-writer-native-1to1",
                        "Content-Disposition": f'attachment; filename="{base_name}.pdf"',
                    },
                )
        finally:
            shutil.rmtree(tmp_dir, ignore_errors=True)

    # Structured python-docx -> ReportLab multi-page vector PDF builder
    doc = DocxDocument(io.BytesIO(raw))
    pdf_buf = io.BytesIO()
    styles = getSampleStyleSheet()
    story = []

    for para in doc.paragraphs:
        txt = para.text.strip()
        if not txt:
            story.append(Spacer(1, 6))
            continue
        style_name = (para.style.name or "").lower()
        if "heading 1" in style_name or "title" in style_name:
            story.append(Paragraph(txt, styles["Heading1"]))
        elif "heading 2" in style_name:
            story.append(Paragraph(txt, styles["Heading2"]))
        elif "heading 3" in style_name:
            story.append(Paragraph(txt, styles["Heading3"]))
        elif "list" in style_name:
            story.append(Paragraph(f"• {txt}", styles["BodyText"]))
        else:
            story.append(Paragraph(txt, styles["BodyText"]))
        story.append(Spacer(1, 6))

    for table in doc.tables:
        data = [[cell.text.strip() for cell in row.cells] for row in table.rows]
        if data:
            t = Table(data, hAlign="LEFT")
            t.setStyle(
                TableStyle(
                    [
                        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#F4F4F5")),
                        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#D4D4D8")),
                        ("PADDING", (0, 0), (-1, -1), 6),
                    ]
                )
            )
            story.append(t)
            story.append(Spacer(1, 12))

    SimpleDocTemplate(pdf_buf, pagesize=A4).build(story)
    return Response(
        content=pdf_buf.getvalue(),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{base_name}.pdf"'},
    )
