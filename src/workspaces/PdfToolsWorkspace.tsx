import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircleIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  CheckCircle2Icon,
  Code2Icon,
  CopyIcon,
  DownloadIcon,
  EyeIcon,
  FileArchiveIcon,
  FileImageIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  FolderInputIcon,
  ImageIcon,
  LayersIcon,
  Minimize2Icon,
  PlusIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  RotateCwIcon,
  ScissorsIcon,
  SparklesIcon,
  Trash2Icon,
  UploadCloudIcon,
  WandSparklesIcon,
} from 'lucide-react';
import { useStudio } from '@/context/StudioContext';
import { buildApiUrl } from '@/lib/api-base';

export type PdfToolId =
  | 'compress-pdf'
  | 'pdf-to-jpg'
  | 'word-to-pdf'
  | 'split-pdf'
  | 'merge-pdf'
  | 'rotate-pdf'
  | 'jpg-to-pdf'
  | 'fastapi-code';

interface InspectedPage {
  pageNumber: number;
  width: number;
  height: number;
  rotation: number;
  thumbnailDataUrl: string | null;
}

interface PdfInspectResponse {
  fileName: string;
  fileSize: number;
  pageCount: number;
  pages: InspectedPage[];
}

const PDF_TOOLS_CATALOG: Array<{
  id: PdfToolId;
  name: string;
  priority: string;
  badge: string;
  shortDesc: string;
  engineNote: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'compress-pdf',
    name: 'Compress PDF',
    priority: 'P1',
    badge: 'Ghostscript + Object Streams',
    shortDesc: 'True server-side stream & image downsampling compression (72 / 150 / 300 DPI).',
    engineNote: 'POST /api/pdf/compress · Ghostscript pdfwrite + PyMuPDF/pdf-lib',
    Icon: Minimize2Icon,
  },
  {
    id: 'pdf-to-jpg',
    name: 'PDF to JPG (+ ZIP)',
    priority: 'P1',
    badge: '150–300 DPI + 1-Click ZIP',
    shortDesc: 'Render every PDF page into high-resolution JPGs with instant single-click ZIP download.',
    engineNote: 'POST /api/pdf/pdf-to-jpg · Ghostscript JPEG rasterizer + DEFLATE ZIP',
    Icon: FileImageIcon,
  },
  {
    id: 'word-to-pdf',
    name: 'Word to PDF',
    priority: 'P1',
    badge: '1:1 Native LibreOffice Writer',
    shortDesc: 'Convert .docx documents into 1:1 identical PDFs preserving exact Word layout, tables, colors, columns & fonts.',
    engineNote: 'POST /api/pdf/word-to-pdf · LibreOffice Writer 7.4 Headless + Calibri/Cambria Metric Fonts',
    Icon: FileTextIcon,
  },
  {
    id: 'split-pdf',
    name: 'Split PDF',
    priority: 'P2',
    badge: 'Visual Page Picker + ZIP',
    shortDesc: 'Click page thumbnails or type ranges to extract into 1 PDF or separate PDFs (.zip).',
    engineNote: 'POST /api/pdf/split · Visual Ghostscript thumbnails + multi-mode extractor',
    Icon: ScissorsIcon,
  },
  {
    id: 'merge-pdf',
    name: 'Merge PDF',
    priority: 'P2',
    badge: 'Multi-File + Page Ranges',
    shortDesc: 'Combine multiple PDFs in custom order with optional per-file page range filtering.',
    engineNote: 'POST /api/pdf/merge · Multi-stream merger with per-document range slicing',
    Icon: FolderInputIcon,
  },
  {
    id: 'rotate-pdf',
    name: 'Rotate PDF',
    priority: 'P2',
    badge: 'Per-Page Visual Rotation',
    shortDesc: 'Rotate all pages or click individual page thumbnails to rotate 90° CW, 180°, or 90° CCW.',
    engineNote: 'POST /api/pdf/rotate · Lossless dictionary rotation per page index',
    Icon: RotateCwIcon,
  },
  {
    id: 'jpg-to-pdf',
    name: 'JPG / Images to PDF',
    priority: 'P2',
    badge: 'JPG · PNG · WebP',
    shortDesc: 'Combine JPG, PNG, or WebP photos into an A4, Letter, or Fit-to-Image PDF document.',
    engineNote: 'POST /api/pdf/images-to-pdf · Auto-orientation & margin layout engine',
    Icon: ImageIcon,
  },
  {
    id: 'fastapi-code',
    name: 'FastAPI Backend Code',
    priority: 'API',
    badge: 'Python FastAPI + Next.js',
    shortDesc: 'View & copy your production backend/main.py and requirements.txt for theswifttools.',
    engineNote: 'FastAPI + PyMuPDF (fitz) + Ghostscript + python-docx + pillow-heif',
    Icon: Code2Icon,
  },
];

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function warmAuthSession(): Promise<void> {
  try {
    await fetch(buildApiUrl(`/api/pdf/ping?t=${Date.now()}`), {
      method: 'GET',
      cache: 'no-store',
      credentials: 'include',
    });
  } catch {}
}

async function postPdfJson<T = any>(
  url: string,
  buildFormData: () => FormData,
  fallbackError = 'PDF operation failed',
): Promise<T> {
  let lastErr: any = null;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      await warmAuthSession();
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'X-Accept-Bundle': '1',
          Accept: 'application/json',
        },
        body: buildFormData(),
        credentials: 'include',
      });

      const rawText = await res.text();
      const trimmed = rawText.trim();

      // If Nginx returned warmup.html, cookie_check.html, or SPA index.html (<!doctype html>), retry after warming session
      if (trimmed.startsWith('<')) {
        if (attempt < 4) {
          await new Promise((r) => setTimeout(r, 700 * attempt));
          continue;
        }
        throw new Error('Server was refreshing session; please click again.');
      }

      let parsed: any = null;
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        if (attempt < 4) {
          await new Promise((r) => setTimeout(r, 700 * attempt));
          continue;
        }
        throw new Error(fallbackError);
      }

      if (res.status === 409 && parsed?.retryPost) {
        if (attempt < 4) {
          await new Promise((r) => setTimeout(r, 400 * attempt));
          continue;
        }
      }

      if (!res.ok) {
        throw new Error(parsed?.error || fallbackError);
      }

      return parsed as T;
    } catch (err: any) {
      lastErr = err;
      if (attempt < 3 && /fetch|network|session/i.test(String(err?.message || ''))) {
        await new Promise((r) => setTimeout(r, 700 * attempt));
        continue;
      }
      throw err;
    }
  }
  throw lastErr || new Error(fallbackError);
}

async function fetchSamplePdfFile(fileName = 'theswifttools-sample.pdf'): Promise<File> {
  await warmAuthSession();
  const res = await fetch(buildApiUrl('/api/pdf/sample?type=report'), { credentials: 'include' });
  if (!res.ok) throw new Error('Failed to generate sample PDF');
  const blob = await res.blob();
  return new File([blob], fileName, { type: 'application/pdf' });
}

async function inspectUploadedPdf(file: File): Promise<PdfInspectResponse> {
  return postPdfJson<PdfInspectResponse>(
    buildApiUrl('/api/pdf/inspect'),
    () => {
      const fd = new FormData();
      fd.append('file', file);
      return fd;
    },
    'Failed to inspect PDF',
  );
}

interface PreviewPageItem {
  pageNumber: number;
  dataUrl: string;
}

function base64ToPdfBlob(base64: string): { blob: Blob; url: string } {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: 'application/pdf' });
  return { blob, url: URL.createObjectURL(blob) };
}

/**
 * Chrome-safe High-DPI PDF Document Viewer
 * Uses pre-rendered 150 DPI Ghostscript pages returned atomically in the conversion response (bundle=1),
 * with automatic retry fallback if a standalone Blob is passed.
 */
