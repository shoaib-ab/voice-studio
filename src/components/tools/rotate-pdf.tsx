"use client";

import * as React from "react";
import {
  UploadCloud,
  Download,
  RotateCcw,
  RotateCw,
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

export function RotatePdfTool() {
  const [file, setFile] = React.useState<File | null>(null);
  const [pageCount, setPageCount] = React.useState<number>(0);
  const [pages, setPages] = React.useState<InspectedPdfPage[]>([]);
  const [pageRotations, setPageRotations] = React.useState<Record<number, number>>({});
  const [isProcessing, setIsProcessing] = React.useState<boolean>(false);
  const [rotatedPdfUrl, setRotatedPdfUrl] = React.useState<string | null>(null);
  const [rotatedSize, setRotatedSize] = React.useState<number>(0);
  const [error, setError] = React.useState<string | null>(null);

  const handleFileUpload = async (f: File) => {
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a valid PDF file.");
      return;
    }
    setError(null);
    setFile(f);
    setRotatedPdfUrl(null);
    setPageRotations({});
    setPages([]);

    try {
      const info = await inspectPdfPages(f);
      setPageCount(info.pageCount || 1);
      setPages(info.pages || []);
    } catch (err: any) {
      console.error(err);
      setError("Failed to open PDF. Ensure file is not corrupted.");
    }
  };

  const handleLoadSample = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const sample = await fetchSamplePdf("report", "theswifttools-rotate.pdf");
      await handleFileUpload(sample);
    } catch (err: any) {
      setError(err?.message || "Failed to load sample PDF.");
    }
  };

  const rotateAllPages = (delta: number) => {
    setPageRotations((prev) => {
      const next: Record<number, number> = {};
      for (let i = 1; i <= pageCount; i++) {
        next[i] = ((prev[i] || 0) + delta + 360) % 360;
      }
      return next;
    });
    setRotatedPdfUrl(null);
  };

  const rotateSinglePage = (pageNo: number, delta = 90) => {
    setPageRotations((prev) => ({
      ...prev,
      [pageNo]: ((prev[pageNo] || 0) + delta + 360) % 360,
    }));
    setRotatedPdfUrl(null);
  };

  const rotatePdf = async () => {
    if (!file || pageCount === 0) return;
    setError(null);
    setIsProcessing(true);

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("angle", "0");
      fd.append("pageRotations", JSON.stringify(pageRotations));

      const { blob } = await postPdfBinary("/api/pdf/rotate", fd);
      setRotatedPdfUrl(URL.createObjectURL(blob));
      setRotatedSize(blob.size);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "An error occurred while rotating the PDF.");
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadRotated = () => {
    if (!rotatedPdfUrl) return;
    const a = document.createElement("a");
    a.href = rotatedPdfUrl;
    a.download = `rotated-${file?.name || "document.pdf"}`;
    a.click();
  };

  const resetAll = () => {
    setFile(null);
    setPageCount(0);
    setPages([]);
    setPageRotations({});
    setRotatedPdfUrl(null);
    setError(null);
  };

  return (
    <div className="w-full space-y-6">
      {!file ? (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files?.[0]) handleFileUpload(e.dataTransfer.files[0]);
          }}
          onClick={() => document.getElementById("rotate-pdf-input")?.click()}
          className="group flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-300 dark:border-zinc-700/80 bg-zinc-50/60 dark:bg-zinc-900/40 hover:border-red-500 hover:bg-red-50/20 dark:hover:border-red-500/80 py-16 px-6 text-center cursor-pointer transition-all"
        >
          <input
            id="rotate-pdf-input"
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
            Rotate individual pages or all pages clockwise or counter-clockwise (90°, 180°, 270°) with live visual preview.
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
                    {pageCount} total pages • {(file.size / 1024).toFixed(1)} KB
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

            {/* Global Rotation Buttons */}
            <div className="space-y-3">
              <label className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                Rotate All Pages (or click individual pages below)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  onClick={() => rotateAllPages(90)}
                  className="h-12 rounded-xl text-sm font-bold border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-red-500 hover:bg-red-50/40 dark:hover:bg-red-950/30 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <RotateCw className="h-4 w-4 text-red-600" />
                  Rotate All +90° CW
                </button>
                <button
                  onClick={() => rotateAllPages(180)}
                  className="h-12 rounded-xl text-sm font-bold border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-red-500 hover:bg-red-50/40 dark:hover:bg-red-950/30 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <RotateCw className="h-4 w-4 text-red-600" />
                  Flip All 180°
                </button>
                <button
                  onClick={() => rotateAllPages(270)}
                  className="h-12 rounded-xl text-sm font-bold border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-red-500 hover:bg-red-50/40 dark:hover:bg-red-950/30 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4 text-red-600" />
                  Rotate All -90° CCW
                </button>
              </div>
            </div>

            {/* Interactive Page Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40">
              {Array.from({ length: pageCount }, (_, i) => i + 1).map((pNo) => {
                const rot = pageRotations[pNo] || 0;
                const thumb = pages.find((pg) => pg.pageNumber === pNo)?.thumbnailDataUrl;
                return (
                  <div
                    key={pNo}
                    onClick={() => rotateSinglePage(pNo, 90)}
                    className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-red-500 cursor-pointer flex flex-col items-center justify-between transition-all shadow-2xs"
                  >
                    <div className="w-full aspect-square flex items-center justify-center overflow-hidden bg-zinc-50 dark:bg-zinc-950 rounded-lg mb-2 p-2">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={`Page ${pNo}`}
                          style={{ transform: `rotate(${rot}deg)` }}
                          className="max-h-full max-w-full object-contain transition-transform duration-300 shadow-xs"
                        />
                      ) : (
                        <span
                          style={{ transform: `rotate(${rot}deg)` }}
                          className="text-sm font-bold transition-transform duration-300"
                        >
                          Page {pNo}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between w-full text-xs font-bold">
                      <span>Page {pNo}</span>
                      <span className="px-2 py-0.5 rounded bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 font-mono">
                        +{rot}°
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Action Button */}
            {!rotatedPdfUrl ? (
              <button
                onClick={rotatePdf}
                disabled={isProcessing}
                className="w-full h-14 bg-red-600 hover:bg-red-700 text-white font-bold text-base sm:text-lg rounded-xl flex items-center justify-center gap-2.5 transition-all shadow-md active:scale-[0.99] disabled:opacity-50 cursor-pointer"
              >
                {isProcessing ? (
                  <>
                    <div className="h-5 w-5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                    Applying Rotation…
                  </>
                ) : (
                  "Apply Rotation & Save PDF"
                )}
              </button>
            ) : (
              <div className="p-6 rounded-2xl border border-emerald-500/20 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-4">
                <div className="flex items-center gap-2 text-base font-bold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  PDF rotated successfully ({(rotatedSize / 1024).toFixed(1)} KB)
                </div>
                <button
                  onClick={downloadRotated}
                  className="w-full h-13 bg-red-600 hover:bg-red-700 text-white font-bold text-base rounded-xl flex items-center justify-center gap-2 shadow-md transition-all active:scale-[0.99] cursor-pointer"
                >
                  <Download className="h-5 w-5" />
                  Download Rotated PDF
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
