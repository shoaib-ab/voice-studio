"use client";

import * as React from "react";
import type { Metadata } from "next";
import {
  Upload,
  Download,
  RotateCw,
  RotateCcw,
  FlipHorizontal,
  FlipVertical,
  RefreshCw,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Rotate & Flip Image Online Free — Straighten & Mirror Photos | TheSwiftTools",
  description:
    "Rotate JPG, PNG, and WebP images by 90°, 180°, or custom straighten angles (-45° to +45°) and mirror-flip photos horizontally or vertically online in your browser.",
  alternates: { canonical: "/tools/rotate-image" },
};

export default function RotateImagePage() {
  const [sourceImg, setSourceImg] = React.useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = React.useState<string>("sample-photo");
  const [quadrantDeg, setQuadrantDeg] = React.useState<number>(0);
  const [fineAngleDeg, setFineAngleDeg] = React.useState<number>(0);
  const [flipH, setFlipH] = React.useState<boolean>(false);
  const [flipV, setFlipV] = React.useState<boolean>(false);
  const [bgColor, setBgColor] = React.useState<string>("#09090b");

  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const loadSamplePhoto = React.useCallback(() => {
    const off = document.createElement("canvas");
    off.width = 1000;
    off.height = 700;
    const ctx = off.getContext("2d");
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 1000, 700);
    grad.addColorStop(0, "#0284c7");
    grad.addColorStop(1, "#4f46e5");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1000, 700);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 54px Inter, system-ui, sans-serif";
    ctx.fillText("Horizon & Orientation Test", 140, 320);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(140, 360, 720, 14);

    const img = new Image();
    img.onload = () => {
      setSourceImg(img);
      setFileName("sample-orientation");
    };
    img.src = off.toDataURL("image/jpeg", 0.92);
  }, []);

  React.useEffect(() => {
    loadSamplePhoto();
  }, [loadSamplePhoto]);

  const [exportFormat, setExportFormat] = React.useState<"image/png" | "image/webp" | "image/jpeg">("image/png");

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name.replace(/\.[^.]+$/, ""));
    const lower = file.name.toLowerCase();
    if (file.type === "image/webp" || lower.endsWith(".webp")) {
      setExportFormat("image/webp");
    } else if (file.type === "image/jpeg" || lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
      setExportFormat("image/jpeg");
    } else {
      setExportFormat("image/png");
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setSourceImg(img);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !sourceImg) return;

    const sw = sourceImg.naturalWidth || sourceImg.width || 1000;
    const sh = sourceImg.naturalHeight || sourceImg.height || 700;
    const totalDeg = ((quadrantDeg + fineAngleDeg) % 360 + 360) % 360;
    const rad = (totalDeg * Math.PI) / 180;

    const sin = Math.abs(Math.sin(rad));
    const cos = Math.abs(Math.cos(rad));
    const outW = Math.round(sw * cos + sh * sin);
    const outH = Math.round(sw * sin + sh * cos);

    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, outW, outH);

    ctx.save();
    ctx.translate(outW / 2, outH / 2);
    ctx.rotate(rad);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.drawImage(sourceImg, -sw / 2, -sh / 2, sw, sh);
    ctx.restore();
  }, [sourceImg, quadrantDeg, fineAngleDeg, flipH, flipV, bgColor]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ext = exportFormat === "image/webp" ? "webp" : exportFormat === "image/jpeg" ? "jpg" : "png";
    const a = document.createElement("a");
    a.href = canvas.toDataURL(exportFormat, 0.94);
    a.download = `${fileName}-rotated.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-10">
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-red-600 dark:text-red-400">
          <span>Image Orientation Studio</span>
          <span aria-hidden="true">·</span>
          <span>Lossless Browser Canvas</span>
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-zinc-950 dark:text-zinc-50">
          Rotate &amp; Flip Image Online Free
        </h1>
        <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-300">
          Rotate photos 90° clockwise or counter-clockwise, straighten tilted horizons (-45° to +45°), and mirror-flip images horizontally or vertically.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-lg">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-zinc-800 dark:text-zinc-200 truncate">
              {fileName} ({quadrantDeg + fineAngleDeg}°)
            </span>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="h-4 w-4" />
                <span>Upload Image</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuadrantDeg(0);
                  setFineAngleDeg(0);
                  setFlipH(false);
                  setFlipV(false);
                }}
                className="px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-bold cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-800 flex items-center justify-center p-3 min-h-[360px]">
            <canvas ref={canvasRef} className="max-w-full max-h-[500px] w-auto h-auto rounded-lg" />
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-lg">
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500">
              Quick 90° Rotation
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setQuadrantDeg((d) => (d + 90) % 360)}
                className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-red-500 flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold cursor-pointer"
              >
                <RotateCw className="h-4 w-4 text-red-600" />
                <span>Rotate 90° Right</span>
              </button>
              <button
                type="button"
                onClick={() => setQuadrantDeg((d) => (d - 90 + 360) % 360)}
                className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-red-500 flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold cursor-pointer"
              >
                <RotateCcw className="h-4 w-4 text-red-600" />
                <span>Rotate 90° Left</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500">
              Mirror / Flip Image
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setFlipH((v) => !v)}
                className={`p-3.5 rounded-xl border flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold cursor-pointer ${
                  flipH
                    ? "border-red-600 bg-red-50 dark:bg-red-950/40 text-red-600"
                    : "border-zinc-200 dark:border-zinc-800"
                }`}
              >
                <FlipHorizontal className="h-4 w-4" />
                <span>Flip Horizontal</span>
              </button>
              <button
                type="button"
                onClick={() => setFlipV((v) => !v)}
                className={`p-3.5 rounded-xl border flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold cursor-pointer ${
                  flipV
                    ? "border-red-600 bg-red-50 dark:bg-red-950/40 text-red-600"
                    : "border-zinc-200 dark:border-zinc-800"
                }`}
              >
                <FlipVertical className="h-4 w-4" />
                <span>Flip Vertical</span>
              </button>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold mb-1.5">
              <span>Fine Straighten Angle</span>
              <span className="font-mono">{fineAngleDeg}°</span>
            </div>
            <input
              type="range"
              min={-45}
              max={45}
              step={0.5}
              value={fineAngleDeg}
              onChange={(e) => setFineAngleDeg(Number(e.target.value))}
              className="w-full cursor-pointer"
              style={
                {
                  "--range-progress": `${(((fineAngleDeg + 45) / 90) * 100).toFixed(2)}%`,
                } as React.CSSProperties
              }
            />
          </div>

          <div className="space-y-1.5 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500">
              Output Format
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ["image/png", "PNG (.png)"],
                  ["image/webp", "WebP (.webp)"],
                  ["image/jpeg", "JPG (.jpg)"],
                ] as const
              ).map(([fmt, label]) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setExportFormat(fmt)}
                  className={`py-2 px-2 rounded-lg border text-xs font-bold cursor-pointer ${
                    exportFormat === fmt
                      ? "border-red-600 bg-red-600 text-white"
                      : "border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownload}
            className="w-full py-3.5 px-6 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-sm sm:text-base shadow-md flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="h-5 w-5" />
            <span>
              Download Rotated{" "}
              {exportFormat === "image/webp" ? "WEBP" : exportFormat === "image/jpeg" ? "JPG" : "PNG"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
