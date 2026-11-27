"use client";

import * as React from "react";
import {
  UploadCloud,
  Download,
  RotateCcw,
  Sparkles,
  FileCheck,
  Shield,
  Sliders,
  Image as ImageIcon,
  Target,
  MoveHorizontal,
  ZoomIn,
} from "lucide-react";

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export interface CompressImageToolProps {
  targetKb?: number;
}

const TARGET_KB_PRESETS = [
  { label: "Auto (Slider)", kb: 0 },
  { label: "20 KB", kb: 20 },
  { label: "50 KB", kb: 50 },
  { label: "100 KB", kb: 100 },
  { label: "200 KB", kb: 200 },
  { label: "500 KB", kb: 500 },
];

export function CompressImageTool({ targetKb }: CompressImageToolProps = {}) {
  const [file, setFile] = React.useState<File | null>(null);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [imgDims, setImgDims] = React.useState<{ width: number; height: number } | null>(null);
  const [quality, setQuality] = React.useState<number>(() => {
    if (!targetKb) return 80;
    if (targetKb <= 20) return 32;
    if (targetKb <= 50) return 48;
    if (targetKb <= 100) return 62;
    if (targetKb <= 200) return 72;
    return 80;
  });
  const [activeTargetKb, setActiveTargetKb] = React.useState<number>(targetKb || 0);
  const [outputFormat, setOutputFormat] = React.useState<"auto" | "image/jpeg" | "image/webp" | "image/png">("auto");
  const [scalePct, setScalePct] = React.useState<number>(100);
  const [compressed, setCompressed] = React.useState<{
    url: string;
    blob: Blob;
    size: number;
    width: number;
    height: number;
    mime: string;
    appliedQuality: number;
  } | null>(null);
  const [isCompressing, setIsCompressing] = React.useState(false);
  const [isDrag, setIsDrag] = React.useState(false);
  const [splitPos, setSplitPos] = React.useState<number>(50);
  const [isDraggingSplit, setIsDraggingSplit] = React.useState<boolean>(false);
  const [previewZoom, setPreviewZoom] = React.useState<number>(1);
  const compareContainerRef = React.useRef<HTMLDivElement | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const compressRunIdRef = React.useRef<number>(0);

  const updateSplitFromClientX = React.useCallback((clientX: number) => {
    const el = compareContainerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPos(Math.max(0, Math.min(100, pct)));
  }, []);

  const resolveTargetMime = React.useCallback(
    (
      sourceFile: File,
      fmt: "auto" | "image/jpeg" | "image/webp" | "image/png"
    ): "image/jpeg" | "image/webp" | "image/png" => {
      if (fmt !== "auto") return fmt;
      const lowerName = (sourceFile.name || "").toLowerCase();
      if (sourceFile.type === "image/webp" || lowerName.endsWith(".webp")) {
        return "image/webp";
      }
      if (sourceFile.type === "image/png" || lowerName.endsWith(".png")) {
        return "image/png";
      }
      return "image/jpeg";
    },
    []
  );

  const mimeToExt = (mime: string): "webp" | "png" | "jpg" => {
    if (mime === "image/webp") return "webp";
    if (mime === "image/png") return "png";
    return "jpg";
  };

  const processFile = (f: File) => {
    if (!f.type.startsWith("image/") && !/\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(f.name)) return;
    setFile(f);
    const url = URL.createObjectURL(f);
    setPreview(url);
  };

  const loadSampleImage = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1280;
    canvas.height = 800;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 1280, 800);
    grad.addColorStop(0, "#0f172a");
    grad.addColorStop(0.5, "#dc2626");
    grad.addColorStop(1, "#f59e0b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1280, 800);

    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.03 + (i % 5) * 0.02})`;
      ctx.beginPath();
      ctx.arc((i * 197) % 1280, (i * 131) % 800, 40 + (i % 7) * 18, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 54px sans-serif";
    ctx.fillText("High-Resolution Photo Sample", 80, 360);
    ctx.font = "32px sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.fillText("1280 × 800 px • Ready for Lossless & Target-KB Compression", 80, 425);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const sampleFile = new File([blob], "sample-high-res-photo.jpg", { type: "image/jpeg" });
        processFile(sampleFile);
      },
      "image/jpeg",
      0.98
    );
  };

  const canvasToBlobAsync = (
    canvas: HTMLCanvasElement,
    mime: string,
    q: number
  ): Promise<Blob | null> =>
    new Promise((resolve) => {
      canvas.toBlob(
        (b) => {
          if (b) {
            resolve(new Blob([b], { type: mime }));
          } else {
            resolve(null);
          }
        },
        mime,
        q
      );
    });

  const compressImage = React.useCallback(
    async (
      sourceFile: File,
      q: number,
      targetBytes: number,
      fmt: "auto" | "image/jpeg" | "image/webp" | "image/png",
      scale: number
    ) => {
      const currentRunId = ++compressRunIdRef.current;
      setIsCompressing(true);
      const img = new Image();
      const objectUrl = URL.createObjectURL(sourceFile);
      img.src = objectUrl;

      img.onload = async () => {
        try {
          if (currentRunId !== compressRunIdRef.current) return;
          setImgDims({ width: img.width, height: img.height });
          const baseScale = Math.max(0.15, Math.min(1, scale / 100));
          let outW = Math.max(1, Math.round(img.width * baseScale));
          let outH = Math.max(1, Math.round(img.height * baseScale));

          const resolvedMime = resolveTargetMime(sourceFile, fmt);

          const renderAt = async (w: number, h: number, qual: number) => {
            const canvas = document.createElement("canvas");
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext("2d");
            if (!ctx) return null;
            if (resolvedMime === "image/jpeg") {
              ctx.fillStyle = "#ffffff";
              ctx.fillRect(0, 0, w, h);
            }
            ctx.drawImage(img, 0, 0, w, h);
            return canvasToBlobAsync(canvas, resolvedMime, qual / 100);
          };

          let bestBlob: Blob | null = null;
          let appliedQ = q;

          if (targetBytes > 0 && resolvedMime !== "image/png") {
            let low = 12;
            let high = 92;
            for (let iter = 0; iter < 6; iter++) {
              const mid = Math.round((low + high) / 2);
              const candidate = await renderAt(outW, outH, mid);
              if (currentRunId !== compressRunIdRef.current) return;
              if (!candidate) break;
              if (candidate.size <= targetBytes) {
                bestBlob = candidate;
                appliedQ = mid;
                low = mid + 1;
              } else {
                high = mid - 1;
              }
            }
            if (!bestBlob) {
              let shrink = 0.85;
              while (shrink >= 0.25) {
                const sw = Math.max(64, Math.round(outW * shrink));
                const sh = Math.max(64, Math.round(outH * shrink));
                const candidate = await renderAt(sw, sh, 35);
                if (currentRunId !== compressRunIdRef.current) return;
                if (candidate && candidate.size <= targetBytes) {
                  bestBlob = candidate;
                  outW = sw;
                  outH = sh;
                  appliedQ = 35;
                  break;
                }
                if (candidate) {
                  bestBlob = candidate;
                  outW = sw;
                  outH = sh;
                  appliedQ = 25;
                }
                shrink -= 0.15;
              }
            }
          } else {
            bestBlob = await renderAt(outW, outH, q);
          }

          if (currentRunId !== compressRunIdRef.current) return;

          if (bestBlob) {
            const typedBlob = new Blob([bestBlob], { type: resolvedMime });
            setCompressed((prev) => {
              if (prev?.url) URL.revokeObjectURL(prev.url);
              return {
                url: URL.createObjectURL(typedBlob),
                blob: typedBlob,
                size: typedBlob.size,
                width: outW,
                height: outH,
                mime: resolvedMime,
                appliedQuality: appliedQ,
              };
            });
          }
        } finally {
          if (currentRunId === compressRunIdRef.current) {
            setIsCompressing(false);
          }
          URL.revokeObjectURL(objectUrl);
        }
      };

      img.onerror = () => {
        if (currentRunId === compressRunIdRef.current) {
          setIsCompressing(false);
        }
        URL.revokeObjectURL(objectUrl);
      };
    },
    [resolveTargetMime]
  );

  React.useEffect(() => {
    if (file) {
      compressImage(file, quality, activeTargetKb * 1024, outputFormat, scalePct);
    }
  }, [quality, activeTargetKb, outputFormat, scalePct, file, compressImage]);

  const download = async () => {
    if (!file) return;
    const desiredMime = resolveTargetMime(file, outputFormat);
    const ext = mimeToExt(desiredMime);

    let downloadUrl = compressed?.url || null;
    let shouldRevokeTempUrl = false;

    // Guarantee that if the user selected WebP/PNG/JPG, the downloaded file is 100% encoded in that exact format
    if (!compressed || compressed.mime !== desiredMime) {
      const objectUrl = URL.createObjectURL(file);
      const encodedBlob = await new Promise<Blob | null>((resolve) => {
        const img = new Image();
        img.onload = async () => {
          const baseScale = Math.max(0.15, Math.min(1, scalePct / 100));
          const w = Math.max(1, Math.round(img.width * baseScale));
          const h = Math.max(1, Math.round(img.height * baseScale));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(null);
            return;
          }
          if (desiredMime === "image/jpeg") {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, w, h);
          }
          ctx.drawImage(img, 0, 0, w, h);
          const b = await canvasToBlobAsync(canvas, desiredMime, quality / 100);
          resolve(b);
        };
        img.onerror = () => resolve(null);
        img.src = objectUrl;
      });
      URL.revokeObjectURL(objectUrl);
      if (encodedBlob) {
        downloadUrl = URL.createObjectURL(encodedBlob);
        shouldRevokeTempUrl = true;
      }
    }

    if (!downloadUrl) return;
    const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
    const a = document.createElement("a");
    a.href = downloadUrl;
    a.download = `compressed_${baseName}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (shouldRevokeTempUrl) {
      setTimeout(() => URL.revokeObjectURL(downloadUrl!), 1500);
    }
  };

  const reset = () => {
    setFile(null);
    setPreview(null);
    setCompressed(null);
    setImgDims(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const savedBytes = file && compressed ? Math.max(0, file.size - compressed.size) : 0;
  const savedPct =
    file && compressed && file.size > 0
      ? Math.max(0, Math.round((1 - compressed.size / file.size) * 100))
      : 0;
  const activeMime = file ? resolveTargetMime(file, outputFormat) : "image/jpeg";
  const activeExtUpper = mimeToExt(activeMime).toUpperCase();
  const sliderProgressPct = Math.max(0, Math.min(100, ((quality - 10) / (100 - 10)) * 100));

  return (
    <div className="w-full h-full flex flex-col flex-1">
      <input
        ref={fileInputRef}
        id="compress-input"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.[0]) processFile(e.target.files[0]);
        }}
      />

      {!file ? (
        /* High-Impact Upload Hero Area */
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDrag(true);
          }}
          onDragLeave={() => setIsDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDrag(false);
            if (e.dataTransfer.files?.[0]) processFile(e.dataTransfer.files[0]);
          }}
          className={`relative rounded-3xl border-2 transition-all p-6 sm:p-14 text-center flex flex-col items-center justify-center flex-1 h-full min-h-[360px] sm:min-h-[420px] ${
            isDrag
              ? "border-red-500 bg-red-50/60 dark:bg-red-950/30 scale-[1.01]"
              : "border-dashed border-zinc-300 dark:border-zinc-700 hover:border-red-500 bg-zinc-50/40 dark:bg-zinc-900/30"
          }`}
        >
          <div className="space-y-5 flex flex-col items-center max-w-md my-auto w-full">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full sm:w-auto px-6 sm:px-12 py-4 sm:py-5 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-base sm:text-xl shadow-xl hover:shadow-2xl hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-3.5 cursor-pointer"
            >
              <UploadCloud className="h-6 w-6 sm:h-7 sm:w-7 stroke-[2.4]" />
              Select Image to Compress
            </button>

            <div className="space-y-2">
              <p className="text-base sm:text-lg font-bold text-zinc-800 dark:text-zinc-200">
                or drag &amp; drop JPG, PNG, or WebP here
              </p>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                Compress images up to 80–90% smaller • Exact KB targets (20KB, 50KB, 100KB)
              </p>
            </div>

            <button
              type="button"
              onClick={loadSampleImage}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:border-red-500 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-red-500" />
              Try with Sample High-Res Photo
            </button>

            <p className="pt-1 text-xs font-medium text-zinc-500 dark:text-zinc-400 flex items-center justify-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-500" />
              100% Client-Side HTML5 Canvas &bull; Photos never leave your device
            </p>
          </div>
        </div>
      ) : (
        /* Active Processing & Quality Customization Workspace */
        <div className="space-y-6">
          {/* Header Action Bar with Reset */}
          <div className="flex items-center justify-between pb-2 border-b border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center gap-2 truncate">
              <FileCheck className="h-5 w-5 text-emerald-600 shrink-0" />
              <span className="text-base sm:text-lg font-bold text-zinc-950 dark:text-zinc-100 truncate">
                {file.name}
              </span>
              {imgDims && (
                <span className="hidden sm:inline-block text-xs font-mono text-zinc-500 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md">
                  {imgDims.width} × {imgDims.height} px
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:text-red-600 dark:hover:text-red-400 hover:border-red-300 transition-colors cursor-pointer shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Change Image
            </button>
          </div>

          {/* Size Comparison Banner */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 shadow-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
              {/* Original */}
              <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800 text-center">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Original Size
                </span>
                <div className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-zinc-100 font-mono mt-1">
                  {formatBytes(file.size)}
                </div>
                {imgDims && (
                  <div className="mt-1 text-xs text-zinc-500 font-mono">
                    {imgDims.width} × {imgDims.height} px
                  </div>
                )}
              </div>

              {/* Compressed */}
              <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-center relative">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Compressed Size
                </span>
                <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 font-mono mt-1">
                  {isCompressing ? "Compressing..." : compressed ? formatBytes(compressed.size) : "--"}
                </div>
                {compressed && !isCompressing && (
                  <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5">
                    <span className="inline-block text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/60 px-2.5 py-0.5 rounded-full">
                      Saved {formatBytes(savedBytes)} ({savedPct}% smaller)
                    </span>
                    <span className="text-xs font-mono text-emerald-700/80 dark:text-emerald-300/80">
                      {compressed.width} × {compressed.height} px
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Interactive Quality & Target KB Tuning Controls */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm space-y-5">
            {/* Target KB Auto-Fit Bar */}
            <div className="space-y-2.5 pb-4 border-b border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-red-600" />
                  <span className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    Exact File Size Target (Optional Auto-Fit)
                  </span>
                </div>
                {activeTargetKb > 0 && (
                  <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    Auto-fitting to &le; {activeTargetKb} KB
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {TARGET_KB_PRESETS.map((p) => (
                  <button
                    key={p.kb}
                    type="button"
                    onClick={() => setActiveTargetKb(p.kb)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                      activeTargetKb === p.kb
                        ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 border-zinc-900 dark:border-white"
                        : "bg-zinc-50 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-red-400"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sliders className="h-5 w-5 text-red-600" />
                <h4 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100">
                  Compression Ratio &amp; Quality
                </h4>
              </div>
              <span className="text-xl font-black font-mono text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/60 px-3 py-1 rounded-xl border border-red-200 dark:border-red-900/60 self-start sm:self-auto">
                {activeTargetKb > 0 && compressed
                  ? `Auto (${compressed.appliedQuality}% Quality)`
                  : `${quality}% Quality`}
              </span>
            </div>

            {/* Quality Presets */}
            <div className="flex flex-wrap gap-2">
              {[
                { label: "Extreme Compression", val: 40 },
                { label: "Max Compression", val: 60 },
                { label: "Recommended", val: 80 },
                { label: "High Quality", val: 92 },
              ].map((preset) => (
                <button
                  key={preset.val}
                  type="button"
                  onClick={() => {
                    setActiveTargetKb(0);
                    setQuality(preset.val);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer border ${
                    activeTargetKb === 0 && quality === preset.val
                      ? "bg-red-600 text-white border-red-600 shadow-2xs"
                      : "bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-zinc-400"
                  }`}
                >
                  {preset.label} ({preset.val}%)
                </button>
              ))}
            </div>

            {/* Slider with Colored Progress Line */}
            <div className="space-y-2.5 pt-1">
              <div className="relative flex items-center py-1">
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={quality}
                  onChange={(e) => {
                    setActiveTargetKb(0);
                    setQuality(Number(e.target.value));
                  }}
                  aria-label="Image Compression Quality Slider"
                  className="w-full cursor-pointer"
                  style={
                    {
                      "--range-progress": `${sliderProgressPct.toFixed(2)}%`,
                    } as React.CSSProperties
                  }
                />
              </div>
              <div className="flex justify-between items-center text-[11px] font-mono font-bold text-zinc-400 dark:text-zinc-500 px-0.5">
                <span>10%</span>
                <span>25%</span>
                <span>50%</span>
                <span>75%</span>
                <span>100%</span>
              </div>
              <div className="flex justify-between text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                <span>Smaller File (10%)</span>
                <span>Balanced Sweet Spot (80%)</span>
                <span>Maximum Clarity (100%)</span>
              </div>
            </div>

            {/* Output Format & Resolution Scale */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-zinc-100 dark:border-zinc-800">
              <div>
                <span className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
                  Output Image Format
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ["auto", "Original Format"],
                      ["image/jpeg", "JPG (.jpg)"],
                      ["image/webp", "WebP (.webp)"],
                      ["image/png", "PNG (.png)"],
                    ] as const
                  ).map(([fmt, label]) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setOutputFormat(fmt)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                        outputFormat === fmt
                          ? "bg-red-600 text-white border-red-600"
                          : "bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-red-400"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
                  Dimensions Scale
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    [100, "100% (Original)"],
                    [75, "75% Scale"],
                    [50, "50% Scale"],
                  ].map(([pct, label]) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setScalePct(Number(pct))}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                        scalePct === pct
                          ? "bg-red-600 text-white border-red-600"
                          : "bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Before / After Split-Screen Comparison Slider */}
          {preview && (
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-6 shadow-sm space-y-4">
              {/* Top Comparison Header & Quick Reveal Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <MoveHorizontal className="h-4 w-4 text-red-600" />
                  <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
                    Interactive Before / After Comparison
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {/* Quick Reveal Presets */}
                  {[
                    { label: "Full Compressed", val: 0 },
                    { label: "50 / 50 Split", val: 50 },
                    { label: "Full Original", val: 100 },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => setSplitPos(item.val)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        Math.round(splitPos) === item.val
                          ? "bg-red-600 text-white border-red-600"
                          : "bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-red-400"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}

                  {/* Zoom Selector */}
                  <div className="hidden sm:flex items-center gap-1 ml-1 pl-2 border-l border-zinc-200 dark:border-zinc-800">
                    <ZoomIn className="h-3.5 w-3.5 text-zinc-400" />
                    {[1, 1.5, 2].map((z) => (
                      <button
                        key={z}
                        type="button"
                        onClick={() => setPreviewZoom(z)}
                        className={`px-2 py-1 rounded-md text-[11px] font-mono font-bold border cursor-pointer ${
                          previewZoom === z
                            ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 border-zinc-900 dark:border-white"
                            : "bg-zinc-50 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700"
                        }`}
                      >
                        {z}×
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Split Comparison Stage */}
              <div className="relative rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center min-h-[320px] sm:min-h-[440px] p-2 sm:p-4 select-none">
                {/* Floating Corner Badges */}
                <div
                  className={`pointer-events-none absolute top-3 left-3 z-20 flex items-center gap-2 rounded-xl bg-zinc-950/85 backdrop-blur-md border border-white/15 px-3 py-1.5 shadow-lg transition-opacity duration-150 ${
                    splitPos < 12 ? "opacity-25" : "opacity-100"
                  }`}
                >
                  <span className="h-2 w-2 rounded-full bg-zinc-400" />
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-200">
                    Original
                  </span>
                  <span className="text-xs font-mono font-bold text-white">
                    {formatBytes(file.size)}
                  </span>
                </div>

                <div
                  className={`pointer-events-none absolute top-3 right-3 z-20 flex items-center gap-2 rounded-xl bg-emerald-950/90 backdrop-blur-md border border-emerald-500/40 px-3 py-1.5 shadow-lg transition-opacity duration-150 ${
                    splitPos > 88 ? "opacity-25" : "opacity-100"
                  }`}
                >
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                    Compressed {activeExtUpper}
                  </span>
                  <span className="text-xs font-mono font-bold text-white">
                    {compressed
                      ? `${formatBytes(compressed.size)} • .${activeExtUpper.toLowerCase()}`
                      : "Encoding..."}
                  </span>
                </div>

                {/* Pixel-Aligned Image Overlay Wrapper */}
                <div
                  ref={compareContainerRef}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setIsDraggingSplit(true);
                    updateSplitFromClientX(e.clientX);
                  }}
                  onPointerMove={(e) => {
                    if (!isDraggingSplit) return;
                    updateSplitFromClientX(e.clientX);
                  }}
                  onPointerUp={(e) => {
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                      e.currentTarget.releasePointerCapture(e.pointerId);
                    }
                    setIsDraggingSplit(false);
                  }}
                  onPointerCancel={() => setIsDraggingSplit(false)}
                  className="relative inline-block max-w-full overflow-hidden rounded-xl cursor-ew-resize touch-none shadow-2xl"
                >
                  {/* Base Layer: Compressed Output Image (Revealed on Right) */}
                  <img
                    src={compressed ? compressed.url : preview}
                    alt="Compressed output image preview"
                    draggable={false}
                    style={{
                      transform: previewZoom > 1 ? `scale(${previewZoom})` : undefined,
                      transformOrigin: "center center",
                    }}
                    className="block max-h-[440px] max-w-full w-auto h-auto object-contain select-none pointer-events-none transition-transform duration-150"
                  />

                  {/* Top Clipped Layer: Original Image (Revealed on Left from 0% to splitPos%) */}
                  <img
                    src={preview}
                    alt="Original uploaded image preview"
                    draggable={false}
                    style={{
                      clipPath: `inset(0 ${100 - splitPos}% 0 0)`,
                      transform: previewZoom > 1 ? `scale(${previewZoom})` : undefined,
                      transformOrigin: "center center",
                    }}
                    className="absolute inset-0 w-full h-full object-contain select-none pointer-events-none transition-transform duration-150"
                  />

                  {/* Vertical Split Divider Line + Central Handle */}
                  <div
                    style={{ left: `${splitPos}%` }}
                    className="pointer-events-none absolute inset-y-0 z-10 -translate-x-1/2 flex flex-col items-center justify-center"
                  >
                    {/* Crisp Vertical Line */}
                    <div className="w-0.5 h-full bg-white shadow-[0_0_10px_rgba(0,0,0,0.85)]" />

                    {/* Central Circular Drag Handle */}
                    <div className="absolute top-1/2 -translate-y-1/2 h-11 w-11 rounded-full bg-red-600 text-white border-2 border-white shadow-[0_4px_20px_rgba(0,0,0,0.65)] flex items-center justify-center">
                      <MoveHorizontal className="h-5 w-5 stroke-[2.5]" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Central Horizontal Reveal Bar (Slide Left for Full Compressed, Right for Full Original) */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-emerald-600 dark:text-emerald-400">
                    &larr; Slide Left: Full Compressed ({100 - Math.round(splitPos)}% visible)
                  </span>
                  <span className="font-mono text-zinc-500">
                    Split: {Math.round(splitPos)}% / {100 - Math.round(splitPos)}%
                  </span>
                  <span className="text-zinc-700 dark:text-zinc-300">
                    Slide Right: Full Original ({Math.round(splitPos)}% visible) &rarr;
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={0.5}
                  value={splitPos}
                  onChange={(e) => setSplitPos(Number(e.target.value))}
                  aria-label="Before and After Image Comparison Reveal Slider"
                  className="w-full cursor-ew-resize"
                  style={
                    {
                      "--range-progress": `${splitPos.toFixed(2)}%`,
                    } as React.CSSProperties
                  }
                />
              </div>
            </div>
          )}

          {/* Bottom Action Bar */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={download}
              disabled={!compressed || isCompressing}
              className="flex-1 h-14 bg-red-600 hover:bg-red-700 text-white font-extrabold rounded-2xl flex items-center justify-center gap-2.5 text-base sm:text-lg shadow-lg hover:shadow-xl hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 transition-all cursor-pointer"
            >
              <Download className="h-5 w-5" />
              Download Compressed {activeExtUpper} ({compressed ? formatBytes(compressed.size) : "..."})
            </button>
            <button
              type="button"
              onClick={reset}
              className="h-14 px-6 rounded-2xl border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center gap-2 text-base font-bold transition-colors cursor-pointer"
            >
              <RotateCcw className="h-5 w-5" />
              Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
