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
  Table2,
  Eye,
  Plus,
  Trash2,
  Copy,
  Check,
  FileSpreadsheet,
  ZoomIn,
  ZoomOut,
  RefreshCw,
  Type,
  ListChecks,
} from "lucide-react";
import {
  fetchSamplePdf,
  postPdfJson,
  postPdfRebuildDocx,
  type PdfToWordResponse,
  type PdfToWordTableItem,
  type PdfToWordParagraphItem,
} from "@/lib/pdf-api-client";

type StepStatus = "idle" | "reading" | "converting" | "ready" | "error";
type ActiveTab = "tables" | "paragraphs" | "preview";

const WORD_FONT_OPTIONS: Array<{
  id: string;
  label: string;
  note: string;
  cssStack: string;
}> = [
  {
    id: "Calibri",
    label: "Calibri",
    note: "Word Standard",
    cssStack: 'Calibri, "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  {
    id: "Arial",
    label: "Arial",
    note: "Clean Sans",
    cssStack: 'Arial, "Helvetica Neue", Helvetica, sans-serif',
  },
  {
    id: "Inter",
    label: "Inter",
    note: "Modern UI",
    cssStack: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  {
    id: "Times New Roman",
    label: "Times New Roman",
    note: "Formal Serif",
    cssStack: '"Times New Roman", Georgia, Cambria, serif',
  },
  {
    id: "auto",
    label: "Auto-Match PDF",
    note: "Normalized",
    cssStack: "var(--token-font-body)",
  },
];

function base64ToBlobUrl(b64: string, mimeType: string): string {
  const byteChars = atob(b64);
  const byteNumbers = new Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i++) {
    byteNumbers[i] = byteChars.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  const blob = new Blob([byteArray], { type: mimeType });
  return URL.createObjectURL(blob);
}

export function PdfToWordConverter() {
  const [file, setFile] = React.useState<File | null>(null);
  const [pageRanges, setPageRanges] = React.useState<string>("all");
  const [selectedFont, setSelectedFont] = React.useState<string>("Calibri");
  const [resolvedDocxFont, setResolvedDocxFont] = React.useState<string>("Calibri");
  const [status, setStatus] = React.useState<StepStatus>("idle");
  const [progress, setProgress] = React.useState<number>(0);
  const [statusText, setStatusText] = React.useState<string>("");
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isDragOver, setIsDragOver] = React.useState<boolean>(false);

  // Converted output state
  const [docxBase64, setDocxBase64] = React.useState<string>("");
  const [docxBlobUrl, setDocxBlobUrl] = React.useState<string | null>(null);
  const [docxFileName, setDocxFileName] = React.useState<string>("document-editable.docx");
  const [docxSize, setDocxSize] = React.useState<number>(0);
  const [pageCount, setPageCount] = React.useState<number>(0);
  const [engineName, setEngineName] = React.useState<string>(
    "Artifex pdf2docx (1:1 Vector Table & Layout Engine)"
  );

  // Editable tables & paragraphs state
  const [tables, setTables] = React.useState<PdfToWordTableItem[]>([]);
  const [paragraphs, setParagraphs] = React.useState<PdfToWordParagraphItem[]>([]);
  const [previewPages, setPreviewPages] = React.useState<
    Array<{ pageNumber: number; dataUrl: string }>
  >([]);
  const [activeTab, setActiveTab] = React.useState<ActiveTab>("tables");
  const [hasUnsavedEdits, setHasUnsavedEdits] = React.useState<boolean>(false);
  const [isRebuilding, setIsRebuilding] = React.useState<boolean>(false);
  const [copiedTableId, setCopiedTableId] = React.useState<string | null>(null);
  const [copiedAllText, setCopiedAllText] = React.useState<boolean>(false);
  const [zoomPercent, setZoomPercent] = React.useState<number>(100);

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const activeFontConfig =
    WORD_FONT_OPTIONS.find((f) => f.id === selectedFont) || WORD_FONT_OPTIONS[0];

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

  const processSelectedFile = async (
    selectedFile: File,
    customRanges?: string,
    customFont?: string
  ) => {
    const lower = selectedFile.name.toLowerCase();
    if (!lower.endsWith(".pdf") && selectedFile.type !== "application/pdf") {
      setErrorMessage("Please upload a valid .pdf document.");
      return;
    }

    const fontToUse = customFont ?? selectedFont;
    setErrorMessage(null);
    setFile(selectedFile);
    setHasUnsavedEdits(false);
    setStatus("reading");
    setProgress(25);
    setStatusText("Analyzing PDF vector borders, tables, headings, and font metrics...");

    try {
      const fd = new FormData();
      fd.append("file", selectedFile);
      fd.append("ranges", customRanges ?? pageRanges);
      fd.append("fontFamily", fontToUse);

      setProgress(55);
      setStatus("converting");
      setStatusText(
        "Running Artifex pdf2docx engine — reconstructing editable Word layout & normalizing fonts..."
      );

      const res = await postPdfJson<PdfToWordResponse>("/api/pdf/pdf-to-word", fd);

      const url = base64ToBlobUrl(
        res.docxBase64,
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      );

      const extractedTables = res.tables || [];
      const extractedParas = res.paragraphs || [];
      const finalFont = res.fontFamily || (fontToUse === "auto" ? "Calibri" : fontToUse);

      setDocxBase64(res.docxBase64);
      setDocxBlobUrl(url);
      setDocxFileName(res.fileName || "converted-editable.docx");
      setDocxSize(res.sizeBytes || 0);
      setPageCount(res.pageCount || 1);
      setEngineName(res.engine || "Artifex pdf2docx (1:1 Vector Table & Layout Engine)");
      setResolvedDocxFont(finalFont);
      setTables(extractedTables);
      setParagraphs(extractedParas);
      setPreviewPages(res.previewPages || []);
      setActiveTab(extractedTables.length > 0 ? "tables" : "paragraphs");

      setProgress(100);
      setStatus("ready");

      const convertedPg = res.convertedPagesCount || res.pageCount || 1;
      if (extractedTables.length > 0) {
        setStatusText(
          `Converted ${convertedPg} ${convertedPg === 1 ? "page" : "pages"} into editable Word (.DOCX) with ${extractedTables.length} editable ${
            extractedTables.length === 1 ? "table" : "tables"
          } (${finalFont} font)`
        );
      } else {
        setStatusText(
          `Converted ${convertedPg} ${convertedPg === 1 ? "page" : "pages"} into editable Word (.DOCX) — ${extractedParas.length} structured paragraphs & bullet items (${finalFont} font)`
        );
      }
    } catch (err: any) {
      console.error(err);
      setStatus("error");
      setErrorMessage(
        err?.message || "Failed to convert PDF to Word. Please verify the file and try again."
      );
    }
  };

  const handleLoadSampleTablePdf = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      setErrorMessage(null);
      const sampleFile = await fetchSamplePdf(
        "table-invoice",
        "TheSwiftTools_Financial_Tables_Report.pdf"
      );
      await processSelectedFile(sampleFile, "all", selectedFont);
    } catch (err: any) {
      setErrorMessage(err?.message || "Could not load sample PDF with tables.");
    }
  };

  const handleSelectFontFamily = (fontId: string) => {
    setSelectedFont(fontId);
    const nextResolved = fontId === "auto" ? resolvedDocxFont || "Calibri" : fontId;
    setResolvedDocxFont(nextResolved);
    if (status === "ready") {
      setHasUnsavedEdits(true);
    }
  };

  const triggerDownload = (url: string, name: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = name.endsWith(".docx") ? name : `${name}.docx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadDocx = async () => {
    if (!docxBlobUrl) return;
    if (hasUnsavedEdits) {
      await handleRebuildAndDownload();
      return;
    }
    triggerDownload(docxBlobUrl, docxFileName);
  };

  const handleRebuildAndDownload = async () => {
    try {
      setIsRebuilding(true);
      setErrorMessage(null);
      const rebuilt = await postPdfRebuildDocx({
        originalDocxBase64: docxBase64,
        tables,
        paragraphs,
        fileName: docxFileName,
        fontFamily: selectedFont === "auto" ? resolvedDocxFont : selectedFont,
      });
      const newUrl = base64ToBlobUrl(
        rebuilt.docxBase64,
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      );
      setDocxBase64(rebuilt.docxBase64);
      setDocxBlobUrl(newUrl);
      setDocxSize(rebuilt.sizeBytes);
      setHasUnsavedEdits(false);
      triggerDownload(newUrl, rebuilt.fileName || docxFileName);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to save edits to Word document.");
    } finally {
      setIsRebuilding(false);
    }
  };

  const handleCellChange = (tableIdx: number, rowIdx: number, colIdx: number, value: string) => {
    setTables((prev) =>
      prev.map((t, idx) => {
        if (idx !== tableIdx) return t;
        const nextRows = t.rows.map((r, rI) => {
          if (rI !== rowIdx) return r;
          const copy = [...r];
          copy[colIdx] = value;
          return copy;
        });
        return { ...t, rows: nextRows };
      })
    );
    setHasUnsavedEdits(true);
  };

  const handleAddRow = (tableIdx: number) => {
    setTables((prev) =>
      prev.map((t, idx) => {
        if (idx !== tableIdx) return t;
        const cols = Math.max(1, t.colCount, ...t.rows.map((r) => r.length));
        const emptyRow = Array.from({ length: cols }, () => "");
        const nextRows = [...t.rows, emptyRow];
        return { ...t, rows: nextRows, rowCount: nextRows.length, colCount: cols };
      })
    );
    setHasUnsavedEdits(true);
  };

  const handleDeleteRow = (tableIdx: number, rowIdx: number) => {
    setTables((prev) =>
      prev.map((t, idx) => {
        if (idx !== tableIdx || t.rows.length <= 1) return t;
        const nextRows = t.rows.filter((_, rI) => rI !== rowIdx);
        return { ...t, rows: nextRows, rowCount: nextRows.length };
      })
    );
    setHasUnsavedEdits(true);
  };

  const handleAddColumn = (tableIdx: number) => {
    setTables((prev) =>
      prev.map((t, idx) => {
        if (idx !== tableIdx) return t;
        const nextRows = t.rows.map((r, rI) => [
          ...r,
          rI === 0 ? `Column ${r.length + 1}` : "",
        ]);
        return {
          ...t,
          rows: nextRows,
          colCount: (nextRows[0] || []).length,
        };
      })
    );
    setHasUnsavedEdits(true);
  };

  const handleAddNewTable = () => {
    const nextIdx = tables.length;
    const newTbl: PdfToWordTableItem = {
      id: `table-${nextIdx + 1}`,
      index: nextIdx + 100,
      rowCount: 3,
      colCount: 3,
      rows: [
        ["Item / Description", "Quantity", "Amount"],
        ["Sample Line Item 1", "1", "$100.00"],
        ["Sample Line Item 2", "2", "$250.00"],
      ],
    };
    setTables((prev) => [...prev, newTbl]);
    setHasUnsavedEdits(true);
    setActiveTab("tables");
  };

  const handleCopyTableTsv = async (tbl: PdfToWordTableItem) => {
    const tsv = tbl.rows
      .map((r) => r.map((c) => String(c ?? "").replace(/\t/g, " ")).join("\t"))
      .join("\n");
    try {
      await navigator.clipboard.writeText(tsv);
      setCopiedTableId(tbl.id);
      setTimeout(() => setCopiedTableId(null), 2000);
    } catch {}
  };

  const handleDownloadTableCsv = (tbl: PdfToWordTableItem, tblNumber: number) => {
    const csv = tbl.rows
      .map((r) =>
        r
          .map((c) => {
            const s = String(c ?? "").replace(/"/g, '""');
            return /[",\n]/.test(s) ? `"${s}"` : s;
          })
          .join(",")
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${docxFileName.replace(/\.docx$/i, "")}-table-${tblNumber}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleParagraphChange = (paraIdx: number, newText: string) => {
    setParagraphs((prev) =>
      prev.map((p, i) => (i === paraIdx ? { ...p, text: newText } : p))
    );
    setHasUnsavedEdits(true);
  };

  const handleCopyAllParagraphs = async () => {
    const fullText = paragraphs.map((p) => p.text).join("\n\n");
    try {
      await navigator.clipboard.writeText(fullText);
      setCopiedAllText(true);
      setTimeout(() => setCopiedAllText(false), 2000);
    } catch {}
  };

  const handleReset = () => {
    setFile(null);
    setStatus("idle");
    setProgress(0);
    setStatusText("");
    setDocxBase64("");
    setDocxBlobUrl(null);
    setDocxSize(0);
    setTables([]);
    setParagraphs([]);
    setPreviewPages([]);
    setHasUnsavedEdits(false);
    setErrorMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const hasDetectedTables = tables.length > 0;

  return (
    <div className="w-full space-y-6 font-body text-[var(--token-text-primary)]">
      {/* Main Upload / Conversion Status Card */}
      <div className="rounded-2xl sm:rounded-3xl border border-[var(--token-border-subtle)] bg-[var(--token-surface-bg)] p-6 sm:p-8 shadow-sm">
        {status === "idle" ? (
          <div className="space-y-5">
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={
                "group flex flex-col items-center justify-center rounded-2xl border-2 border-dashed py-14 sm:py-16 px-6 text-center cursor-pointer transition-all " +
                (isDragOver
                  ? "border-[var(--token-brand)] bg-[var(--token-brand-light)]"
                  : "border-[var(--token-border-strong)] hover:border-[var(--token-brand)] bg-[var(--token-surface-subtle)]/50")
              }
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".pdf,application/pdf"
                className="hidden"
              />
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--token-brand-light)] text-[var(--token-brand)] group-hover:scale-105 transition-transform shadow-sm border border-[var(--token-brand-border)]">
                <UploadCloud className="h-8 w-8" />
              </div>
              <h3 className="mt-4 type-section-title text-[var(--token-text-primary)]">
                Drop your PDF document here, or{" "}
                <span className="text-[var(--token-brand)] underline underline-offset-4">
                  browse files
                </span>
              </h3>
              <p className="mt-2 type-body text-[var(--token-text-secondary)] max-w-2xl">
                Powered by <strong className="font-semibold text-[var(--token-text-primary)]">Artifex pdf2docx</strong> — converts bordered tables, financial schedules, resumes, and multi-column PDFs into 100% editable Microsoft Word (<strong>.docx</strong>) documents with clean, unified fonts.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <span className="btn-brand-primary inline-flex items-center justify-center px-6 py-3 text-sm sm:text-base shadow-sm pointer-events-none">
                  Select PDF Document (.PDF)
                </span>
                <button
                  type="button"
                  onClick={handleLoadSampleTablePdf}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl border border-[var(--token-border-strong)] bg-[var(--token-surface-bg)] hover:border-[var(--token-brand)] text-[var(--token-text-primary)] type-caption font-bold shadow-2xs transition-colors cursor-pointer"
                >
                  <Table2 className="h-4 w-4 text-[var(--token-brand)]" />
                  Try Sample PDF with Tables
                </button>
              </div>
            </div>

            {/* Conversion Options Bar: Word Font Family + Page Ranges */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-1 px-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 type-label text-[var(--token-text-secondary)] mr-1">
                  <Type className="h-3.5 w-3.5 text-[var(--token-brand)]" />
                  Word Font Family:
                </span>
                {WORD_FONT_OPTIONS.map((fontOpt) => {
                  const isSelected = selectedFont === fontOpt.id;
                  return (
                    <button
                      key={fontOpt.id}
                      type="button"
                      onClick={() => handleSelectFontFamily(fontOpt.id)}
                      className={`px-3 py-1.5 rounded-xl border type-label transition-all cursor-pointer ${
                        isSelected
                          ? "border-[var(--token-brand)] bg-[var(--token-brand-light)] text-[var(--token-brand)] font-bold"
                          : "border-[var(--token-border-subtle)] bg-[var(--token-surface-subtle)]/60 text-[var(--token-text-secondary)] hover:border-[var(--token-border-strong)] hover:text-[var(--token-text-primary)]"
                      }`}
                    >
                      {fontOpt.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <label
                  htmlFor="pdf2docx-page-range"
                  className="type-label text-[var(--token-text-secondary)]"
                >
                  Page Range:
                </label>
                <input
                  id="pdf2docx-page-range"
                  type="text"
                  value={pageRanges}
                  onChange={(e) => setPageRanges(e.target.value)}
                  placeholder="all or 1-3, 5"
                  className="w-36 px-3 py-1.5 rounded-xl border border-[var(--token-border-subtle)] bg-[var(--token-surface-subtle)] type-label tabular-digits text-[var(--token-text-primary)] focus:outline-none focus:border-[var(--token-brand)]"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* File Summary Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl border border-[var(--token-border-subtle)] bg-[var(--token-surface-subtle)]/60">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--token-brand-light)] text-[var(--token-brand)] border border-[var(--token-brand-border)]">
                  <FileText className="h-6 w-6" />
                </div>
                <div className="min-w-0 text-left">
                  <div className="type-card-title text-[var(--token-text-primary)] truncate">
                    {file?.name}
                  </div>
                  <div className="type-caption text-[var(--token-text-secondary)] tabular-digits flex flex-wrap items-center gap-x-2 mt-0.5">
                    <span>{file ? (file.size / 1024).toFixed(1) : 0} KB PDF</span>
                    {docxSize > 0 && (
                      <>
                        <span>→</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                          {(docxSize / 1024).toFixed(1)} KB Editable .DOCX
                        </span>
                      </>
                    )}
                    <span>•</span>
                    <span>Font: {resolvedDocxFont}</span>
                    <span>•</span>
                    <span>{engineName}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {status === "ready" && file && (
                  <button
                    type="button"
                    onClick={() => processSelectedFile(file, pageRanges, selectedFont)}
                    className="px-3.5 py-2 rounded-xl border border-[var(--token-border-subtle)] bg-[var(--token-surface-bg)] hover:border-[var(--token-brand)] type-label text-[var(--token-text-primary)] flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Re-convert
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-3.5 py-2 rounded-xl type-caption font-semibold text-[var(--token-text-muted)] hover:text-[var(--token-brand)] flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" /> Reset
                </button>
              </div>
            </div>

            {/* Word Font Family Quick Switcher (Active when Ready) */}
            {status === "ready" && (
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl border border-[var(--token-border-subtle)] bg-[var(--token-surface-bg)]">
                <div className="flex items-center gap-2">
                  <Type className="h-4 w-4 text-[var(--token-brand)] shrink-0" />
                  <span className="type-caption font-semibold text-[var(--token-text-primary)]">
                    Word (.DOCX) Font Family:
                  </span>
                  <span className="type-label text-[var(--token-text-muted)]">
                    Normalized across all headings, paragraphs, bullet lists &amp; table cells
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {WORD_FONT_OPTIONS.map((fontOpt) => {
                    const isSelected = selectedFont === fontOpt.id;
                    return (
                      <button
                        key={fontOpt.id}
                        type="button"
                        onClick={() => handleSelectFontFamily(fontOpt.id)}
                        className={`px-3 py-1.5 rounded-xl border type-label transition-all cursor-pointer ${
                          isSelected
                            ? "border-[var(--token-brand)] bg-[var(--token-brand)] text-white font-bold shadow-2xs"
                            : "border-[var(--token-border-subtle)] bg-[var(--token-surface-subtle)]/60 text-[var(--token-text-secondary)] hover:border-[var(--token-brand)] hover:text-[var(--token-text-primary)]"
                        }`}
                      >
                        {fontOpt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Progress Bar */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between type-caption">
                <span className="font-semibold text-[var(--token-text-primary)] flex items-center gap-2">
                  {status === "ready" ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
                  ) : (
                    <Sparkles className="h-5 w-5 text-[var(--token-brand)] animate-spin shrink-0" />
                  )}
                  <span>{statusText}</span>
                </span>
                <span className="font-bold tabular-digits text-[var(--token-text-primary)]">
                  {progress}%
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-[var(--token-surface-subtle)] overflow-hidden">
                <div
                  className="h-full bg-[var(--token-brand)] transition-all duration-300 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {/* Primary Download & Action Buttons */}
            {status === "ready" && (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleDownloadDocx}
                  disabled={isRebuilding}
                  className="btn-brand-primary w-full sm:w-auto flex-1 min-h-14 py-3 disabled:opacity-60 gap-2.5 shadow-md flex items-center justify-center text-sm sm:text-base lg:text-lg px-4 sm:px-6 text-center leading-snug"
                >
                  <Download className="h-5 w-5 shrink-0" />
                  <span className="tabular-digits">
                    {isRebuilding
                      ? `Applying ${resolvedDocxFont} Font & Edits to .DOCX...`
                      : hasUnsavedEdits
                      ? `Save Edits & Download Editable Word (.DOCX) — ${resolvedDocxFont}`
                      : `Download Editable Word (.DOCX) (${(docxSize / 1024).toFixed(1)} KB)`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  className="w-full sm:w-auto min-h-14 py-3 px-5 sm:px-6 border border-[var(--token-border-strong)] text-[var(--token-text-secondary)] hover:text-[var(--token-text-primary)] hover:bg-[var(--token-surface-subtle)] font-semibold rounded-2xl text-sm sm:text-base transition-colors cursor-pointer"
                >
                  Convert Another PDF
                </button>
              </div>
            )}
          </div>
        )}

        {errorMessage && (
          <div className="mt-4 flex items-center gap-2.5 p-3.5 rounded-xl border border-[var(--token-brand-border)] bg-[var(--token-brand-light)] text-[var(--token-brand)] type-caption">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {/* Interactive Document & Table Studio (Shown once Ready) */}
      {status === "ready" && (
        <div className="rounded-2xl sm:rounded-3xl border border-[var(--token-border-subtle)] bg-[var(--token-surface-bg)] shadow-sm overflow-hidden">
          {/* Studio Header Tabs — Adapts intelligently based on whether the PDF has data tables */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-7 py-4 border-b border-[var(--token-border-subtle)] bg-[var(--token-surface-subtle)]/50">
            <div className="flex flex-wrap items-center gap-2">
              {hasDetectedTables ? (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveTab("tables")}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl type-caption font-bold transition-all cursor-pointer ${
                      activeTab === "tables"
                        ? "bg-[var(--token-brand)] text-white shadow-xs"
                        : "bg-[var(--token-surface-bg)] text-[var(--token-text-secondary)] border border-[var(--token-border-subtle)] hover:border-[var(--token-brand)]"
                    }`}
                  >
                    <Table2 className="h-4 w-4" />
                    <span className="tabular-digits">Editable Tables ({tables.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("paragraphs")}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl type-caption font-bold transition-all cursor-pointer ${
                      activeTab === "paragraphs"
                        ? "bg-[var(--token-brand)] text-white shadow-xs"
                        : "bg-[var(--token-surface-bg)] text-[var(--token-text-secondary)] border border-[var(--token-border-subtle)] hover:border-[var(--token-brand)]"
                    }`}
                  >
                    <FileText className="h-4 w-4" />
                    <span className="tabular-digits">Document Text ({paragraphs.length})</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveTab("paragraphs")}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl type-caption font-bold transition-all cursor-pointer ${
                      activeTab === "paragraphs"
                        ? "bg-[var(--token-brand)] text-white shadow-xs"
                        : "bg-[var(--token-surface-bg)] text-[var(--token-text-secondary)] border border-[var(--token-border-subtle)] hover:border-[var(--token-brand)]"
                    }`}
                  >
                    <ListChecks className="h-4 w-4" />
                    <span className="tabular-digits">
                      Editable Document Content ({paragraphs.length})
                    </span>
                  </button>
                </>
              )}

              {previewPages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab("preview")}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl type-caption font-bold transition-all cursor-pointer ${
                    activeTab === "preview"
                      ? "bg-[var(--token-brand)] text-white shadow-xs"
                      : "bg-[var(--token-surface-bg)] text-[var(--token-text-secondary)] border border-[var(--token-border-subtle)] hover:border-[var(--token-brand)]"
                  }`}
                >
                  <Eye className="h-4 w-4" />
                  <span className="tabular-digits">Original PDF Pages ({pageCount})</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {hasUnsavedEdits && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 type-label">
                  Unsaved changes — click Download to apply
                </span>
              )}
              <button
                type="button"
                onClick={handleAddNewTable}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--token-border-subtle)] bg-[var(--token-surface-bg)] hover:border-[var(--token-brand)] type-label text-[var(--token-text-primary)] transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-[var(--token-brand)]" />
                <span>{hasDetectedTables ? "Add Table" : "Insert Custom Table"}</span>
              </button>
            </div>
          </div>

          {/* TAB 1: Editable Tables Studio (Shown when document has tables or user inserted one) */}
          {activeTab === "tables" && (
            <div
              className="p-5 sm:p-7 space-y-8"
              style={{ fontFamily: activeFontConfig.cssStack }}
            >
              {tables.map((tbl, tblIdx) => {
                const colCount = Math.max(1, ...tbl.rows.map((r) => r.length));
                return (
                  <div
                    key={tbl.id}
                    className="rounded-2xl border border-[var(--token-border-subtle)] overflow-hidden bg-[var(--token-surface-subtle)]/30"
                  >
                    {/* Per-Table Action Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[var(--token-border-subtle)] bg-[var(--token-surface-subtle)]/80 font-body">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-[var(--token-brand)] text-white type-label font-bold">
                          Table {tblIdx + 1}
                        </span>
                        <span className="type-caption text-[var(--token-text-secondary)] tabular-digits">
                          {tbl.rows.length} {tbl.rows.length === 1 ? "Row" : "Rows"} × {colCount}{" "}
                          {colCount === 1 ? "Column" : "Columns"} • Click any cell to edit ({resolvedDocxFont})
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleAddRow(tblIdx)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--token-border-subtle)] bg-[var(--token-surface-bg)] hover:border-[var(--token-brand)] type-label text-[var(--token-text-primary)] cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5 text-[var(--token-brand)]" /> Row
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAddColumn(tblIdx)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--token-border-subtle)] bg-[var(--token-surface-bg)] hover:border-[var(--token-brand)] type-label text-[var(--token-text-primary)] cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5 text-[var(--token-brand)]" /> Column
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyTableTsv(tbl)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--token-border-subtle)] bg-[var(--token-surface-bg)] hover:border-[var(--token-brand)] type-label text-[var(--token-text-primary)] cursor-pointer"
                          title="Copy table for Excel or Google Sheets"
                        >
                          {copiedTableId === tbl.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" /> Copy for Excel
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadTableCsv(tbl, tblIdx + 1)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--token-border-subtle)] bg-[var(--token-surface-bg)] hover:border-[var(--token-brand)] type-label text-[var(--token-text-primary)] cursor-pointer"
                        >
                          <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" /> CSV
                        </button>
                      </div>
                    </div>

                    {/* Editable Grid */}
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left">
                        <tbody>
                          {tbl.rows.map((row, rIdx) => {
                            const isHeader = rIdx === 0;
                            return (
                              <tr
                                key={rIdx}
                                className={
                                  isHeader
                                    ? "bg-[var(--token-surface-subtle)] border-b border-[var(--token-border-subtle)]"
                                    : "border-b border-[var(--token-border-subtle)]/70 hover:bg-[var(--token-surface-bg)]"
                                }
                              >
                                {Array.from({ length: colCount }, (_, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className="p-0 border-r border-[var(--token-border-subtle)]/70 min-w-[140px]"
                                  >
                                    <input
                                      type="text"
                                      value={row[cIdx] ?? ""}
                                      onChange={(e) =>
                                        handleCellChange(tblIdx, rIdx, cIdx, e.target.value)
                                      }
                                      aria-label={`Table ${tblIdx + 1} Row ${rIdx + 1} Column ${cIdx + 1}`}
                                      className={`w-full px-3.5 py-2.5 bg-transparent type-caption focus:outline-none focus:bg-[var(--token-brand-light)]/50 focus:ring-1 focus:ring-inset focus:ring-[var(--token-brand)] ${
                                        isHeader
                                          ? "font-bold text-[var(--token-text-primary)]"
                                          : "font-normal text-[var(--token-text-secondary)]"
                                      }`}
                                    />
                                  </td>
                                ))}
                                <td className="w-10 px-2 text-center">
                                  {tbl.rows.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteRow(tblIdx, rIdx)}
                                      title="Delete row"
                                      aria-label={`Delete row ${rIdx + 1}`}
                                      className="p-1 rounded-lg text-[var(--token-text-muted)] hover:text-[var(--token-brand)] hover:bg-[var(--token-brand-light)] transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 2: Editable Document Content (Primary view for Resumes / Non-Table PDFs) */}
          {activeTab === "paragraphs" && (
            <div className="p-5 sm:p-7 space-y-5">
              {!hasDetectedTables && (
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-[var(--token-border-subtle)] bg-[var(--token-surface-subtle)]/50">
                  <div className="flex items-start sm:items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--token-brand-light)] text-[var(--token-brand)] border border-[var(--token-brand-border)]">
                      <CheckCircle2 className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="type-caption font-bold text-[var(--token-text-primary)]">
                        Document &amp; Bullet Layout Reconstructed ({resolvedDocxFont} Font)
                      </h4>
                      <p className="type-label text-[var(--token-text-secondary)] font-normal mt-0.5">
                        This PDF contains structured text, headings, and bullet lists rather than bordered data tables. Edit any section or bullet point below before downloading your Word file.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="type-caption text-[var(--token-text-secondary)]">
                  Click any heading, paragraph, or bullet item below to edit its text directly inside your exported <strong>.docx</strong> document.
                </p>
                <button
                  type="button"
                  onClick={handleCopyAllParagraphs}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--token-border-subtle)] bg-[var(--token-surface-bg)] hover:border-[var(--token-brand)] type-label text-[var(--token-text-primary)] cursor-pointer"
                >
                  {copiedAllText ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied All Text
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy All Text
                    </>
                  )}
                </button>
              </div>

              {paragraphs.length === 0 ? (
                <div className="p-8 text-center type-body text-[var(--token-text-secondary)]">
                  All content on this PDF was structured inside tables. Switch to the Editable Tables tab to view and edit cells.
                </div>
              ) : (
                <div
                  className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1"
                  style={{ fontFamily: activeFontConfig.cssStack }}
                >
                  {paragraphs.map((p, idx) => (
                    <div
                      key={idx}
                      className={`rounded-xl border p-3.5 transition-colors ${
                        p.isHeading
                          ? "border-[var(--token-border-strong)] bg-[var(--token-surface-subtle)]/70"
                          : "border-[var(--token-border-subtle)] bg-[var(--token-surface-bg)] hover:border-[var(--token-border-strong)]"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5 font-body">
                        <span
                          className={`type-badge px-2 py-0.5 rounded-md ${
                            p.isHeading
                              ? "bg-[var(--token-brand-light)] text-[var(--token-brand)]"
                              : p.isBullet
                              ? "bg-[var(--token-surface-subtle)] text-[var(--token-text-secondary)]"
                              : "bg-[var(--token-surface-subtle)] text-[var(--token-text-muted)]"
                          }`}
                        >
                          {p.style || (p.isHeading ? "Section Heading" : p.isBullet ? "Bullet Point" : "Paragraph")}
                        </span>
                        <span className="type-label text-[var(--token-text-muted)]">
                          {resolvedDocxFont}
                        </span>
                      </div>
                      <textarea
                        rows={Math.max(1, Math.min(4, Math.ceil(p.text.length / 95)))}
                        value={p.text}
                        onChange={(e) => handleParagraphChange(idx, e.target.value)}
                        className={`w-full bg-transparent resize-y focus:outline-none text-[var(--token-text-primary)] ${
                          p.isHeading
                            ? "type-card-title"
                            : "type-body"
                        }`}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: Original PDF Pages Preview */}
          {activeTab === "preview" && previewPages.length > 0 && (
            <div className="p-5 sm:p-7 space-y-4">
              <div className="flex items-center justify-between">
                <span className="type-label uppercase tracking-wider text-[var(--token-text-secondary)] tabular-digits">
                  Source PDF High-DPI Reference ({previewPages.length}{" "}
                  {previewPages.length === 1 ? "Page" : "Pages"})
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setZoomPercent((z) => Math.max(60, z - 20))}
                    className="p-1.5 rounded-lg border border-[var(--token-border-subtle)] hover:bg-[var(--token-surface-subtle)] text-[var(--token-text-secondary)] cursor-pointer"
                    title="Zoom Out"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="type-label tabular-digits px-2 text-[var(--token-text-primary)]">
                    {zoomPercent}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoomPercent((z) => Math.min(160, z + 20))}
                    className="p-1.5 rounded-lg border border-[var(--token-border-subtle)] hover:bg-[var(--token-surface-subtle)] text-[var(--token-text-secondary)] cursor-pointer"
                    title="Zoom In"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--token-border-subtle)] overflow-y-auto bg-[var(--token-surface-subtle)] p-4 max-h-[640px] space-y-6 flex flex-col items-center">
                {previewPages.map((p) => (
                  <div
                    key={p.pageNumber}
                    style={{
                      width: `${Math.min(100, zoomPercent)}%`,
                      maxWidth: `${595 * (zoomPercent / 100)}px`,
                    }}
                    className="bg-white rounded-lg shadow-lg border border-[var(--token-border-subtle)] overflow-hidden transition-all"
                  >
                    <img
                      src={p.dataUrl}
                      alt={`Original PDF Page ${p.pageNumber}`}
                      className="w-full h-auto block"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
