"use client";

import * as React from "react";
import { UploadCloud, Download, RotateCcw, AlertCircle, CheckCircle } from "lucide-react";
import { buildApiUrl } from "@/lib/api-base";

export function HeicToJpgTool() {
  const [file, setFile] = React.useState<File | null>(null);
  const [isConverting, setIsConverting] = React.useState(false);
  const [resultUrl, setResultUrl] = React.useState<string | null>(null);
  const [resultSize, setResultSize] = React.useState<number>(0);
  const [error, setError] = React.useState<string | null>(null);

  const processFile = async (f: File) => {
    setFile(f);
    setError(null);
    setResultUrl(null);
    setIsConverting(true);

    try {
      // 1. First attempt fast in-browser decoding (Safari / modern WebKit or standard image containers)
      const objectUrl = URL.createObjectURL(f);
      const img = new Image();

      const canDecode = await new Promise<boolean>((resolve) => {
        img.onload = () => resolve(true);
        img.onerror = () => resolve(false);
        img.src = objectUrl;
      });

      if (canDecode && img.naturalWidth > 0) {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas context unavailable");

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);

        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), "image/jpeg", 0.92)
        );
        URL.revokeObjectURL(objectUrl);

        if (blob) {
          setResultUrl(URL.createObjectURL(blob));
          setResultSize(blob.size);
          setIsConverting(false);
          return;
        }
      } else {
        URL.revokeObjectURL(objectUrl);
      }

      // 2. Automatic Server-Side HEIC/HEIF Decoder Fallback (Sharp / FFmpeg) for Chrome/Firefox on Windows & Linux
      const arrayBuf = await f.arrayBuffer();
      const resp = await fetch(buildApiUrl("/api/image/convert"), {
        method: "POST",
        headers: { "Content-Type": f.type || "application/octet-stream" },
        body: arrayBuf,
      });

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({}));
        throw new Error(
          errData.error ||
            "Could not decode this HEIC container. Please verify the file is a valid image."
        );
      }

      const jpgBlob = await resp.blob();
      setResultUrl(URL.createObjectURL(jpgBlob));
      setResultSize(jpgBlob.size);
      setIsConverting(false);
    } catch (err: any) {
      setError(err?.message || "Error processing image file.");
      setIsConverting(false);
    }
  };

  const download = () => {
    if (!resultUrl || !file) return;
    const base = file.name.replace(/\.[^.]+$/, "");
    const a = document.createElement("a");
    a.href = resultUrl;
    a.download = `${base}.jpg`;
    a.click();
  };

  const reset = () => {
    setFile(null);
    setResultUrl(null);
    setError(null);
  };

  return (
    <div className="w-full space-y-6">
      {!file ? (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files?.[0]) processFile(e.dataTransfer.files[0]);
          }}
          onClick={() => document.getElementById("heic-input")?.click()}
          className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-300 dark:border-zinc-700/80 bg-zinc-50/50 dark:bg-zinc-950/40 hover:border-red-400 py-16 px-6 text-center cursor-pointer transition-all"
        >
          <input
            id="heic-input"
            type="file"
            accept=".heic,.heif,image/heic,image/heif,image/*"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.[0]) processFile(e.target.files[0]);
            }}
          />
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400 shadow-sm mb-4">
            <UploadCloud className="h-8 w-8" />
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            Drop your Apple HEIC photo here
          </h3>
          <p className="mt-2 text-base text-zinc-600 dark:text-zinc-400 max-w-lg">
            Convert iPhone and iPad .HEIC / .HEIF images to universal high-resolution JPG format across all browsers.
          </p>
          <div className="mt-5">
            <span className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-red-600 text-white font-bold text-base shadow-sm pointer-events-none">
              Choose HEIC File
            </span>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-zinc-200/80 bg-white dark:border-zinc-800/80 dark:bg-zinc-900/60 shadow-sm p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400 border border-red-200 dark:border-red-800/50 flex items-center justify-center text-sm font-bold uppercase">
                HEIC
              </div>
              <div>
                <div className="text-base font-bold text-zinc-900 dark:text-zinc-100 truncate max-w-sm">
                  {file.name}
                </div>
                <div className="text-sm font-medium text-zinc-500">
                  {(file.size / 1024).toFixed(1)} KB
                </div>
              </div>
            </div>
            <button
              onClick={reset}
              className="text-sm font-semibold text-zinc-500 hover:text-red-600 dark:hover:text-red-400 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" /> Reset
            </button>
          </div>

          {isConverting && (
            <div className="flex items-center gap-2.5 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
              <div className="h-5 w-5 rounded-full border-2 border-red-200 border-t-red-600 animate-spin" />
              Converting Apple HEIC to high-res JPG…
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-sm flex items-start gap-2.5">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              <div>{error}</div>
            </div>
          )}

          {resultUrl && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-700 dark:text-emerald-400">
                <CheckCircle className="h-5 w-5" />
                Converted successfully to JPG — {(resultSize / 1024).toFixed(1)} KB
              </div>
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden bg-zinc-950/5 max-h-80 flex items-center justify-center">
                <img
                  src={resultUrl}
                  alt="Converted JPG preview"
                  className="max-h-80 w-auto object-contain"
                />
              </div>
              <button
                onClick={download}
                className="w-full h-14 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl flex items-center justify-center gap-2 text-base sm:text-lg shadow-md hover:shadow-lg transition-all cursor-pointer"
              >
                <Download className="h-5 w-5" />
                Download Converted JPG Photo
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
