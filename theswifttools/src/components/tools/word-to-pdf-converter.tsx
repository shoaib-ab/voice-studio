"use client";

import * as React from "react";
import {
  FileText,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Download,
  RotateCcw,
  Sparkles,
  Eye,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  fetchSampleDocx,
  inspectPdfPages,
  postPdfBinary,
  type InspectedPdfPage,
} from "@/lib/pdf-api-client";

type StepStatus = "idle" | "reading" | "converting" | "ready" | "error";

export function WordToPdfConverter() {
  const [file, setFile] = React.useState<File | null>(null);
  const [status, setStatus] = React.useState<StepStatus>("idle");
  const [progress, setProgress] = React.useState(0);
  const [statusText, setStatusText] = React.useState("");
  const [pdfBlobUrl, setPdfBlobUrl] = React.useState<string | null>(null);
  const [pdfSize, setPdfSize] = React.useState<number>(0);
  const [conversionEngine, setConversionEngine] = React.useState<string>(
    "LibreOffice Writer 1:1 Native"
  );
  const [previewPages, setPreviewPages] = React.useState<InspectedPdfPage[]>([]);
  const [zoomPercent, setZoomPercent] = React.useState<number>(100);
  const [isDragOver, setIsDragOver] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };
  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processSelectedFile(e.dataTransfer.files[0]);
    }
  };
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processSelectedFile(e.target.files[0]);
    }
  };

  const processSelectedFile = async (selectedFile: File) => {
    const lower = selectedFile.name.toLowerCase();
    if (!lower.endsWith(".docx") && !lower.endsWith(".doc")) {
      setErrorMessage("Please upload a valid .docx or .doc file.");
      return;
    }
    setErrorMessage(null);
    setFile(selectedFile);
    setPreviewPages([]);
    setStatus("reading");
    setProgress(25);
    setStatusText("Uploading document to 1:1 LibreOffice Writer engine...");

    try {
      const fd = new FormData();
      fd.append("file", selectedFile);

      setProgress(55);
      setStatus("converting");
      setStatusText(
        "Converting with Native LibreOffice Writer (preserving exact layout, tables, colors & fonts)..."
      );

      const { blob, headers } = await postPdfBinary("/api/pdf/word-to-pdf", fd);
      const engineHdr = headers.get("x-conversion-engine") || "libreoffice-writer-native-1to1";
      setConversionEngine(
        engineHdr.includes("libreoffice")
          ? "LibreOffice Writer 1:1 Native"
          : "Vector Layout Renderer"
      );

      const url = URL.createObjectURL(blob);
      setPdfBlobUrl(url);
      setPdfSize(blob.size);
      setProgress(85);
      setStatusText("Rendering high-DPI page previews...");

      try {
        const inspected = await inspectPdfPages(
          blob,
          selectedFile.name.replace(/\.[^.]+$/, "") + ".pdf"
        );
        setPreviewPages(inspected.pages || []);
      } catch {
        // Preview thumbnails optional
      }

      setProgress(100);
      setStatus("ready");
      setStatusText("1:1 Word to PDF conversion complete! Ready for download.");
    } catch (err: any) {
      console.error(err);
      setStatus("error");
      setErrorMessage(
        err?.message || "Failed to convert Word document. Please try again."
      );
    }
  };

  const handleLoadSample = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      setErrorMessage(null);
      const sample = await fetchSampleDocx("TheSwiftTools_Enterprise_Proposal.docx");
      await processSelectedFile(sample);
    } catch (err: any) {
      setErrorMessage(err?.message || "Could not load sample Word file.");
    }
  };

  const handleDownload = () => {
    if (!pdfBlobUrl || !file) return;
    const a = document.createElement("a");
    a.href = pdfBlobUrl;
    a.download = (file ? file.name.replace(/\.[^.]+$/, "") : "document") + ".pdf";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleReset = () => {
    setFile(null);
    setStatus("idle");
    setProgress(0);
    setStatusText("");
    setPdfBlobUrl(null);
    setPdfSize(0);
    setPreviewPages([]);
    setErrorMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="w-full space-y-6">
      <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 dark:border-zinc-800/80 dark:bg-zinc-900/60 shadow-sm">
        {status === "idle" ? (
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={
              "group flex flex-col items-center justify-center rounded-2xl border-2 border-dashed py-16 px-6 text-center cursor-pointer transition-all " +
              (isDragOver
                ? "border-red-500 bg-red-50/50 dark:border-red-500 dark:bg-red-950/20"
                : "border-zinc-300 hover:border-red-400 bg-zinc-50/50 dark:border-zinc-700/80 dark:bg-zinc-950/40")
            }
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".docx,.doc"
              className="hidden"
            />
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400 group-hover:scale-105 transition-transform shadow-sm">
              <UploadCloud className="h-8 w-8" />
            </div>
            <h3 className="mt-4 text-xl sm:text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              Drop your Word document here, or{" "}
              <span className="text-red-600 dark:text-red-400 underline underline-offset-4">
                browse files
              </span>
            </h3>
            <p className="mt-2 text-base text-zinc-600 dark:text-zinc-400">
              1:1 Native LibreOffice Writer • Preserves exact tables, multi-column resumes, colors &amp; fonts
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <span className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-red-600 text-white font-bold text-base shadow-sm pointer-events-none">
                Select Word File (.DOCX)
              </span>
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-red-500 text-zinc-800 dark:text-zinc-200 font-bold text-sm shadow-2xs transition-colors cursor-pointer"
              >
                <Sparkles className="h-4 w-4 text-red-600" />
                Try Sample Word Document
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between p-5 rounded-2xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950/60">
              <div className="flex items-center gap-3.5 truncate">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400 border border-red-200 dark:border-red-800/50">
                  <FileText className="h-6 w-6" />
                </div>
                <div className="truncate text-left">
                  <div className="text-base font-bold text-zinc-900 dark:text-zinc-100 truncate">
                    {file?.name}
                  </div>
                  <div className="text-sm font-medium text-zinc-500 dark:text-zinc-400 font-mono">
                    {file ? (file.size / 1024).toFixed(1) : 0} KB
                    {pdfSize > 0 ? ` → ${(pdfSize / 1024).toFixed(1)} KB PDF` : ""} •{" "}
                    {conversionEngine}
                  </div>
                </div>
              </div>
              <button
                onClick={handleReset}
                className="text-sm font-semibold text-zinc-500 hover:text-red-600 dark:hover:text-red-400 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" /> Reset
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
                  {status === "ready" ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  ) : (
                    <Sparkles className="h-5 w-5 text-red-500 animate-spin" />
                  )}
                  {statusText}
                </span>
                <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
                  {progress}%
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-red-600 transition-all duration-300 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {status === "ready" && (
              <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
                <button
                  onClick={handleDownload}
                  className="w-full sm:w-auto flex-1 h-14 bg-red-600 hover:bg-red-700 text-white font-bold gap-2 shadow-md hover:shadow-lg rounded-xl flex items-center justify-center text-base sm:text-lg transition-all cursor-pointer"
                >
                  <Download className="h-5 w-5" /> Download Converted PDF (
                  {(pdfSize / 1024).toFixed(1)} KB)
                </button>
                <button
                  onClick={handleReset}
                  className="w-full sm:w-auto h-14 px-6 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 font-semibold rounded-xl text-base transition-colors cursor-pointer"
                >
                  Convert Another File
                </button>
              </div>
            )}
          </div>
        )}

        {errorMessage && (
          <div className="mt-4 flex items-center gap-2.5 p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400 text-xs">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {status === "ready" && previewPages.length > 0 && (
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 dark:border-zinc-800/80 dark:bg-zinc-900/60 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-red-600" />
              <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 uppercase tracking-wider">
                1:1 Document Preview ({previewPages.length}{" "}
                {previewPages.length === 1 ? "Page" : "Pages"})
              </h4>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoomPercent((z) => Math.max(60, z - 20))}
                className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="text-xs font-mono font-bold px-2 text-zinc-700 dark:text-zinc-300">
                {zoomPercent}%
              </span>
              <button
                type="button"
                onClick={() => setZoomPercent((z) => Math.min(160, z + 20))}
                className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-y-auto bg-zinc-100 dark:bg-zinc-950 p-4 max-h-[680px] space-y-6 flex flex-col items-center">
            {previewPages.map((p) => (
              <div
                key={p.pageNumber}
                style={{ width: `${Math.min(100, zoomPercent)}%`, maxWidth: `${(p.width || 595) * (zoomPercent / 100)}px` }}
                className="bg-white rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-800 overflow-hidden transition-all"
              >
                {p.thumbnailDataUrl ? (
                  <img
                    src={p.thumbnailDataUrl}
                    alt={`Page ${p.pageNumber}`}
                    className="w-full h-auto block"
                  />
                ) : (
                  <div className="p-12 text-center text-sm text-zinc-500">
                    Page {p.pageNumber}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
