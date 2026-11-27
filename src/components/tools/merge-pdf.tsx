"use client";

import * as React from "react";
import {
  UploadCloud,
  Download,
  Trash2,
  ArrowUp,
  ArrowDown,
  FileText,
  Plus,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import {
  fetchSamplePdf,
  inspectPdfPages,
  postPdfBinary,
  type InspectedPdfPage,
} from "@/lib/pdf-api-client";

interface PdfItem {
  id: string;
  file: File;
  name: string;
  size: number;
  pageCount: number;
  range: string;
}

export function MergePdfTool() {
  const [pdfFiles, setPdfFiles] = React.useState<PdfItem[]>([]);
  const [isProcessing, setIsProcessing] = React.useState<boolean>(false);
  const [mergedPdfUrl, setMergedPdfUrl] = React.useState<string | null>(null);
  const [mergedSize, setMergedSize] = React.useState<number>(0);
  const [mergedPages, setMergedPages] = React.useState<InspectedPdfPage[]>([]);
  const [error, setError] = React.useState<string | null>(null);

  const handleFiles = async (fileList: FileList | File[]) => {
    setError(null);
    setMergedPdfUrl(null);
    setMergedPages([]);

    for (const file of Array.from(fileList)) {
      if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf"))
        continue;
      try {
        const info = await inspectPdfPages(file);
        setPdfFiles((prev) => [
          ...prev,
          {
            id: Math.random().toString(36).substring(2, 9),
            file,
            name: file.name,
            size: file.size,
            pageCount: info.pageCount || 1,
            range: "all",
          },
        ]);
      } catch (err: any) {
        console.error(err);
        setError(
          `Failed to read "${file.name}". File might be password protected or corrupted.`
        );
      }
    }
  };

  const handleLoadSamples = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const f1 = await fetchSamplePdf("report", "01-theswifttools-overview.pdf");
      const f2 = await fetchSamplePdf("invoice", "02-theswifttools-financials.pdf");
      await handleFiles([f1, f2]);
    } catch (err: any) {
      setError(err?.message || "Failed to load sample PDFs.");
    }
  };

  const removeFile = (id: string) => {
    setPdfFiles((prev) => prev.filter((p) => p.id !== id));
    setMergedPdfUrl(null);
  };

  const updateRange = (id: string, range: string) => {
    setPdfFiles((prev) =>
      prev.map((p) => (p.id === id ? { ...p, range } : p))
    );
    setMergedPdfUrl(null);
  };

  const moveFile = (index: number, direction: "up" | "down") => {
    setPdfFiles((prev) => {
      const copy = [...prev];
      const target = direction === "up" ? index - 1 : index + 1;
      if (target < 0 || target >= copy.length) return prev;
      const tmp = copy[index];
      copy[index] = copy[target];
      copy[target] = tmp;
      return copy;
    });
    setMergedPdfUrl(null);
  };

  const mergeDocuments = async () => {
    if (pdfFiles.length < 2) {
      setError("Please add at least 2 PDF files to merge.");
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      const fd = new FormData();
      pdfFiles.forEach((item) => fd.append("files", item.file));
      fd.append(
        "ranges",
        JSON.stringify(pdfFiles.map((item) => item.range || "all"))
      );

      const { blob } = await postPdfBinary("/api/pdf/merge", fd);
      setMergedPdfUrl(URL.createObjectURL(blob));
      setMergedSize(blob.size);

      try {
        const info = await inspectPdfPages(blob, "merged-document.pdf");
        setMergedPages(info.pages || []);
      } catch {
        // Optional preview
      }
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Failed to merge PDF files.");
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadMerged = () => {
    if (!mergedPdfUrl) return;
    const a = document.createElement("a");
    a.href = mergedPdfUrl;
    a.download = "merged-document.pdf";
    a.click();
  };

  const totalPages = pdfFiles.reduce((acc, cur) => acc + cur.pageCount, 0);

  return (
    <div className="w-full space-y-6">
      {/* Upload area */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files) handleFiles(e.dataTransfer.files);
        }}
        onClick={() => document.getElementById("merge-pdf-input")?.click()}
        className="group flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-300 dark:border-zinc-700/80 bg-zinc-50/60 dark:bg-zinc-900/40 hover:border-red-500 hover:bg-red-50/20 dark:hover:border-red-500/80 py-16 px-6 text-center cursor-pointer transition-all"
      >
        <input
          id="merge-pdf-input"
          type="file"
          accept="application/pdf,.pdf"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files) handleFiles(e.target.files);
          }}
        />
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400 shadow-xs mb-5 group-hover:scale-105 transition-transform">
          <UploadCloud className="h-8 w-8" />
        </div>
        <h3 className="text-xl sm:text-2xl font-bold text-zinc-950 dark:text-zinc-50">
          Select PDF files
        </h3>
        <p className="mt-2 text-base text-zinc-600 dark:text-zinc-400 max-w-md">
          Select 2 or more PDF documents. Reorder them, optionally filter page ranges per file, and merge into a single PDF.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <span className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-red-600 text-white font-bold text-base shadow-md group-hover:bg-red-700 transition-colors">
            Choose PDF Files
          </span>
          <button
            type="button"
            onClick={handleLoadSamples}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-red-500 text-zinc-800 dark:text-zinc-200 font-bold text-sm shadow-2xs transition-colors cursor-pointer"
          >
            <Sparkles className="h-4 w-4 text-red-600" />
            Load 2 Sample PDFs
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm font-medium">
          {error}
        </div>
      )}

      {pdfFiles.length > 0 && (
        <div className="space-y-5">
          <div className="flex items-center justify-between text-base font-bold text-zinc-800 dark:text-zinc-200">
            <span>
              <strong>{pdfFiles.length}</strong> files ({totalPages} total pages)
            </span>
            <button
              onClick={() => {
                setPdfFiles([]);
                setMergedPdfUrl(null);
                setMergedPages([]);
              }}
              className="text-sm font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
            >
              Clear all
            </button>
          </div>

          {/* Files List */}
          <div className="space-y-3">
            {pdfFiles.map((file, idx) => (
              <div
                key={file.id}
                className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border border-zinc-200/80 bg-white dark:border-zinc-800/80 dark:bg-zinc-900/60 shadow-sm"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="h-11 w-11 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20 flex items-center justify-center shrink-0">
                    <FileText className="h-6 w-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-base font-bold text-zinc-900 dark:text-zinc-100 truncate">
                      {idx + 1}. {file.name}
                    </div>
                    <div className="text-sm text-zinc-500">
                      {file.pageCount} {file.pageCount === 1 ? "page" : "pages"} •{" "}
                      {(file.size / 1024).toFixed(1)} KB
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-zinc-500">Pages:</span>
                    <input
                      type="text"
                      value={file.range}
                      onChange={(e) => updateRange(file.id, e.target.value)}
                      placeholder="all or 1-3"
                      className="w-24 h-8 px-2.5 text-xs font-mono rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                  <button
                    onClick={() => moveFile(idx, "up")}
                    disabled={idx === 0}
                    className="p-2 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 disabled:opacity-30 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                    title="Move up"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => moveFile(idx, "down")}
                    disabled={idx === pdfFiles.length - 1}
                    className="p-2 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 disabled:opacity-30 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                    title="Move down"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => removeFile(file.id)}
                    className="p-2 rounded-lg text-zinc-400 hover:text-red-600 transition-colors hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                    title="Remove"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div
            onClick={() => document.getElementById("merge-pdf-input")?.click()}
            className="flex items-center justify-center gap-2 py-3.5 rounded-xl border-2 border-dashed border-zinc-300 dark:border-zinc-700 hover:border-red-500 text-sm font-bold text-zinc-700 dark:text-zinc-300 hover:text-red-600 cursor-pointer transition-colors"
          >
            <Plus className="h-5 w-5" /> Add More PDF Files
          </div>

          {/* Merge button */}
          {!mergedPdfUrl ? (
            <button
              onClick={mergeDocuments}
              disabled={isProcessing || pdfFiles.length < 2}
              className="w-full h-14 bg-red-600 hover:bg-red-700 text-white font-bold text-base sm:text-lg rounded-xl flex items-center justify-center gap-2.5 transition-all shadow-md active:scale-[0.99] disabled:opacity-50 cursor-pointer"
            >
              {isProcessing ? (
                <>
                  <div className="h-5 w-5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                  Merging PDFs…
                </>
              ) : (
                `Merge ${pdfFiles.length} PDF Documents`
              )}
            </button>
          ) : (
            <div className="p-6 rounded-2xl border border-emerald-500/20 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-4">
              <div className="flex items-center gap-2 text-base font-bold text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                Successfully merged into single PDF ({(mergedSize / 1024).toFixed(1)} KB •{" "}
                {mergedPages.length || totalPages} pages)
              </div>

              {mergedPages.length > 0 && (
                <div className="flex gap-3 overflow-x-auto pb-2">
                  {mergedPages.map((p) => (
                    <div
                      key={p.pageNumber}
                      className="w-24 shrink-0 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-1.5 text-center"
                    >
                      {p.thumbnailDataUrl && (
                        <img
                          src={p.thumbnailDataUrl}
                          alt={`Merged Page ${p.pageNumber}`}
                          className="w-full aspect-[3/4] object-contain rounded mb-1"
                        />
                      )}
                      <span className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400">
                        Page {p.pageNumber}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <button
                onClick={downloadMerged}
                className="w-full h-13 bg-red-600 hover:bg-red-700 text-white font-bold text-base rounded-xl flex items-center justify-center gap-2 shadow-md transition-all active:scale-[0.99] cursor-pointer"
              >
                <Download className="h-5 w-5" />
                Download Merged PDF ({(mergedSize / 1024).toFixed(1)} KB)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