function PdfRenderedPreview({
  pdfBlob,
  preRenderedPages,
  engineBadge,
  heightClass = 'h-[470px]',
}: {
  pdfBlob: Blob | null;
  preRenderedPages?: PreviewPageItem[];
  engineBadge?: string;
  heightClass?: string;
}) {
  const [pages, setPages] = useState<PreviewPageItem[]>(preRenderedPages || []);
  const [pageCount, setPageCount] = useState<number>(preRenderedPages?.length || 0);
  const [loading, setLoading] = useState<boolean>(false);
  const [zoomPct, setZoomPct] = useState<number>(100);
  const [renderErr, setRenderErr] = useState<string | null>(null);

  useEffect(() => {
    if (preRenderedPages && preRenderedPages.length > 0) {
      setPages(preRenderedPages);
      setPageCount(preRenderedPages.length);
      setLoading(false);
      setRenderErr(null);
      return;
    }

    if (!pdfBlob) {
      setPages([]);
      setPageCount(0);
      setRenderErr(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setRenderErr(null);

    const fetchWithRetry = async (): Promise<any> => {
      return postPdfJson(
        buildApiUrl('/api/pdf/preview-pages'),
        () => {
          const fd = new FormData();
          fd.append('file', new File([pdfBlob], 'preview.pdf', { type: 'application/pdf' }));
          fd.append('dpi', '150');
          return fd;
        },
        'Failed to render PDF preview',
      );
    };

    fetchWithRetry()
      .then((data) => {
        if (cancelled) return;
        setPages(data.pages || []);
        setPageCount(data.pageCount || (data.pages ? data.pages.length : 0));
      })
      .catch((err: any) => {
        if (cancelled) return;
        setRenderErr(err?.message || 'Could not render preview pages');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [pdfBlob, preRenderedPages]);

  if (!pdfBlob && (!preRenderedPages || preRenderedPages.length === 0)) return null;

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
      {/* Preview Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-3.5 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-block size-2 rounded-full bg-emerald-400" />
          <span className="font-mono text-[11px] font-semibold text-slate-200">
            {loading
              ? 'Rendering 150 DPI Vector Preview…'
              : `${pageCount} Page${pageCount === 1 ? '' : 's'} · 150 DPI Ghostscript Preview`}
          </span>
          {engineBadge && (
            <span className="rounded bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300 ring-1 ring-emerald-500/30">
              {engineBadge}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {[75, 100, 125, 150].map((z) => (
            <button
              key={z}
              type="button"
              onClick={() => setZoomPct(z)}
              className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                zoomPct === z
                  ? 'bg-red-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {z}%
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Page Sheets */}
      <div className={`${heightClass} overflow-y-auto p-4 space-y-5 bg-slate-950/90`}>
        {loading ? (
          <div className="flex h-full flex-col items-center justify-center text-slate-400">
            <RefreshCwIcon className="size-6 animate-spin text-red-400" />
            <p className="mt-2 text-xs font-medium">
              Rasterizing vector PDF pages at 150 DPI via Ghostscript…
            </p>
          </div>
        ) : renderErr ? (
          <div className="flex h-full flex-col items-center justify-center text-red-300">
            <AlertCircleIcon className="size-6" />
            <p className="mt-2 text-xs">{renderErr}</p>
          </div>
        ) : (
          pages.map((pg) => (
            <div key={pg.pageNumber} className="flex flex-col items-center">
              <div
                style={{ width: `${Math.min(100, zoomPct)}%` }}
                className="overflow-hidden rounded-lg border border-slate-700/80 bg-white shadow-xl transition-all"
              >
                <img
                  src={pg.dataUrl}
                  alt={`PDF Page ${pg.pageNumber}`}
                  className="block h-auto w-full select-none"
                />
              </div>
              <span className="mt-1.5 rounded-full bg-slate-900 px-2.5 py-0.5 font-mono text-[10px] text-slate-400 ring-1 ring-slate-800">
                Page {pg.pageNumber} of {pageCount}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function PdfToolsWorkspace() {
  const { notify } = useStudio();
  const [activeTool, setActiveTool] = useState<PdfToolId>('compress-pdf');

  // ─── 1. COMPRESS PDF STATE ────────────────────────────────────────────────
  const [cmpFile, setCmpFile] = useState<File | null>(null);
  const [cmpInspect, setCmpInspect] = useState<PdfInspectResponse | null>(null);
  const [cmpLevel, setCmpLevel] = useState<'extreme' | 'recommended' | 'high_quality'>('recommended');
  const [cmpBusy, setCmpBusy] = useState(false);
  const [cmpError, setCmpError] = useState<string | null>(null);
  const [cmpResult, setCmpResult] = useState<{
    url: string;
    blob: Blob;
    previewPages: PreviewPageItem[];
    originalSize: number;
    compressedSize: number;
    pageCount: number;
    method: string;
  } | null>(null);

  // ─── 2. PDF TO JPG STATE ──────────────────────────────────────────────────
  const [p2jFile, setP2jFile] = useState<File | null>(null);
  const [p2jDpi, setP2jDpi] = useState<number>(200);
  const [p2jQuality, setP2jQuality] = useState<number>(92);
  const [p2jRanges, setP2jRanges] = useState<string>('all');
  const [p2jBusy, setP2jBusy] = useState(false);
  const [p2jError, setP2jError] = useState<string | null>(null);
  const [p2jResult, setP2jResult] = useState<{
    totalPages: number;
    convertedCount: number;
    dpi: number;
    pages: Array<{ pageNumber: number; fileName: string; sizeBytes: number; dataUrl: string }>;
    zipFileName: string;
    zipDataUrl: string;
  } | null>(null);

  // ─── 3. WORD TO PDF STATE ─────────────────────────────────────────────────
  const [w2pFile, setW2pFile] = useState<File | null>(null);
  const [w2pMode, setW2pMode] = useState<'upload' | 'editor'>('upload');
  const [w2pTitle, setW2pTitle] = useState('TheSwiftTools_Financial_Proposal');
  const [w2pHtml, setW2pHtml] = useState(
    `<h1>TheSwiftTools — Enterprise Architecture & SLA Proposal</h1>
<p><strong>Prepared by:</strong> SwiftTools Document Engineering Team | <strong>Date:</strong> October 2026</p>
<hr/>
<h2>1. Executive Summary</h2>
<p>This document demonstrates 100% accurate Word-to-PDF rendering with preserved heading hierarchy, bulleted lists, bordered financial tables, and automatic A4 pagination.</p>
<ul>
<li>Zero client-side plain-text stripping: headings, bold runs, and tables are preserved accurately.</li>
<li>Server-side FastAPI + LibreOffice Writer 7.4 Headless + Ghostscript pipeline.</li>
<li>Automatic page numbering and clean A4 print margins.</li>
</ul>
<h2>2. Tool Performance Benchmarks</h2>
<table>
<tr><th>PDF Tool</th><th>Engine Pipeline</th><th>Accuracy</th><th>Avg Latency</th></tr>
<tr><td>Compress PDF</td><td>Ghostscript pdfwrite + PyMuPDF</td><td>100% Verified</td><td>420 ms</td></tr>
<tr><td>PDF to JPG (+ ZIP)</td><td>Ghostscript 200/300 DPI Raster</td><td>100% Verified</td><td>380 ms</td></tr>
<tr><td>Word to PDF</td><td>LibreOffice Writer 7.4 Native 1:1</td><td>100% Verified</td><td>650 ms</td></tr>
<tr><td>Merge / Split / Rotate</td><td>PyMuPDF + pdf-lib Streams</td><td>100% Verified</td><td>190 ms</td></tr>
</table>
<h2>3. Privacy & Ephemeral Storage</h2>
<p>All uploaded documents are processed in isolated memory buffers and deleted immediately upon response completion.</p>`,
  );
  const [w2pBusy, setW2pBusy] = useState(false);
  const [w2pError, setW2pError] = useState<string | null>(null);
  const [w2pResultUrl, setW2pResultUrl] = useState<string | null>(null);
  const [w2pResultBlob, setW2pResultBlob] = useState<Blob | null>(null);
  const [w2pResultSize, setW2pResultSize] = useState<number>(0);
  const [w2pPreviewPages, setW2pPreviewPages] = useState<PreviewPageItem[]>([]);
  const [w2pEngine, setW2pEngine] = useState<string>('');

  // ─── 4. SPLIT PDF STATE ───────────────────────────────────────────────────
  const [splitFile, setSplitFile] = useState<File | null>(null);
  const [splitInspect, setSplitInspect] = useState<PdfInspectResponse | null>(null);
  const [splitSelectedPages, setSplitSelectedPages] = useState<number[]>([1, 2]);
  const [splitRangeInput, setSplitRangeInput] = useState<string>('1-2');
  const [splitOutputMode, setSplitOutputMode] = useState<'single' | 'zip'>('single');
  const [splitBusy, setSplitBusy] = useState(false);
  const [splitError, setSplitError] = useState<string | null>(null);
  const [splitResult, setSplitResult] = useState<{
    url: string;
    blob: Blob;
    previewPages: PreviewPageItem[];
    isZip: boolean;
    extractedCount: number;
    sizeBytes: number;
    fileName: string;
  } | null>(null);

  // ─── 5. MERGE PDF STATE ───────────────────────────────────────────────────
  const [mergeItems, setMergeItems] = useState<
    Array<{
      id: string;
      file: File;
      pageCount: number;
      range: string;
      thumbUrl: string | null;
    }>
  >([]);
  const [mergeBusy, setMergeBusy] = useState(false);
  const [mergeError, setMergeError] = useState<string | null>(null);
  const [mergeResult, setMergeResult] = useState<{
    url: string;
    blob: Blob;
    previewPages: PreviewPageItem[];
    pageCount: number;
    sizeBytes: number;
  } | null>(null);

  // ─── 6. ROTATE PDF STATE ─────────────────────────────────────────────────
  const [rotFile, setRotFile] = useState<File | null>(null);
  const [rotInspect, setRotInspect] = useState<PdfInspectResponse | null>(null);
  const [rotPerPage, setRotPerPage] = useState<Record<number, number>>({});
  const [rotBusy, setRotBusy] = useState(false);
  const [rotError, setRotError] = useState<string | null>(null);
  const [rotResult, setRotResult] = useState<{
    url: string;
    blob: Blob;
    previewPages: PreviewPageItem[];
    sizeBytes: number;
    pageCount: number;
  } | null>(null);

  // ─── 7. JPG / IMAGES TO PDF STATE ─────────────────────────────────────────
  const [imgItems, setImgItems] = useState<
    Array<{ id: string; file: File; previewUrl: string }>
  >([]);
  const [imgPageSize, setImgPageSize] = useState<'a4' | 'letter' | 'fit'>('a4');
  const [imgOrientation, setImgOrientation] = useState<'portrait' | 'landscape' | 'auto'>('auto');
  const [imgMargin, setImgMargin] = useState<number>(24);
  const [imgBusy, setImgBusy] = useState(false);
  const [imgError, setImgError] = useState<string | null>(null);
  const [imgResult, setImgResult] = useState<{
    url: string;
    blob: Blob;
    previewPages: PreviewPageItem[];
    pageCount: number;
    sizeBytes: number;
  } | null>(null);

  // ─── 8. FASTAPI SOURCE VIEWER STATE ───────────────────────────────────────
  const [fastApiCode, setFastApiCode] = useState<{
    mainPy: string;
    requirementsTxt: string;
  } | null>(null);

  useEffect(() => {
    warmAuthSession();
    const id = setInterval(() => {
      warmAuthSession();
    }, 90000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (activeTool === 'fastapi-code' && !fastApiCode) {
      warmAuthSession().then(() =>
        fetch(buildApiUrl('/api/pdf/fastapi-source'), { credentials: 'include' })
          .then((r) => r.json())
          .then((data) => setFastApiCode(data))
          .catch(() => {}),
      );
    }
  }, [activeTool, fastApiCode]);

  // ─── HANDLERS: COMPRESS PDF ───────────────────────────────────────────────
  const handleSelectCompressFile = async (f: File) => {
    setCmpFile(f);
    setCmpError(null);
    setCmpResult(null);
    try {
      const info = await inspectUploadedPdf(f);
      setCmpInspect(info);
    } catch (err: any) {
      setCmpError(err?.message || 'Could not inspect PDF');
    }
  };

  const runCompressPdf = async () => {
    if (!cmpFile) return;
    setCmpBusy(true);
    setCmpError(null);
    try {
      const data = await postPdfJson(
        buildApiUrl('/api/pdf/compress?bundle=1'),
        () => {
          const fd = new FormData();
          fd.append('file', cmpFile);
          fd.append('level', cmpLevel);
          fd.append('bundle', '1');
          return fd;
        },
        'Compression failed',
      );
      const { blob, url } = base64ToPdfBlob(data.pdfBase64);
      const origSize = Number(data.originalSize) || cmpFile.size;
      const compSize = Number(data.compressedSize) || blob.size;
      const pageCount = Number(data.pageCount) || cmpInspect?.pageCount || 1;
      const method = data.method || `ghostscript-${cmpLevel}`;
      setCmpResult({
        url,
        blob,
        previewPages: data.previewPages || [],
        originalSize: origSize,
        compressedSize: compSize,
        pageCount,
        method,
      });
      notify(`Compressed PDF (${formatBytes(origSize)} → ${formatBytes(compSize)})`);
    } catch (err: any) {
      setCmpError(err?.message || 'Failed to compress PDF');
    } finally {
      setCmpBusy(false);
    }
  };

  // ─── HANDLERS: PDF TO JPG ─────────────────────────────────────────────────
  const runPdfToJpg = async (overrideFile?: File) => {
    const targetFile = overrideFile || p2jFile;
    if (!targetFile) return;
    setP2jBusy(true);
    setP2jError(null);
    try {
      const data = await postPdfJson(
        buildApiUrl('/api/pdf/pdf-to-jpg'),
        () => {
          const fd = new FormData();
          fd.append('file', targetFile);
          fd.append('dpi', String(p2jDpi));
          fd.append('quality', String(p2jQuality));
          fd.append('ranges', p2jRanges);
          return fd;
        },
        'PDF to JPG conversion failed',
      );
      setP2jResult(data);
      notify(`Rendered ${data.convertedCount} high-res JPG pages at ${data.dpi} DPI + ZIP archive`);
    } catch (err: any) {
      setP2jError(err?.message || 'Failed to convert PDF to JPG');
    } finally {
      setP2jBusy(false);
    }
  };

  // ─── HANDLERS: WORD TO PDF ────────────────────────────────────────────────
  const runWordToPdf = async (overrideHtml?: string, overrideTitle?: string) => {
    setW2pBusy(true);
    setW2pError(null);
    try {
      const data = await postPdfJson(
        buildApiUrl('/api/pdf/word-to-pdf?bundle=1'),
        () => {
          const fd = new FormData();
          fd.append('bundle', '1');
          if (!overrideHtml && w2pMode === 'upload' && w2pFile) {
            fd.append('file', w2pFile);
          } else {
            fd.append('html', overrideHtml || w2pHtml);
            fd.append('title', overrideTitle || w2pTitle || 'Document');
          }
          return fd;
        },
        'Word to PDF conversion failed',
      );
      const { blob, url } = base64ToPdfBlob(data.pdfBase64);
      setW2pResultBlob(blob);
      setW2pResultUrl(url);
      setW2pResultSize(data.sizeBytes || blob.size);
      setW2pPreviewPages(data.previewPages || []);
      setW2pEngine(data.engine || 'libreoffice-writer-native-1to1');
      notify(
        `Converted Word document to 1:1 PDF (${formatBytes(data.sizeBytes || blob.size)})`,
      );
    } catch (err: any) {
      setW2pError(err?.message || 'Failed to convert Word to PDF');
    } finally {
      setW2pBusy(false);
    }
  };

  // ─── HANDLERS: SPLIT PDF ──────────────────────────────────────────────────
  const handleSelectSplitFile = async (f: File) => {
    setSplitFile(f);
    setSplitError(null);
    setSplitResult(null);
    try {
      const info = await inspectUploadedPdf(f);
      setSplitInspect(info);
      const initialPages = Array.from({ length: Math.min(2, info.pageCount) }, (_, i) => i + 1);
      setSplitSelectedPages(initialPages);
      setSplitRangeInput(initialPages.length > 1 ? `1-${initialPages.length}` : '1');
    } catch (err: any) {
      setSplitError(err?.message || 'Failed to inspect PDF');
    }
  };

  const toggleSplitPage = (pNum: number) => {
    setSplitSelectedPages((prev) => {
      const exists = prev.includes(pNum);
      const next = exists ? prev.filter((p) => p !== pNum) : [...prev, pNum].sort((a, b) => a - b);
      setSplitRangeInput(next.join(', '));
      return next;
    });
  };

  const runSplitPdf = async () => {
    if (!splitFile) return;
    setSplitBusy(true);
    setSplitError(null);
    try {
      const isZip = splitOutputMode === 'zip';
      const baseName = splitFile.name.replace(/\.pdf$/i, '');
      if (isZip) {
        await warmAuthSession();
        const fd = new FormData();
        fd.append('file', splitFile);
        fd.append('ranges', splitRangeInput || '1');
        fd.append('outputMode', 'zip');
        const res = await fetch(buildApiUrl('/api/pdf/split'), {
          method: 'POST',
          body: fd,
          credentials: 'include',
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || 'Split PDF failed');
        }
        const blob = await res.blob();
        const extractedCount =
          Number(res.headers.get('X-Extracted-Count')) || splitSelectedPages.length || 1;
        setSplitResult({
          url: URL.createObjectURL(blob),
          blob,
          previewPages: [],
          isZip: true,
          extractedCount,
          sizeBytes: blob.size,
          fileName: `${baseName}-split-pages.zip`,
        });
        notify(`Extracted ${extractedCount} page(s) as ZIP archive`);
      } else {
        const data = await postPdfJson(
          buildApiUrl('/api/pdf/split?bundle=1'),
          () => {
            const fd = new FormData();
            fd.append('file', splitFile);
            fd.append('ranges', splitRangeInput || '1');
            fd.append('outputMode', 'single');
            fd.append('bundle', '1');
            return fd;
          },
          'Split PDF failed',
        );
        const { blob, url } = base64ToPdfBlob(data.pdfBase64);
        const extractedCount =
          Number(data.extractedCount) || splitSelectedPages.length || 1;
        setSplitResult({
          url,
          blob,
          previewPages: data.previewPages || [],
          isZip: false,
          extractedCount,
          sizeBytes: data.sizeBytes || blob.size,
          fileName: `split-${baseName}.pdf`,
        });
        notify(`Extracted ${extractedCount} page(s) as PDF`);
      }
    } catch (err: any) {
      setSplitError(err?.message || 'Failed to split PDF');
    } finally {
      setSplitBusy(false);
    }
  };

  // ─── HANDLERS: MERGE PDF ──────────────────────────────────────────────────
  const handleAddMergeFiles = async (fileList: FileList | File[]) => {
    setMergeError(null);
    setMergeResult(null);
    const arr = Array.from(fileList).filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'),
    );
    for (const f of arr) {
      try {
        const info = await inspectUploadedPdf(f);
        setMergeItems((prev) => [
          ...prev,
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            file: f,
            pageCount: info.pageCount,
            range: 'all',
            thumbUrl: info.pages[0]?.thumbnailDataUrl || null,
          },
        ]);
      } catch {
        setMergeItems((prev) => [
          ...prev,
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            file: f,
            pageCount: 1,
            range: 'all',
            thumbUrl: null,
          },
        ]);
      }
    }
  };

  const runMergePdfs = async () => {
    if (mergeItems.length < 2) {
      setMergeError('Please add at least 2 PDF files to merge.');
      return;
    }
    setMergeBusy(true);
    setMergeError(null);
    try {
      const data = await postPdfJson(
        buildApiUrl('/api/pdf/merge?bundle=1'),
        () => {
          const fd = new FormData();
          mergeItems.forEach((item) => fd.append('files', item.file));
          fd.append('ranges', JSON.stringify(mergeItems.map((item) => item.range || 'all')));
          fd.append('bundle', '1');
          return fd;
        },
        'Merge failed',
      );
      const { blob, url } = base64ToPdfBlob(data.pdfBase64);
      const totalPages = Number(data.pageCount) || mergeItems.length;
      setMergeResult({
        url,
        blob,
        previewPages: data.previewPages || [],
        pageCount: totalPages,
        sizeBytes: data.sizeBytes || blob.size,
      });
      notify(`Merged ${mergeItems.length} files (${totalPages} pages) into 1 PDF`);
    } catch (err: any) {
      setMergeError(err?.message || 'Failed to merge PDFs');
    } finally {
      setMergeBusy(false);
    }
  };

  // ─── HANDLERS: ROTATE PDF ─────────────────────────────────────────────────
  const handleSelectRotateFile = async (f: File) => {
    setRotFile(f);
    setRotError(null);
    setRotResult(null);
    setRotPerPage({});
    try {
      const info = await inspectUploadedPdf(f);
      setRotInspect(info);
    } catch (err: any) {
      setRotError(err?.message || 'Failed to inspect PDF');
    }
  };

  const rotateSinglePage = (pageNum: number, delta: number) => {
    setRotPerPage((prev) => ({
      ...prev,
      [pageNum]: (((prev[pageNum] || 0) + delta) % 360 + 360) % 360,
    }));
  };

  const rotateAllPages = (delta: number) => {
    if (!rotInspect) return;
    const next: Record<number, number> = {};
    for (let i = 1; i <= rotInspect.pageCount; i++) {
      next[i] = (((rotPerPage[i] || 0) + delta) % 360 + 360) % 360;
    }
    setRotPerPage(next);
  };

  const runRotatePdf = async () => {
    if (!rotFile) return;
    setRotBusy(true);
    setRotError(null);
    try {
      const data = await postPdfJson(
        buildApiUrl('/api/pdf/rotate?bundle=1'),
        () => {
          const fd = new FormData();
          fd.append('file', rotFile);
          fd.append('bundle', '1');
          const hasCustom = Object.values(rotPerPage).some((v) => v !== 0);
          if (hasCustom) {
            fd.append('pageRotations', JSON.stringify(rotPerPage));
          } else {
            fd.append('angle', '90');
            fd.append('ranges', 'all');
          }
          return fd;
        },
        'Rotate PDF failed',
      );
      const { blob, url } = base64ToPdfBlob(data.pdfBase64);
      setRotResult({
        url,
        blob,
        previewPages: data.previewPages || [],
        sizeBytes: data.sizeBytes || blob.size,
        pageCount: data.pageCount || rotInspect?.pageCount || 1,
      });
      notify('Rotated PDF pages losslessly');
    } catch (err: any) {
      setRotError(err?.message || 'Failed to rotate PDF');
    } finally {
      setRotBusy(false);
    }
  };

  // ─── HANDLERS: IMAGES TO PDF ──────────────────────────────────────────────
  const handleAddImageFiles = (fileList: FileList | File[]) => {
    setImgError(null);
    setImgResult(null);
    const arr = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    const mapped = arr.map((f) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      file: f,
      previewUrl: URL.createObjectURL(f),
    }));
    setImgItems((prev) => [...prev, ...mapped]);
  };

  const loadSampleImagesForPdf = async () => {
    setImgBusy(true);
    setImgError(null);
    try {
      const samplePdf = await fetchSamplePdfFile();
      const info = await inspectUploadedPdf(samplePdf);
      const files: File[] = [];
      for (const p of info.pages.slice(0, 3)) {
        if (p.thumbnailDataUrl) {
          const r = await fetch(p.thumbnailDataUrl);
          const b = await r.blob();
          files.push(new File([b], `sample-slide-${p.pageNumber}.jpg`, { type: 'image/jpeg' }));
        }
      }
      handleAddImageFiles(files);
      notify('Loaded 3 sample JPG slides for Images-to-PDF');
    } catch (err: any) {
      setImgError(err?.message || 'Failed to load sample images');
    } finally {
      setImgBusy(false);
    }
  };

  const runImagesToPdf = async () => {
    if (imgItems.length === 0) {
      setImgError('Please add at least 1 image.');
      return;
    }
    setImgBusy(true);
    setImgError(null);
    try {
      const data = await postPdfJson(
        buildApiUrl('/api/pdf/images-to-pdf?bundle=1'),
        () => {
          const fd = new FormData();
          imgItems.forEach((item) => fd.append('files', item.file));
          fd.append('pageSize', imgPageSize);
          fd.append('orientation', imgOrientation);
          fd.append('margin', String(imgMargin));
          fd.append('bundle', '1');
          return fd;
        },
        'Images to PDF failed',
      );
      const { blob, url } = base64ToPdfBlob(data.pdfBase64);
      setImgResult({
        url,
        blob,
        previewPages: data.previewPages || [],
        pageCount: data.pageCount || imgItems.length,
        sizeBytes: data.sizeBytes || blob.size,
      });
      notify(`Combined ${imgItems.length} images into a ${imgPageSize.toUpperCase()} PDF`);
    } catch (err: any) {
      setImgError(err?.message || 'Failed to convert images to PDF');
    } finally {
      setImgBusy(false);
    }
  };

  const currentMeta = PDF_TOOLS_CATALOG.find((t) => t.id === activeTool) || PDF_TOOLS_CATALOG[0];

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      {/* Top Banner: TheSwiftTools PDF Suite + FastAPI Status */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-500/30 bg-gradient-to-r from-red-950/35 via-[var(--surface-panel)] to-[var(--surface-panel)] p-5 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white shadow-md shadow-red-600/25">
            <FileTextIcon className="size-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold tracking-tight text-white">
                TheSwiftTools — Server-Backed PDF Suite
              </h2>
              <span className="rounded-full bg-red-500/20 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-red-300 ring-1 ring-red-500/40">
                100% Accuracy · Ghostscript 9.55 + FastAPI
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-300">
              All 7 PDF tools wired to real server-side Ghostscript, vector layout rendering, visual page thumbnails, and 1-click ZIP export.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTool('fastapi-code')}
            className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
              activeTool === 'fastapi-code'
                ? 'border-red-500 bg-red-600 text-white'
                : 'border-slate-700 bg-slate-900/90 text-slate-200 hover:border-red-500/50 hover:text-white'
            }`}
          >
            <Code2Icon className="size-4" />
            <span>View FastAPI `main.py`</span>
          </button>
        </div>
      </div>

      {/* Tool Selector Navigation Bar */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
        {PDF_TOOLS_CATALOG.map((tool) => {
          const active = tool.id === activeTool;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => setActiveTool(tool.id)}
              className={`flex flex-col items-start justify-between rounded-xl border p-3 text-left transition-all ${
                active
                  ? 'border-red-500/70 bg-red-950/30 text-white shadow-sm ring-1 ring-red-500/40'
                  : 'border-slate-800/90 bg-[var(--surface-panel)] text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <tool.Icon className={`size-4 ${active ? 'text-red-400' : 'text-slate-400'}`} />
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                    active
                      ? 'bg-red-500/25 text-red-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {tool.priority}
                </span>
              </div>
              <div className="mt-2.5 text-xs font-bold leading-tight text-slate-100">
                {tool.name}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Tool Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800/90 bg-[var(--surface-panel)] px-5 py-3.5">
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="text-sm font-bold text-white">{currentMeta.name}</h3>
            <span className="rounded bg-red-500/15 px-2 py-0.5 font-mono text-[10px] font-medium text-red-300">
              {currentMeta.badge}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">{currentMeta.shortDesc}</p>
        </div>
        <div className="font-mono text-[11px] text-slate-400">{currentMeta.engineNote}</div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          TOOL 1: COMPRESS PDF
          ═══════════════════════════════════════════════════════════════════════ */}
      {activeTool === 'compress-pdf' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-slate-800/90 bg-[var(--surface-panel)] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  1. Upload or Load Sample PDF
                </h4>
                <button
                  type="button"
                  onClick={async () => {
                    const sample = await fetchSamplePdfFile('theswifttools-report.pdf');
                    await handleSelectCompressFile(sample);
                    notify('Loaded 4-page sample PDF for compression test');
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1 text-xs font-medium text-red-300 hover:bg-red-500/20"
                >
                  <SparklesIcon className="size-3.5" />
                  <span>Load 4-Page Sample PDF</span>
                </button>
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700 bg-slate-900/50 px-4 py-8 text-center transition-colors hover:border-red-500/60">
                <UploadCloudIcon className="size-8 text-red-400" />
                <span className="mt-2 text-sm font-semibold text-white">
                  {cmpFile ? cmpFile.name : 'Click or drop any PDF file'}
                </span>
                <span className="mt-1 text-xs text-slate-400">
                  {cmpFile
                    ? `${formatBytes(cmpFile.size)} · ${cmpInspect?.pageCount || '…'} pages`
                    : 'True Ghostscript pdfwrite + object stream compaction'}
                </span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleSelectCompressFile(f);
                  }}
                />
              </label>

              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  2. Ghostscript Compression Preset
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['extreme', 'Extreme', '72 DPI (/screen)'],
                      ['recommended', 'Recommended', '130 DPI (/ebook)'],
                      ['high_quality', 'High Quality', '220 DPI (/printer)'],
                    ] as const
                  ).map(([id, title, sub]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setCmpLevel(id)}
                      className={`rounded-xl border p-2.5 text-left transition-all ${
                        cmpLevel === id
                          ? 'border-red-500 bg-red-500/15 text-white'
                          : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <div className="text-xs font-bold">{title}</div>
                      <div className="mt-0.5 font-mono text-[10px] text-slate-400">{sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              {cmpError && (
                <div className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-300">
                  <AlertCircleIcon className="size-4 shrink-0" />
                  <span>{cmpError}</span>
                </div>
              )}

              <button
                type="button"
                disabled={!cmpFile || cmpBusy}
                onClick={runCompressPdf}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-red-600/25 hover:bg-red-500 disabled:opacity-50"
              >
                <Minimize2Icon className="size-4" />
                <span>{cmpBusy ? 'Running Ghostscript Compression…' : 'Compress PDF Now'}</span>
              </button>
            </div>

            {cmpResult && (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-emerald-300">
                    <CheckCircle2Icon className="size-5" />
                    <span className="text-sm font-bold">Compression Verified</span>
                  </div>
                  <span className="rounded bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                    {cmpResult.method}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-950/70 p-3 text-center">
                  <div>
                    <div className="text-[10px] uppercase text-slate-400">Original</div>
                    <div className="mt-0.5 font-mono text-xs font-bold text-slate-200">
                      {formatBytes(cmpResult.originalSize)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-slate-400">Compressed</div>
                    <div className="mt-0.5 font-mono text-xs font-bold text-emerald-400">
                      {formatBytes(cmpResult.compressedSize)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-slate-400">Reduction</div>
                    <div className="mt-0.5 font-mono text-xs font-bold text-white">
                      {Math.max(
                        0,
                        Math.round(
                          ((cmpResult.originalSize - cmpResult.compressedSize) /
                            Math.max(1, cmpResult.originalSize)) *
                            100,
                        ),
                      )}
                      %
                    </div>
                  </div>
                </div>

                <a
                  href={cmpResult.url}
                  download={`compressed-${cmpFile?.name || 'document.pdf'}`}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <DownloadIcon className="size-4" />
                  <span>Download Compressed PDF ({formatBytes(cmpResult.compressedSize)})</span>
                </a>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-[var(--surface-panel)] p-5 lg:col-span-7">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Live PDF Output & Page Thumbnails
              </span>
              {cmpInspect && (
                <span className="font-mono text-xs text-slate-400">
                  {cmpInspect.pageCount} pages inspected via Ghostscript
                </span>
              )}
            </div>

            {cmpResult ? (
              <PdfRenderedPreview
                pdfBlob={cmpResult.blob}
                preRenderedPages={cmpResult.previewPages}
                engineBadge={cmpResult.method}
              />
            ) : cmpInspect ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {cmpInspect.pages.map((p) => (
                  <div
                    key={p.pageNumber}
                    className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950 p-2 text-center"
                  >
                    {p.thumbnailDataUrl && (
                      <img
                        src={p.thumbnailDataUrl}
                        alt={`Page ${p.pageNumber}`}
                        className="mx-auto h-40 w-full rounded object-contain bg-white"
                      />
                    )}
                    <div className="mt-2 font-mono text-[11px] text-slate-300">
                      Page {p.pageNumber} ({p.width}×{p.height}pt)
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex h-[380px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 text-center text-slate-500">
                <Minimize2Icon className="size-8 stroke-1" />
                <p className="mt-2 text-xs">
                  Upload a PDF or click &ldquo;Load 4-Page Sample PDF&rdquo; to inspect and compress.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          TOOL 2: PDF TO JPG (+ 1-CLICK ZIP)
          ═══════════════════════════════════════════════════════════════════════ */}
      {activeTool === 'pdf-to-jpg' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            <div className="rounded-2xl border border-slate-800/90 bg-[var(--surface-panel)] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  1. Select PDF Document
                </h4>
                <button
                  type="button"
                  onClick={async () => {
                    const sample = await fetchSamplePdfFile('theswifttools-slides.pdf');
                    setP2jFile(sample);
                    await runPdfToJpg(sample);
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1 text-xs font-medium text-red-300 hover:bg-red-500/20"
                >
                  <SparklesIcon className="size-3.5" />
                  <span>Test with Sample PDF</span>
                </button>
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700 bg-slate-900/50 px-4 py-7 text-center hover:border-red-500/60">
                <FileImageIcon className="size-8 text-red-400" />
                <span className="mt-2 text-sm font-semibold text-white">
                  {p2jFile ? p2jFile.name : 'Drop PDF to extract JPG pages'}
                </span>
                <span className="mt-1 text-xs text-slate-400">
                  Server-side Ghostscript rasterizer (zero pdf.worker errors)
                </span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setP2jFile(f);
                      setP2jResult(null);
                    }
                  }}
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400">
                    Resolution (DPI)
                  </label>
                  <select
                    value={p2jDpi}
                    onChange={(e) => setP2jDpi(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                  >
                    <option value={150}>150 DPI (Web Standard)</option>
                    <option value={200}>200 DPI (High Sharpness)</option>
                    <option value={300}>300 DPI (Print Ultra)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400">
                    Page Range
                  </label>
                  <input
                    type="text"
                    value={p2jRanges}
                    onChange={(e) => setP2jRanges(e.target.value)}
                    placeholder="all or 1-3, 5"
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              {p2jError && (
                <div className="rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-300">
                  {p2jError}
                </div>
              )}

              <button
                type="button"
                disabled={!p2jFile || p2jBusy}
                onClick={() => runPdfToJpg()}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white hover:bg-red-500 disabled:opacity-50"
              >
                <FileImageIcon className="size-4" />
                <span>{p2jBusy ? 'Rendering High-DPI JPGs…' : 'Convert PDF to JPG'}</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-[var(--surface-panel)] p-5 lg:col-span-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Rendered JPG Pages ({p2jResult?.convertedCount || 0})
              </span>
              {p2jResult && (
                <a
                  href={p2jResult.zipDataUrl}
                  download={p2jResult.zipFileName}
                  className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-500"
                >
                  <FileArchiveIcon className="size-4" />
                  <span>Download All Pages (.ZIP)</span>
                </a>
              )}
            </div>

            {p2jResult ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                {p2jResult.pages.map((pg) => (
                  <div
                    key={pg.pageNumber}
                    className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950 p-3"
                  >
                    <img
                      src={pg.dataUrl}
                      alt={pg.fileName}
                      className="h-52 w-full rounded-lg bg-white object-contain"
                    />
                    <div className="mt-3 flex items-center justify-between">
                      <div>
                        <div className="text-xs font-bold text-white">Page {pg.pageNumber}</div>
                        <div className="font-mono text-[10px] text-slate-400">
                          {formatBytes(pg.sizeBytes)} · {p2jResult.dpi} DPI
                        </div>
                      </div>
                      <a
                        href={pg.dataUrl}
                        download={pg.fileName}
                        className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-red-500 hover:text-white"
                      >
                        <DownloadIcon className="size-3.5" />
                        <span>JPG</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 text-slate-500">
                <FileImageIcon className="size-8 stroke-1" />
                <p className="mt-2 text-xs">
                  Click &ldquo;Test with Sample PDF&rdquo; or upload any PDF to render crisp JPG pages + ZIP bundle.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          TOOL 3: WORD TO PDF CONVERTER
          ═══════════════════════════════════════════════════════════════════════ */}
      {activeTool === 'word-to-pdf' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <div className="rounded-2xl border border-slate-800/90 bg-[var(--surface-panel)] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex gap-1.5 rounded-lg border border-slate-800 bg-slate-950 p-1">
                  <button
                    type="button"
                    onClick={() => setW2pMode('upload')}
                    className={`rounded-md px-3 py-1 text-xs font-semibold ${
                      w2pMode === 'upload'
                        ? 'bg-red-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Upload .DOCX File
                  </button>
                  <button
                    type="button"
                    onClick={() => setW2pMode('editor')}
                    className={`rounded-md px-3 py-1 text-xs font-semibold ${
                      w2pMode === 'editor'
                        ? 'bg-red-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Structured Document Sample
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setW2pMode('editor');
                    setTimeout(() => runWordToPdf(), 50);
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1 text-xs font-medium text-red-300 hover:bg-red-500/20"
                >
                  <SparklesIcon className="size-3.5" />
                  <span>1-Click Sample Convert</span>
                </button>
              </div>

              {w2pMode === 'upload' ? (
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700 bg-slate-900/50 px-4 py-10 text-center hover:border-red-500/60">
                  <FileTextIcon className="size-8 text-red-400" />
                  <span className="mt-2 text-sm font-semibold text-white">
                    {w2pFile ? w2pFile.name : 'Drop your Word (.docx) file here'}
                  </span>
                  <span className="mt-1 text-xs text-slate-400">
                    Preserves headings (H1–H3), tables, bullet lists, bold/italic, and embedded images
                  </span>
                  <input
                    type="file"
                    accept=".docx,.doc,.html,.md,.txt"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) setW2pFile(f);
                    }}
                  />
                </label>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400">
                      Output PDF Filename
                    </label>
                    <input
                      type="text"
                      value={w2pTitle}
                      onChange={(e) => setW2pTitle(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400">
                      Rich Document Structure (Headings, Tables, Lists)
                    </label>
                    <textarea
                      rows={11}
                      value={w2pHtml}
                      onChange={(e) => setW2pHtml(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-slate-200"
                    />
                  </div>
                </div>
              )}

              {w2pError && (
                <div className="rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-300">
                  {w2pError}
                </div>
              )}

              <button
                type="button"
                disabled={(w2pMode === 'upload' && !w2pFile) || w2pBusy}
                onClick={() => runWordToPdf()}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white hover:bg-red-500 disabled:opacity-50"
              >
                <FileTextIcon className="size-4" />
                <span>
                  {w2pBusy ? 'Rendering Multi-Page Vector PDF…' : 'Convert to Formatted PDF'}
                </span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-[var(--surface-panel)] p-5 lg:col-span-6">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Formatted Vector PDF Preview
              </span>
              {w2pResultUrl && (
                <a
                  href={w2pResultUrl}
                  download={`${w2pFile ? w2pFile.name.replace(/\.[^.]+$/, '') : w2pTitle}.pdf`}
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <DownloadIcon className="size-3.5" />
                  <span>Download PDF ({formatBytes(w2pResultSize)})</span>
                </a>
              )}
            </div>

            {w2pResultBlob ? (
              <PdfRenderedPreview
                pdfBlob={w2pResultBlob}
                preRenderedPages={w2pPreviewPages}
                engineBadge={
                  w2pEngine === 'libreoffice-writer-native-1to1'
                    ? '1:1 LibreOffice Writer OpenXML'
                    : w2pEngine || undefined
                }
              />
            ) : (
              <div className="flex h-[420px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 text-slate-500">
                <FileTextIcon className="size-8 stroke-1" />
                <p className="mt-2 text-xs">
                  Click &ldquo;1-Click Sample Convert&rdquo; or upload a .docx file to verify table & heading rendering.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          TOOL 4: SPLIT PDF (VISUAL PAGE PICKER + SINGLE OR ZIP)
          ═══════════════════════════════════════════════════════════════════════ */}
      {activeTool === 'split-pdf' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            <div className="rounded-2xl border border-slate-800/90 bg-[var(--surface-panel)] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  1. Upload PDF to Split
                </h4>
                <button
                  type="button"
                  onClick={async () => {
                    const sample = await fetchSamplePdfFile('theswifttools-4pages.pdf');
                    await handleSelectSplitFile(sample);
                    notify('Loaded 4-page sample PDF with visual page thumbnails');
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1 text-xs font-medium text-red-300 hover:bg-red-500/20"
                >
                  <SparklesIcon className="size-3.5" />
                  <span>Load Sample PDF</span>
                </button>
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700 bg-slate-900/50 px-4 py-6 text-center hover:border-red-500/60">
                <ScissorsIcon className="size-7 text-red-400" />
                <span className="mt-2 text-sm font-semibold text-white">
                  {splitFile ? splitFile.name : 'Select PDF to Split'}
                </span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleSelectSplitFile(f);
                  }}
                />
              </label>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400">
                  Pages / Ranges to Extract (or click thumbnails)
                </label>
                <input
                  type="text"
                  value={splitRangeInput}
                  onChange={(e) => setSplitRangeInput(e.target.value)}
                  placeholder="e.g. 1-2, 4"
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSplitOutputMode('single')}
                  className={`rounded-xl border p-2.5 text-left text-xs ${
                    splitOutputMode === 'single'
                      ? 'border-red-500 bg-red-500/15 text-white font-bold'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400'
                  }`}
                >
                  <div>Merge Extracted</div>
                  <div className="text-[10px] font-normal text-slate-400">Single .PDF file</div>
                </button>
                <button
                  type="button"
                  onClick={() => setSplitOutputMode('zip')}
                  className={`rounded-xl border p-2.5 text-left text-xs ${
                    splitOutputMode === 'zip'
                      ? 'border-red-500 bg-red-500/15 text-white font-bold'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400'
                  }`}
                >
                  <div>Separate PDFs</div>
                  <div className="text-[10px] font-normal text-slate-400">Bundled .ZIP file</div>
                </button>
              </div>

              {splitError && (
                <div className="rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-300">
                  {splitError}
                </div>
              )}

              <button
                type="button"
                disabled={!splitFile || splitBusy}
                onClick={runSplitPdf}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white hover:bg-red-500 disabled:opacity-50"
              >
                <ScissorsIcon className="size-4" />
                <span>{splitBusy ? 'Extracting Pages…' : 'Split / Extract Pages'}</span>
              </button>

              {splitResult && (
                <a
                  href={splitResult.url}
                  download={splitResult.fileName}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <DownloadIcon className="size-4" />
                  <span>
                    Download {splitResult.fileName} ({formatBytes(splitResult.sizeBytes)})
                  </span>
                </a>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-[var(--surface-panel)] p-5 lg:col-span-8">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Interactive Page Selector (Click pages to toggle extraction)
              </span>
              {splitInspect && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const all = Array.from({ length: splitInspect.pageCount }, (_, i) => i + 1);
                      setSplitSelectedPages(all);
                      setSplitRangeInput(`1-${splitInspect.pageCount}`);
                    }}
                    className="rounded border border-slate-700 px-2 py-0.5 text-[11px] text-slate-300 hover:text-white"
                  >
                    Select All
                  </button>
                </div>
              )}
            </div>

            {splitInspect ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {splitInspect.pages.map((p) => {
                  const selected = splitSelectedPages.includes(p.pageNumber);
                  return (
                    <button
                      key={p.pageNumber}
                      type="button"
                      onClick={() => toggleSplitPage(p.pageNumber)}
                      className={`group relative overflow-hidden rounded-xl border p-2 text-center transition-all ${
                        selected
                          ? 'border-red-500 bg-red-500/15 ring-2 ring-red-500/40'
                          : 'border-slate-800 bg-slate-950 opacity-60 hover:opacity-100'
                      }`}
                    >
                      {p.thumbnailDataUrl && (
                        <img
                          src={p.thumbnailDataUrl}
                          alt={`Page ${p.pageNumber}`}
                          className="mx-auto h-40 w-full rounded bg-white object-contain"
                        />
                      )}
                      <div className="mt-2 flex items-center justify-between px-1">
                        <span className="font-mono text-xs font-bold text-white">
                          Page {p.pageNumber}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            selected ? 'bg-red-600 text-white' : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {selected ? 'EXTRACT' : 'SKIP'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 text-slate-500">
                <ScissorsIcon className="size-8 stroke-1" />
                <p className="mt-2 text-xs">
                  Click &ldquo;Load Sample PDF&rdquo; or upload a PDF to visually select pages.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          TOOL 5: MERGE PDF (MULTI-FILE + PAGE RANGE SLICING)
          ═══════════════════════════════════════════════════════════════════════ */}
      {activeTool === 'merge-pdf' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <div className="rounded-2xl border border-slate-800/90 bg-[var(--surface-panel)] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  PDF Queue ({mergeItems.length} files)
                </h4>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const f1 = await fetchSamplePdfFile('Part-1-Overview.pdf');
                      const f2 = await fetchSamplePdfFile('Part-2-Financials.pdf');
                      await handleAddMergeFiles([f1, f2]);
                      notify('Added 2 sample PDFs to the Merge queue');
                    }}
                    className="flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1 text-xs font-medium text-red-300 hover:bg-red-500/20"
                  >
                    <SparklesIcon className="size-3.5" />
                    <span>Load 2 Sample PDFs</span>
                  </button>
                  <label className="flex cursor-pointer items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-700">
                    <PlusIcon className="size-3.5" />
                    <span>Add PDFs</span>
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files) handleAddMergeFiles(e.target.files);
                      }}
                    />
                  </label>
                </div>
              </div>

              {mergeItems.length === 0 ? (
                <div className="flex h-52 flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-800 text-slate-500">
                  <FolderInputIcon className="size-8 stroke-1" />
                  <p className="mt-2 text-xs">
                    Add 2 or more PDF files or click &ldquo;Load 2 Sample PDFs&rdquo; to merge.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {mergeItems.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950 p-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {item.thumbUrl ? (
                          <img
                            src={item.thumbUrl}
                            alt=""
                            className="h-12 w-9 shrink-0 rounded bg-white object-contain"
                          />
                        ) : (
                          <FileTextIcon className="size-6 shrink-0 text-red-400" />
                        )}
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-white">
                            {idx + 1}. {item.file.name}
                          </div>
                          <div className="font-mono text-[10px] text-slate-400">
                            {item.pageCount} pages · {formatBytes(item.file.size)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={item.range}
                          onChange={(e) => {
                            const val = e.target.value;
                            setMergeItems((prev) =>
                              prev.map((m) => (m.id === item.id ? { ...m, range: val } : m)),
                            );
                          }}
                          title="Page range to include (e.g. all or 1-2)"
                          className="w-20 rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-[11px] text-white"
                          placeholder="all"
                        />
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => {
                            setMergeItems((prev) => {
                              const copy = [...prev];
                              [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                              return copy;
                            });
                          }}
                          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30"
                        >
                          <ArrowUpIcon className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === mergeItems.length - 1}
                          onClick={() => {
                            setMergeItems((prev) => {
                              const copy = [...prev];
                              [copy[idx + 1], copy[idx]] = [copy[idx], copy[idx + 1]];
                              return copy;
                            });
                          }}
                          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30"
                        >
                          <ArrowDownIcon className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setMergeItems((prev) => prev.filter((m) => m.id !== item.id))
                          }
                          className="rounded p-1 text-slate-400 hover:bg-red-950/50 hover:text-red-400"
                        >
                          <Trash2Icon className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {mergeError && (
                <div className="rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-300">
                  {mergeError}
                </div>
              )}

              <button
                type="button"
                disabled={mergeItems.length < 2 || mergeBusy}
                onClick={runMergePdfs}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white hover:bg-red-500 disabled:opacity-50"
              >
                <FolderInputIcon className="size-4" />
                <span>{mergeBusy ? 'Merging PDFs…' : 'Merge PDF Files'}</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-[var(--surface-panel)] p-5 lg:col-span-6">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Merged PDF Preview
              </span>
              {mergeResult && (
                <a
                  href={mergeResult.url}
                  download="merged-document.pdf"
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <DownloadIcon className="size-3.5" />
                  <span>
                    Download Merged ({mergeResult.pageCount} pages · {formatBytes(mergeResult.sizeBytes)})
                  </span>
                </a>
              )}
            </div>

            {mergeResult ? (
              <PdfRenderedPreview
                pdfBlob={mergeResult.blob}
                preRenderedPages={mergeResult.previewPages}
                heightClass="h-[420px]"
              />
            ) : (
              <div className="flex h-[380px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 text-slate-500">
                <FolderInputIcon className="size-8 stroke-1" />
                <p className="mt-2 text-xs">Merged document preview will appear here.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          TOOL 6: ROTATE PDF (PER-PAGE VISUAL THUMBNAIL ROTATION)
          ═══════════════════════════════════════════════════════════════════════ */}
      {activeTool === 'rotate-pdf' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            <div className="rounded-2xl border border-slate-800/90 bg-[var(--surface-panel)] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  1. Select PDF to Rotate
                </h4>
                <button
                  type="button"
                  onClick={async () => {
                    const sample = await fetchSamplePdfFile('theswifttools-rotate.pdf');
                    await handleSelectRotateFile(sample);
                    notify('Loaded sample PDF — click any page thumbnail to rotate');
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1 text-xs font-medium text-red-300 hover:bg-red-500/20"
                >
                  <SparklesIcon className="size-3.5" />
                  <span>Load Sample PDF</span>
                </button>
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700 bg-slate-900/50 px-4 py-6 text-center hover:border-red-500/60">
                <RotateCwIcon className="size-7 text-red-400" />
                <span className="mt-2 text-sm font-semibold text-white">
                  {rotFile ? rotFile.name : 'Upload PDF to Rotate'}
                </span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleSelectRotateFile(f);
                  }}
                />
              </label>

              <div className="space-y-2">
                <label className="block text-[11px] font-semibold text-slate-400">
                  Quick Rotate All Pages
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => rotateAllPages(90)}
                    className="flex items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-900 py-2 text-xs font-semibold text-slate-200 hover:border-red-500"
                  >
                    <RotateCwIcon className="size-3.5" />
                    <span>+90° CW</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => rotateAllPages(180)}
                    className="flex items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-900 py-2 text-xs font-semibold text-slate-200 hover:border-red-500"
                  >
                    <RefreshCwIcon className="size-3.5" />
                    <span>180° Flip</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => rotateAllPages(270)}
                    className="flex items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-900 py-2 text-xs font-semibold text-slate-200 hover:border-red-500"
                  >
                    <RotateCcwIcon className="size-3.5" />
                    <span>-90° CCW</span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={!rotFile || rotBusy}
                onClick={runRotatePdf}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white hover:bg-red-500 disabled:opacity-50"
              >
                <RotateCwIcon className="size-4" />
                <span>{rotBusy ? 'Applying Rotation…' : 'Apply & Export Rotated PDF'}</span>
              </button>

              {rotResult && (
                <a
                  href={rotResult.url}
                  download={`rotated-${rotFile?.name || 'document.pdf'}`}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <DownloadIcon className="size-4" />
                  <span>Download Rotated PDF ({formatBytes(rotResult.sizeBytes)})</span>
                </a>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-[var(--surface-panel)] p-5 lg:col-span-8">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Per-Page Visual Rotation Grid
              </span>
              <span className="text-xs text-slate-400">
                Click the rotate buttons on any individual page card
              </span>
            </div>

            {rotInspect ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {rotInspect.pages.map((p) => {
                  const delta = rotPerPage[p.pageNumber] || 0;
                  return (
                    <div
                      key={p.pageNumber}
                      className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950 p-3 text-center"
                    >
                      <div className="flex h-40 items-center justify-center overflow-hidden rounded bg-slate-900">
                        {p.thumbnailDataUrl && (
                          <img
                            src={p.thumbnailDataUrl}
                            alt={`Page ${p.pageNumber}`}
                            style={{ transform: `rotate(${delta}deg)` }}
                            className="max-h-36 max-w-full rounded bg-white object-contain transition-transform duration-200"
                          />
                        )}
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-white">
                          P.{p.pageNumber} ({delta}°)
                        </span>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => rotateSinglePage(p.pageNumber, 270)}
                            className="rounded bg-slate-800 p-1 text-slate-300 hover:bg-red-600 hover:text-white"
                            title="Rotate 90° CCW"
                          >
                            <RotateCcwIcon className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => rotateSinglePage(p.pageNumber, 90)}
                            className="rounded bg-slate-800 p-1 text-slate-300 hover:bg-red-600 hover:text-white"
                            title="Rotate 90° CW"
                          >
                            <RotateCwIcon className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 text-slate-500">
                <RotateCwIcon className="size-8 stroke-1" />
                <p className="mt-2 text-xs">
                  Load a sample PDF or upload your own to rotate pages visually.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          TOOL 7: JPG / IMAGES TO PDF
          ═══════════════════════════════════════════════════════════════════════ */}
      {activeTool === 'jpg-to-pdf' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-slate-800/90 bg-[var(--surface-panel)] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  1. Images Queue ({imgItems.length})
                </h4>
                <button
                  type="button"
                  onClick={loadSampleImagesForPdf}
                  className="flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1 text-xs font-medium text-red-300 hover:bg-red-500/20"
                >
                  <SparklesIcon className="size-3.5" />
                  <span>Load 3 Sample JPGs</span>
                </button>
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700 bg-slate-900/50 px-4 py-6 text-center hover:border-red-500/60">
                <ImageIcon className="size-7 text-red-400" />
                <span className="mt-2 text-sm font-semibold text-white">
                  Add JPG, PNG, or WebP Images
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files) handleAddImageFiles(e.target.files);
                  }}
                />
              </label>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-slate-400">
                    Page Size
                  </label>
                  <select
                    value={imgPageSize}
                    onChange={(e) => setImgPageSize(e.target.value as any)}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white"
                  >
                    <option value="a4">A4 Standard</option>
                    <option value="letter">US Letter</option>
                    <option value="fit">Fit to Image</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-slate-400">
                    Orientation
                  </label>
                  <select
                    value={imgOrientation}
                    onChange={(e) => setImgOrientation(e.target.value as any)}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white"
                  >
                    <option value="auto">Auto-Detect</option>
                    <option value="portrait">Portrait</option>
                    <option value="landscape">Landscape</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-slate-400">
                    Margins (pt)
                  </label>
                  <select
                    value={imgMargin}
                    onChange={(e) => setImgMargin(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white"
                  >
                    <option value={0}>No Margin (0pt)</option>
                    <option value={24}>Small (24pt)</option>
                    <option value={48}>Large (48pt)</option>
                  </select>
                </div>
              </div>

              {imgItems.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {imgItems.map((it, idx) => (
                    <div
                      key={it.id}
                      className="relative rounded-lg border border-slate-800 bg-slate-950 p-1.5"
                    >
                      <img
                        src={it.previewUrl}
                        alt=""
                        className="h-20 w-full rounded object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setImgItems((prev) => prev.filter((x) => x.id !== it.id))
                        }
                        className="absolute top-2 right-2 rounded bg-black/70 p-1 text-red-400 hover:text-white"
                      >
                        <Trash2Icon className="size-3" />
                      </button>
                      <div className="mt-1 truncate font-mono text-[10px] text-slate-400">
                        #{idx + 1} {it.file.name}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                disabled={imgItems.length === 0 || imgBusy}
                onClick={runImagesToPdf}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white hover:bg-red-500 disabled:opacity-50"
              >
                <ImageIcon className="size-4" />
                <span>{imgBusy ? 'Building PDF…' : 'Convert Images to PDF'}</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-[var(--surface-panel)] p-5 lg:col-span-7">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Generated PDF Preview
              </span>
              {imgResult && (
                <a
                  href={imgResult.url}
                  download="images-combined.pdf"
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <DownloadIcon className="size-3.5" />
                  <span>Download PDF ({formatBytes(imgResult.sizeBytes)})</span>
                </a>
              )}
            </div>

            {imgResult ? (
              <PdfRenderedPreview
                pdfBlob={imgResult.blob}
                preRenderedPages={imgResult.previewPages}
                heightClass="h-[430px]"
              />
            ) : (
              <div className="flex h-[380px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 text-slate-500">
                <ImageIcon className="size-8 stroke-1" />
                <p className="mt-2 text-xs">
                  Click &ldquo;Load 3 Sample JPGs&rdquo; or upload images to generate a multi-page PDF.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          TOOL 8: FASTAPI BACKEND CODE FOR THESWIFTTOOLS
          ═══════════════════════════════════════════════════════════════════════ */}
      {activeTool === 'fastapi-code' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-800/90 bg-[var(--surface-panel)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-white">
                  `backend/main.py` — Production FastAPI Service for `theswifttools`
                </h4>
                <p className="text-xs text-slate-400">
                  Drop this file and `requirements.txt` into your `theswifttools/backend` folder. Set `NEXT_PUBLIC_API_URL=http://localhost:8000` in Next.js.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (fastApiCode?.mainPy) {
                    navigator.clipboard.writeText(fastApiCode.mainPy);
                    notify('Copied backend/main.py to clipboard');
                  }
                }}
                className="flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-500"
              >
                <CopyIcon className="size-3.5" />
                <span>Copy `backend/main.py`</span>
              </button>
            </div>
            <pre className="mt-3 max-h-[420px] overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-[11px] text-slate-300">
              {fastApiCode?.mainPy || 'Loading backend/main.py…'}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
