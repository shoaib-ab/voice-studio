"use client";

import * as React from "react";
import {
  UploadCloud,
  Download,
  RotateCcw,
  FileText,
  CheckCircle2,
  FileArchive,
  Sparkles,
} from "lucide-react";
import {
  fetchSamplePdf,
  inspectPdfPages,
  postPdfJson,
  type InspectedPdfPage,
} from "@/lib/pdf-api-client";

export function SplitPdfTool() {
  const [file, setFile] = React.useState<File | null>(null);
  const [pageCount, setPageCount] = React.useState<number>(0);
  const [pages, setPages] = React.useState<InspectedPdfPage[]>([]);
  const [mode, setMode] = React.useState<"select" | "range">("select");
  const [outputMode, setOutputMode] = React.useState<"merged_pdf" | "separate_zip">(
    "merged_pdf"
  );
  const [rangeInput, setRangeInput] = React.useState<string>("1-2");
  const [selectedPages, setSelectedPages] = React.useState<number[]>([]);
  const [isProcessing, setIsProcessing] = React.useState<boolean>(false);
  const [resultDataUrl, setResultDataUrl] = React.useState<string | null>(null);
  const [resultFileName, setResultFileName] = React.useState<string>("split.pdf");
  const [extractedSize, setExtractedSize] = React.useState<number>(0);
  const [extractedPageCount, setExtractedPageCount] = React.useState<number>(0);
  const [error, setError] = React.useState<string | null>(null);

  const handleFileUpload = async (f: File) => {
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a valid PDF file.");
      return;
    }
    setError(null);
    setFile(f);
    setResultDataUrl(null);
    setPages([]);

    try {
      const info = await inspectPdfPages(f);
      const count = info.pageCount || 1;
      setPageCount(count);
      setPages(info.pages || []);
      setRangeInput(`1-${Math.min(count, 2)}`);
      setSelectedPages(Array.from({ length: Math.min(count, 2) }, (_, i) => i + 1));
    } catch (err: any) {
      console.error(err);
      setError("Failed to open PDF. Ensure file is not corrupted or password-protected.");
    }
  };

  const handleLoadSample = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const sample = await fetchSamplePdf("report", "theswifttools-4pages.pdf");
      await handleFileUpload(sample);
    } catch (err: any) {
      setError(err?.message || "Failed to load sample PDF.");
    }
  };

  const splitPdf = async () => {
    if (!file || pageCount === 0) return;
    setError(null);
    setIsProcessing(true);

    try {
      const effectiveRange =
        mode === "range"
          ? rangeInput.trim()
          : selectedPages.sort((a, b) => a - b).join(", ");

      if (!effectiveRange) {
        setError("Please select at least one valid page to extract.");
        setIsProcessing(false);
        return;
      }

      const fd = new FormData();
      fd.append("file", file);
      fd.append("ranges", effectiveRange);
      fd.append("mode", outputMode);
      fd.append("outputMode", outputMode === "separate_zip" ? "zip" : "single");
      fd.append("bundle", "1");

      const res = await postPdfJson<{
        mode: "merged_pdf" | "separate_zip";
        extractedPages: number[];
        fileName?: string;
        sizeBytes?: number;
        pdfDataUrl?: string;
        pdfBase64?: string;
        zipFileName?: string;
        zipSizeBytes?: number;
        zipDataUrl?: string;
        zipBase64?: string;
      }>("/api/pdf/split", fd);

      const zipUrl = res.zipDataUrl || (res.zipBase64 ? `data:application/zip;base64,${res.zipBase64}` : null);
      const pdfUrl = res.pdfDataUrl || (res.pdfBase64 ? `data:application/pdf;base64,${res.pdfBase64}` : null);

      if (res.mode === "separate_zip" && zipUrl) {
        setResultDataUrl(zipUrl);
        setResultFileName(res.zipFileName || "split-pages.zip");
        setExtractedSize(res.zipSizeBytes || 0);
      } else if (pdfUrl) {
        setResultDataUrl(pdfUrl);
        setResultFileName(res.fileName || `split-${file.name}`);
        setExtractedSize(res.sizeBytes || 0);
      }
      setExtractedPageCount(res.extractedPages?.length || 1);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "An error occurred while splitting the PDF.");
    } finally {
      setIsProcessing(false);
    }
  };

  const togglePageSelect = (pageNo: number) => {
    setSelectedPages((prev) =>
      prev.includes(pageNo) ? prev.filter((p) => p !== pageNo) : [...prev, pageNo]
    );
    setResultDataUrl(null);
  };

  const downloadExtracted = () => {
    if (!resultDataUrl) return;
    const a = document.createElement("a");
    a.href = resultDataUrl;
    a.download = resultFileName;
    a.click();
  };

  const resetAll = () => {
    setFile(null);
    setPageCount(0);
    setPages([]);
    setResultDataUrl(null);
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
          onClick={() => document.getElementById("split-pdf-input")?.click()}
          className="group flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-300 dark:border-zinc-700/80 bg-zinc-50/60 dark:bg-zinc-900/40 hover:border-red-500 hover:bg-red-50/20 dark:hover:border-red-500/80 py-16 px-6 text-center cursor-pointer transition-all"
        >
          <input
            id="split-pdf-input"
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
            Click visual page thumbnails or enter page ranges (e.g. 1-3, 5) to extract into 1 PDF or separate PDFs (.ZIP).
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
              Try 4-Page Sample PDF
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

            {/* Mode & Output Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                <button
                  onClick={() => setMode("select")}
                  className={`h-10 px-4 rounded-xl text-sm font-bold border transition-all cursor-pointer ${
                    mode === "select"
                      ? "border-red-600 bg-red-600 text-white shadow-xs"
                      : "border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  }`}
                >
                  Visual Page Picker
                </button>
                <button
                  onClick={() => setMode("range")}
                  className={`h-10 px-4 rounded-xl text-sm font-bold border transition-all cursor-pointer ${
                    mode === "range"
                      ? "border-red-600 bg-red-600 text-white shadow-xs"
                      : "border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  }`}
                >
                  By Page Range
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setOutputMode("merged_pdf");
                    setResultDataUrl(null);
                  }}
                  className={`h-10 px-4 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    outputMode === "merged_pdf"
                      ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                      : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  1 Combined PDF
                </button>
                <button
                  onClick={() => {
                    setOutputMode("separate_zip");
                    setResultDataUrl(null);
                  }}
                  className={`h-10 px-4 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    outputMode === "separate_zip"
                      ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                      : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  Separate PDFs (.ZIP)
                </button>
              </div>
            </div>

            {mode === "range" ? (
              <div className="space-y-2">
                <label className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                  Enter page range to extract:
                </label>
                <input
                  type="text"
                  value={rangeInput}
                  onChange={(e) => {
                    setRangeInput(e.target.value);
                    setResultDataUrl(null);
                  }}
                  placeholder="e.g. 1-3, 5, 8-12"
                  className="w-full h-11 px-4 text-sm font-medium rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-red-500"
                />
                <p className="text-sm text-zinc-500 mt-1">
                  Example format: <code>1-3, 5</code> (Max pages: {pageCount})
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  <span>Click pages to include in extracted output ({selectedPages.length} selected):</span>
                  <button
                    onClick={() =>
                      setSelectedPages(
                        selectedPages.length === pageCount
                          ? []
                          : Array.from({ length: pageCount }, (_, i) => i + 1)
                      )
                    }
                    className="text-sm font-bold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                  >
                    {selectedPages.length === pageCount ? "Deselect All" : "Select All"}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-h-96 overflow-y-auto p-3 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50/50 dark:bg-zinc-950/40">
                  {Array.from({ length: pageCount }, (_, i) => i + 1).map((pNo) => {
                    const isSelected = selectedPages.includes(pNo);
                    const thumb = pages.find((pg) => pg.pageNumber === pNo)?.thumbnailDataUrl;
                    return (
                      <button
                        key={pNo}
                        type="button"
                        onClick={() => togglePageSelect(pNo)}
                        className={`p-2.5 rounded-xl border-2 text-center transition-all cursor-pointer flex flex-col items-center ${
                          isSelected
                            ? "border-red-600 bg-red-50/60 dark:bg-red-950/40 shadow-sm"
                            : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 opacity-70 hover:opacity-100"
                        }`}
                      >
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={`Page ${pNo}`}
                            className="w-full aspect-[3/4] object-contain rounded bg-white border border-zinc-200 dark:border-zinc-700 mb-2"
                          />
                        ) : (
                          <div className="w-full aspect-[3/4] rounded bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center mb-2 text-sm font-bold">
                            Page {pNo}
                          </div>
                        )}
                        <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                          Page {pNo} {isSelected ? "✓" : ""}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Action Button */}
            {!resultDataUrl ? (
              <button
                onClick={splitPdf}
                disabled={isProcessing}
                className="w-full h-14 bg-red-600 hover:bg-red-700 text-white font-bold text-base sm:text-lg rounded-xl flex items-center justify-center gap-2.5 transition-all shadow-md active:scale-[0.99] disabled:opacity-50 cursor-pointer"
              >
                {isProcessing ? (
                  <>
                    <div className="h-5 w-5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                    Extracting Pages…
                  </>
                ) : outputMode === "separate_zip" ? (
                  "Split into Separate PDFs (.ZIP)"
                ) : (
                  "Extract Selected Pages to PDF"
                )}
              </button>
            ) : (
              <div className="p-6 rounded-2xl border border-emerald-500/20 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-base font-bold text-emerald-800 dark:text-emerald-300">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    Extracted {extractedPageCount}{" "}
                    {extractedPageCount === 1 ? "page" : "pages"} (
                    {(extractedSize / 1024).toFixed(1)} KB)
                  </div>
                </div>
                <button
                  onClick={downloadExtracted}
                  className="w-full h-13 bg-red-600 hover:bg-red-700 text-white font-bold text-base rounded-xl flex items-center justify-center gap-2 shadow-md transition-all active:scale-[0.99] cursor-pointer"
                >
                  {outputMode === "separate_zip" ? (
                    <FileArchive className="h-5 w-5" />
                  ) : (
                    <Download className="h-5 w-5" />
                  )}
                  Download {resultFileName}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
