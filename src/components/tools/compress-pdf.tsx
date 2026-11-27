"use client";

import * as React from "react";
import {
  UploadCloud,
  Download,
  RotateCcw,
  FileText,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import {
  fetchSamplePdf,
  inspectPdfPages,
  postPdfBinary,
  type InspectedPdfPage,
} from "@/lib/pdf-api-client";

export function CompressPdfTool() {
  const [file, setFile] = React.useState<File | null>(null);
  const [originalSize, setOriginalSize] = React.useState<number>(0);
  const [pageCount, setPageCount] = React.useState<number>(0);
  const [previewPages, setPreviewPages] = React.useState<InspectedPdfPage[]>([]);
  const [compressionLevel, setCompressionLevel] = React.useState<
    "recommended" | "extreme" | "high_quality"
  >("recommended");
  const [isProcessing, setIsProcessing] = React.useState<boolean>(false);
  const [compressedPdfUrl, setCompressedPdfUrl] = React.useState<string | null>(null);
  const [compressedSize, setCompressedSize] = React.useState<number>(0);
  const [compressionMethod, setCompressionMethod] = React.useState<string>("");
  const [error, setError] = React.useState<string | null>(null);

  const handleFileUpload = async (f: File) => {
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a valid PDF file.");
      return;
    }
    setError(null);
    setFile(f);
    setOriginalSize(f.size);
    setCompressedPdfUrl(null);
    setPreviewPages([]);

    try {
      const info = await inspectPdfPages(f);
      setPageCount(info.pageCount);
      setPreviewPages(info.pages || []);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Failed to inspect PDF. Ensure file is not corrupted.");
    }
  };

  const handleLoadSample = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const sample = await fetchSamplePdf("report", "theswifttools-annual-report.pdf");
      await handleFileUpload(sample);
    } catch (err: any) {
      setError(err?.message || "Failed to load sample PDF.");
    }
  };

  const compressPdf = async () => {
    if (!file) return;
    setIsProcessing(true);
    setError(null);

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("level", compressionLevel);

      const { blob, headers } = await postPdfBinary("/api/pdf/compress", fd);
      const compBytes = Number(headers.get("x-compressed-size")) || blob.size;
      const method = headers.get("x-compression-method") || `ghostscript-${compressionLevel}`;

      setCompressedPdfUrl(URL.createObjectURL(blob));
      setCompressedSize(compBytes);
      setCompressionMethod(method);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Failed to compress PDF file.");
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadCompressed = () => {
    if (!compressedPdfUrl) return;
    const a = document.createElement("a");
    a.href = compressedPdfUrl;
    a.download = `compressed-${file?.name || "document.pdf"}`;
    a.click();
  };

  const resetAll = () => {
    setFile(null);
    setCompressedPdfUrl(null);
    setPreviewPages([]);
    setError(null);
  };

  const percentSaved =
    originalSize > 0 && compressedSize > 0
      ? Math.max(0, Math.round(((originalSize - compressedSize) / originalSize) * 100))
      : 0;

  return (
    <div className="w-full space-y-6">
      {!file ? (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files?.[0]) handleFileUpload(e.dataTransfer.files[0]);
          }}
          onClick={() => document.getElementById("compress-pdf-input")?.click()}
          className="group flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-300 dark:border-zinc-700/80 bg-zinc-50/60 dark:bg-zinc-900/40 hover:border-red-500 hover:bg-red-50/20 dark:hover:border-red-500/80 py-16 px-6 text-center cursor-pointer transition-all"
        >
          <input
            id="compress-pdf-input"
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.[0]) handleFileUpload(e.target.files[0]);
            }}
          />
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400 shadow-xs mb-5 group-hover:scale-105 transition-transform">
            <UploadCloud className="h-8 w-8" />
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-zinc-950 dark:text-zinc-50">
            Select PDF file
          </h3>
          <p className="mt-2 text-base text-zinc-600 dark:text-zinc-400 max-w-md">
            Reduce PDF file size using Ghostscript stream &amp; image downsampling while maintaining crisp text readability.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <span className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-red-600 text-white font-bold text-base shadow-md group-hover:bg-red-700 transition-colors">
              Choose PDF File
            </span>
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-red-500 text-zinc-800 dark:text-zinc-200 font-bold text-sm shadow-2xs transition-colors cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-red-600" />
              Try Sample PDF
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="rounded-2xl border border-zinc-200/80 bg-white dark:border-zinc-800/80 dark:bg-zinc-900/60 p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-200/80 dark:border-zinc-800/80">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20 flex items-center justify-center">
                  <FileText className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100 truncate max-w-md">
                    {file.name}
                  </h3>
                  <p className="text-sm text-zinc-500">
                    {pageCount} total pages • {(originalSize / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>
              <button
                onClick={resetAll}
                className="text-sm font-semibold text-zinc-600 hover:text-red-600 dark:text-zinc-400 dark:hover:text-red-400 flex items-center gap-1.5 transition-colors px-3 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Change File
              </button>
            </div>

            {error && (
              <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm font-medium">
                {error}
              </div>
            )}

            {/* Page thumbnails strip */}
            {previewPages.length > 0 && (
              <div className="flex gap-3 overflow-x-auto pb-2">
                {previewPages.slice(0, 6).map((p) => (
                  <div
                    key={p.pageNumber}
                    className="w-24 shrink-0 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-1.5 text-center"
                  >
                    {p.thumbnailDataUrl && (
                      <img
                        src={p.thumbnailDataUrl}
                        alt={`Page ${p.pageNumber}`}
                        className="w-full aspect-[3/4] object-contain rounded bg-white mb-1"
                      />
                    )}
                    <span className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400">
                      Page {p.pageNumber}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Compression Options */}
            <div className="space-y-3">
              <label className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                Compression Level
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <button
                  onClick={() => {
                    setCompressionLevel("recommended");
                    setCompressedPdfUrl(null);
                  }}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    compressionLevel === "recommended"
                      ? "border-red-600 bg-red-50/50 dark:bg-red-950/30 text-red-900 dark:text-red-100 shadow-xs"
                      : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                  }`}
                >
                  <div className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                    Recommended (150 DPI)
                  </div>
                  <div className="text-sm text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
                    Best balance between size reduction and crisp quality.
                  </div>
                </button>

                <button
                  onClick={() => {
                    setCompressionLevel("extreme");
                    setCompressedPdfUrl(null);
                  }}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    compressionLevel === "extreme"
                      ? "border-red-600 bg-red-50/50 dark:bg-red-950/30 text-red-900 dark:text-red-100 shadow-xs"
                      : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                  }`}
                >
                  <div className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                    Extreme (72 DPI)
                  </div>
                  <div className="text-sm text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
                    Smallest file size for strict email or portal upload limits.
                  </div>
                </button>

                <button
                  onClick={() => {
                    setCompressionLevel("high_quality");
                    setCompressedPdfUrl(null);
                  }}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    compressionLevel === "high_quality"
                      ? "border-red-600 bg-red-50/50 dark:bg-red-950/30 text-red-900 dark:text-red-100 shadow-xs"
                      : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                  }`}
                >
                  <div className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                    High Print (300 DPI)
                  </div>
                  <div className="text-sm text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
                    Lossless stream cleanup while preserving print-grade images.
                  </div>
                </button>
              </div>
            </div>

            {/* Action Button */}
            {!compressedPdfUrl ? (
              <button
                onClick={compressPdf}
                disabled={isProcessing}
                className="w-full h-14 bg-red-600 hover:bg-red-700 text-white font-bold text-base sm:text-lg rounded-xl flex items-center justify-center gap-2.5 transition-all shadow-md active:scale-[0.99] disabled:opacity-50 cursor-pointer"
              >
                {isProcessing ? (
                  <>
                    <div className="h-5 w-5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                    Optimizing PDF via Ghostscript…
                  </>
                ) : (
                  "Compress PDF Document"
                )}
              </button>
            ) : (
              <div className="p-6 rounded-2xl border border-emerald-500/20 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-base font-bold text-emerald-800 dark:text-emerald-300">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    Optimized successfully ({percentSaved}% saved • {compressionMethod})
                  </div>
                  <div className="text-sm text-zinc-600 dark:text-zinc-400 font-mono">
                    {(originalSize / 1024).toFixed(1)} KB →{" "}
                    <strong className="text-zinc-900 dark:text-zinc-100 font-bold">
                      {(compressedSize / 1024).toFixed(1)} KB
                    </strong>
                  </div>
                </div>
                <button
                  onClick={downloadCompressed}
                  className="w-full h-13 bg-red-600 hover:bg-red-700 text-white font-bold text-base rounded-xl flex items-center justify-center gap-2 shadow-md transition-all active:scale-[0.99] cursor-pointer"
                >
                  <Download className="h-5 w-5" />
                  Download Compressed PDF ({(compressedSize / 1024).toFixed(1)} KB)
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
