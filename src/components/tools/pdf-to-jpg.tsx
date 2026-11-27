"use client";

import * as React from "react";
import {
  UploadCloud,
  Download,
  FileText,
  CheckCircle2,
  FileArchive,
  Sparkles,
  RotateCcw,
} from "lucide-react";
import { fetchSamplePdf, postPdfJson } from "@/lib/pdf-api-client";

interface RenderedPage {
  pageNumber: number;
  fileName: string;
  sizeBytes: number;
  dataUrl: string;
}

export function PdfToJpgTool() {
  const [file, setFile] = React.useState<File | null>(null);
  const [dpi, setDpi] = React.useState<number>(150);
  const [pages, setPages] = React.useState<RenderedPage[]>([]);
  const [zipDataUrl, setZipDataUrl] = React.useState<string | null>(null);
  const [zipFileName, setZipFileName] = React.useState<string>("pages.zip");
  const [zipSizeBytes, setZipSizeBytes] = React.useState<number>(0);
  const [isProcessing, setIsProcessing] = React.useState<boolean>(false);
  const [progress, setProgress] = React.useState<string>("");
  const [error, setError] = React.useState<string | null>(null);

  const convertFileToJpg = async (targetFile: File, targetDpi: number) => {
    setError(null);
    setIsProcessing(true);
    setProgress(`Rendering PDF pages at ${targetDpi} DPI + building ZIP archive…`);

    try {
      const fd = new FormData();
      fd.append("file", targetFile);
      fd.append("dpi", String(targetDpi));
      fd.append("quality", "92");
      fd.append("ranges", "all");

      const data = await postPdfJson<{
        pages: RenderedPage[];
        zipFileName: string;
        zipSizeBytes: number;
        zipDataUrl: string;
      }>("/api/pdf/pdf-to-jpg", fd);

      setPages(data.pages || []);
      setZipDataUrl(data.zipDataUrl || null);
      setZipFileName(data.zipFileName || "pdf-pages.zip");
      setZipSizeBytes(data.zipSizeBytes || 0);
      setProgress("");
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Failed to convert PDF pages to JPG.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileUpload = async (f: File) => {
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a valid PDF file.");
      return;
    }
    setFile(f);
    setPages([]);
    setZipDataUrl(null);
    await convertFileToJpg(f, dpi);
  };

  const handleLoadSample = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const sample = await fetchSamplePdf("slides", "theswifttools-presentation.pdf");
      await handleFileUpload(sample);
    } catch (err: any) {
      setError(err?.message || "Failed to load sample PDF.");
    }
  };

  const downloadPage = (p: RenderedPage) => {
    const a = document.createElement("a");
    a.href = p.dataUrl;
    a.download =
      p.fileName ||
      `${file?.name?.replace(/\.[^.]+$/, "") || "document"}-page-${p.pageNumber}.jpg`;
    a.click();
  };

  const downloadZip = () => {
    if (!zipDataUrl) return;
    const a = document.createElement("a");
    a.href = zipDataUrl;
    a.download = zipFileName;
    a.click();
  };

  const resetAll = () => {
    setFile(null);
    setPages([]);
    setZipDataUrl(null);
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
          onClick={() => document.getElementById("pdf-to-jpg-input")?.click()}
          className="group flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-300 dark:border-zinc-700/80 bg-zinc-50/60 dark:bg-zinc-900/40 hover:border-red-500 hover:bg-red-50/20 dark:hover:border-red-500/80 py-16 px-6 text-center cursor-pointer transition-all"
        >
          <input
            id="pdf-to-jpg-input"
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
            Convert each page of your PDF into high-resolution JPG images (150–300 DPI) with instant 1-click ZIP download.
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
          <div className="rounded-2xl border border-zinc-200/80 bg-white dark:border-zinc-800/80 dark:bg-zinc-900/60 p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-200/80 dark:border-zinc-800/80">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20 flex items-center justify-center">
                  <FileText className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100 truncate max-w-md">
                    {file.name}
                  </h3>
                  <p className="text-sm text-zinc-500">{(file.size / 1024).toFixed(1)} KB</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {[150, 200, 300].map((val) => (
                  <button
                    key={val}
                    onClick={() => {
                      setDpi(val);
                      convertFileToJpg(file, val);
                    }}
                    disabled={isProcessing}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                      dpi === val
                        ? "border-red-600 bg-red-600 text-white"
                        : "border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    }`}
                  >
                    {val} DPI
                  </button>
                ))}
                <button
                  onClick={resetAll}
                  className="text-sm font-semibold text-zinc-600 hover:text-red-600 dark:text-zinc-400 dark:hover:text-red-400 transition-colors px-3 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
              </div>
            </div>

            {isProcessing && (
              <div className="flex items-center gap-3 text-base font-medium text-zinc-700 dark:text-zinc-300 py-4">
                <div className="h-5 w-5 rounded-full border-2 border-zinc-300 border-t-red-600 animate-spin" />
                {progress}
              </div>
            )}

            {error && (
              <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm font-medium">
                {error}
              </div>
            )}

            {pages.length > 0 && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-base font-bold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    Converted {pages.length} {pages.length === 1 ? "page" : "pages"} to {dpi} DPI JPG
                  </div>
                  {zipDataUrl && (
                    <button
                      onClick={downloadZip}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm shadow-sm transition-colors cursor-pointer"
                    >
                      <FileArchive className="h-4 w-4" /> Download All as .ZIP (
                      {(zipSizeBytes / 1024).toFixed(1)} KB)
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {pages.map((p) => (
                    <div
                      key={p.pageNumber}
                      className="rounded-xl border border-zinc-200/80 bg-zinc-50/50 dark:border-zinc-800/80 dark:bg-zinc-900/40 p-3 flex flex-col justify-between hover:border-zinc-300 transition-all"
                    >
                      <div className="aspect-[3/4] rounded-lg overflow-hidden bg-white border border-zinc-200 dark:border-zinc-700 shadow-xs mb-3">
                        <img
                          src={p.dataUrl}
                          alt={`Page ${p.pageNumber}`}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="text-sm font-bold text-zinc-800 dark:text-zinc-200 block">
                            Page {p.pageNumber}
                          </span>
                          <span className="text-[11px] font-mono text-zinc-500">
                            {(p.sizeBytes / 1024).toFixed(1)} KB
                          </span>
                        </div>
                        <button
                          onClick={() => downloadPage(p)}
                          className="h-8 px-3 rounded-lg bg-red-600 text-white font-semibold text-xs hover:bg-red-700 transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" /> Save JPG
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
