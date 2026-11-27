"use client";

import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Upload,
  Download,
  Type,
  Image as ImageIcon,
  Grid,
  RotateCw,
  RefreshCw,
  Check,
  Sparkles,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Add Watermark & Text to Image Online Free — Logo & Tiled Protection | TheSwiftTools",
  description:
    "Add custom text or transparent PNG logo watermarks to JPG, PNG, and WebP photos online for free. Choose corner placement or full diagonal tiled grid protection — 100% private in your browser.",
  alternates: { canonical: "/tools/add-watermark-to-image" },
};

type PositionPreset =
  | "top-left"
  | "top-center"
  | "top-right"
  | "center-left"
  | "center"
  | "center-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

export default function AddWatermarkToImagePage() {
  const [sourceImg, setSourceImg] = React.useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = React.useState<string>("sample-photo.jpg");
  const [watermarkMode, setWatermarkMode] = React.useState<"text" | "logo">("text");

  // Text watermark state
  const [text, setText] = React.useState<string>("© TheSwiftTools · Do Not Copy");
  const [fontSizePct, setFontSizePct] = React.useState<number>(4.5);
  const [textColor, setTextColor] = React.useState<string>("#ffffff");
  const [strokeColor, setStrokeColor] = React.useState<string>("#000000");
  const [enableStroke, setEnableStroke] = React.useState<boolean>(true);
  const [enableBgBox, setEnableBgBox] = React.useState<boolean>(false);

  // Logo watermark state
  const [logoImg, setLogoImg] = React.useState<HTMLImageElement | null>(null);
  const [logoScalePct, setLogoScalePct] = React.useState<number>(22);

  // Shared placement & style state
  const [tiledGrid, setTiledGrid] = React.useState<boolean>(false);
  const [tileSpacingPct, setTileSpacingPct] = React.useState<number>(28);
  const [position, setPosition] = React.useState<PositionPreset>("bottom-right");
  const [opacityPct, setOpacityPct] = React.useState<number>(75);
  const [rotationDeg, setRotationDeg] = React.useState<number>(0);
  const [exportFormat, setExportFormat] = React.useState<"image/png" | "image/jpeg" | "image/webp">("image/jpeg");

  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const photoInputRef = React.useRef<HTMLInputElement | null>(null);
  const logoInputRef = React.useRef<HTMLInputElement | null>(null);

  // Generate a crisp built-in sample photo on first mount
  const loadSamplePhoto = React.useCallback(() => {
    const off = document.createElement("canvas");
    off.width = 1200;
    off.height = 800;
    const ctx = off.getContext("2d");
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 1200, 800);
    grad.addColorStop(0, "#0f172a");
    grad.addColorStop(0.5, "#1e3a8a");
    grad.addColorStop(1, "#be123c");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 800);

    // Sun & mountains illustration
    ctx.fillStyle = "rgba(251, 191, 36, 0.85)";
    ctx.beginPath();
    ctx.arc(880, 250, 110, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#090d16";
    ctx.beginPath();
    ctx.moveTo(0, 800);
    ctx.lineTo(0, 540);
    ctx.lineTo(340, 310);
    ctx.lineTo(660, 560);
    ctx.lineTo(940, 340);
    ctx.lineTo(1200, 520);
    ctx.lineTo(1200, 800);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = "bold 46px Inter, system-ui, sans-serif";
    ctx.fillText("Sample Portfolio Photography", 70, 110);

    const img = new Image();
    img.onload = () => {
      setSourceImg(img);
      setFileName("sample-portfolio-photo.jpg");
    };
    img.src = off.toDataURL("image/jpeg", 0.92);
  }, []);

  React.useEffect(() => {
    loadSamplePhoto();
  }, [loadSamplePhoto]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name.replace(/\.[^.]+$/, ""));
    const lower = file.name.toLowerCase();
    if (file.type === "image/webp" || lower.endsWith(".webp")) {
      setExportFormat("image/webp");
    } else if (file.type === "image/png" || lower.endsWith(".png")) {
      setExportFormat("image/png");
    } else {
      setExportFormat("image/jpeg");
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setSourceImg(img);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setLogoImg(img);
      setWatermarkMode("logo");
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  // Render watermarked canvas whenever settings change
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !sourceImg) return;
    const w = sourceImg.naturalWidth || sourceImg.width || 1200;
    const h = sourceImg.naturalHeight || sourceImg.height || 800;
    canvas.width = w;
    canvas.height = h;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(sourceImg, 0, 0, w, h);

    ctx.save();
    ctx.globalAlpha = Math.max(0.05, Math.min(1, opacityPct / 100));

    const drawStampAt = (cx: number, cy: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      const effectiveAngle = tiledGrid && rotationDeg === 0 ? -30 : rotationDeg;
      if (effectiveAngle !== 0) {
        ctx.rotate((effectiveAngle * Math.PI) / 180);
      }

      if (watermarkMode === "logo" && logoImg) {
        const targetLogoW = Math.max(32, (w * logoScalePct) / 100);
        const targetLogoH =
          (logoImg.naturalHeight / Math.max(1, logoImg.naturalWidth)) * targetLogoW;
        ctx.drawImage(logoImg, -targetLogoW / 2, -targetLogoH / 2, targetLogoW, targetLogoH);
      } else {
        const pxSize = Math.max(14, Math.round((Math.min(w, h) * fontSizePct) / 100));
        ctx.font = `800 ${pxSize}px Inter, system-ui, -apple-system, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const metrics = ctx.measureText(text || "© Watermark");
        const padX = pxSize * 0.55;
        const padY = pxSize * 0.35;

        if (enableBgBox) {
          ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
          ctx.beginPath();
          ctx.roundRect(
            -metrics.width / 2 - padX,
            -pxSize / 2 - padY,
            metrics.width + padX * 2,
            pxSize + padY * 2,
            Math.max(6, pxSize * 0.22),
          );
          ctx.fill();
        }

        if (enableStroke) {
          ctx.strokeStyle = strokeColor;
          ctx.lineWidth = Math.max(2, pxSize * 0.12);
          ctx.lineJoin = "round";
          ctx.strokeText(text || "© Watermark", 0, 0);
        }

        ctx.fillStyle = textColor;
        ctx.fillText(text || "© Watermark", 0, 0);
      }

      ctx.restore();
    };

    if (tiledGrid) {
      const step = Math.max(110, Math.round((Math.min(w, h) * tileSpacingPct) / 100));
      for (let y = -step; y < h + step; y += step) {
        for (let x = -step; x < w + step; x += step) {
          drawStampAt(x, y);
        }
      }
    } else {
      const marginX = Math.max(40, w * 0.16);
      const marginY = Math.max(36, h * 0.09);
      let cx = w / 2;
      let cy = h / 2;
      if (position.includes("left")) cx = marginX;
      if (position.includes("right")) cx = w - marginX;
      if (position.includes("top")) cy = marginY;
      if (position.includes("bottom")) cy = h - marginY;
      drawStampAt(cx, cy);
    }

    ctx.restore();
  }, [
    sourceImg,
    watermarkMode,
    text,
    fontSizePct,
    textColor,
    strokeColor,
    enableStroke,
    enableBgBox,
    logoImg,
    logoScalePct,
    tiledGrid,
    tileSpacingPct,
    position,
    opacityPct,
    rotationDeg,
  ]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ext =
      exportFormat === "image/png" ? "png" : exportFormat === "image/webp" ? "webp" : "jpg";
    const dataUrl = canvas.toDataURL(exportFormat, 0.92);
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${fileName.replace(/\.[^.]+$/, "")}-watermarked.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-10">
      {/* Breadcrumb & Hero */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-red-600 dark:text-red-400">
          <span>Image Protection Studio</span>
          <span aria-hidden="true">·</span>
          <span>100% Client-Side Browser Canvas</span>
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-zinc-950 dark:text-zinc-50">
          Add Watermark &amp; Text to Image Online
        </h1>
        <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-300">
          Protect your photography, documents, and product images with custom copyright text, transparent PNG logos, or diagonal tiled watermarks.
        </p>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Live Canvas Preview */}
        <div className="lg:col-span-7 space-y-4 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-bold text-zinc-800 dark:text-zinc-200 truncate">
              {fileName}
            </span>
            <div className="flex items-center gap-2">
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="h-4 w-4" />
                <span>Upload Photo</span>
              </button>
              <button
                type="button"
                onClick={loadSamplePhoto}
                className="px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                Sample Photo
              </button>
            </div>
          </div>

          <div className="rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-800 flex items-center justify-center p-2">
            <canvas ref={canvasRef} className="max-w-full max-h-[520px] w-auto h-auto rounded-lg" />
          </div>
        </div>

        {/* Right: Watermark Controls */}
        <div className="lg:col-span-5 space-y-5 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-lg">
          {/* Mode Switcher */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => setWatermarkMode("text")}
              className={`py-2 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer ${
                watermarkMode === "text"
                  ? "bg-white dark:bg-zinc-950 text-zinc-950 dark:text-white shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400"
              }`}
            >
              <Type className="h-4 w-4" />
              <span>Text Watermark</span>
            </button>
            <button
              type="button"
              onClick={() => setWatermarkMode("logo")}
              className={`py-2 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer ${
                watermarkMode === "logo"
                  ? "bg-white dark:bg-zinc-950 text-zinc-950 dark:text-white shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400"
              }`}
            >
              <ImageIcon className="h-4 w-4" />
              <span>Logo / PNG Image</span>
            </button>
          </div>

          {watermarkMode === "text" ? (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-400 mb-1">
                  Watermark Text
                </label>
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="© Your Name / Brand"
                  className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3.5 py-2.5 text-sm font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-400 mb-1">
                    Text Color
                  </label>
                  <input
                    type="color"
                    value={textColor}
                    onChange={(e) => setTextColor(e.target.value)}
                    className="h-10 w-full rounded-xl cursor-pointer border border-zinc-300 dark:border-zinc-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-400 mb-1">
                    Outline Color
                  </label>
                  <input
                    type="color"
                    value={strokeColor}
                    onChange={(e) => setStrokeColor(e.target.value)}
                    className="h-10 w-full rounded-xl cursor-pointer border border-zinc-300 dark:border-zinc-700"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold mb-1.5">
                  <span>Font Size</span>
                  <span className="font-mono">{fontSizePct.toFixed(1)}%</span>
                </div>
                <input
                  type="range"
                  min={1.5}
                  max={12}
                  step={0.5}
                  value={fontSizePct}
                  onChange={(e) => setFontSizePct(Number(e.target.value))}
                  className="w-full cursor-pointer"
                  style={
                    {
                      "--range-progress": `${(((fontSizePct - 1.5) / (12 - 1.5)) * 100).toFixed(2)}%`,
                    } as React.CSSProperties
                  }
                />
              </div>

              <div className="flex flex-wrap gap-4 text-xs font-bold">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableStroke}
                    onChange={(e) => setEnableStroke(e.target.checked)}
                    className="h-4 w-4 accent-red-600 rounded"
                  />
                  <span>Contrast Stroke</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableBgBox}
                    onChange={(e) => setEnableBgBox(e.target.checked)}
                    className="h-4 w-4 accent-red-600 rounded"
                  />
                  <span>Dark Pill Backdrop</span>
                </label>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="w-full py-3 px-4 rounded-xl border-2 border-dashed border-zinc-300 dark:border-zinc-700 hover:border-red-500 text-xs font-bold text-zinc-700 dark:text-zinc-200 cursor-pointer"
              >
                {logoImg ? "Change Uploaded Logo PNG" : "Click to Upload Transparent PNG Logo"}
              </button>
              <div>
                <div className="flex justify-between text-xs font-bold mb-1.5">
                  <span>Logo Width Scale</span>
                  <span className="font-mono">{logoScalePct}%</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={60}
                  value={logoScalePct}
                  onChange={(e) => setLogoScalePct(Number(e.target.value))}
                  className="w-full cursor-pointer"
                  style={
                    {
                      "--range-progress": `${(((logoScalePct - 5) / (60 - 5)) * 100).toFixed(2)}%`,
                    } as React.CSSProperties
                  }
                />
              </div>
            </div>
          )}

          {/* Placement: Single Position vs Tiled Grid */}
          <div className="space-y-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <label className="flex items-center justify-between p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 cursor-pointer">
              <div className="flex items-center gap-2">
                <Grid className="h-4 w-4 text-red-600" />
                <span className="text-xs font-extrabold">Diagonal Tiled Protection Grid</span>
              </div>
              <input
                type="checkbox"
                checked={tiledGrid}
                onChange={(e) => setTiledGrid(e.target.checked)}
                className="h-4 w-4 accent-red-600 rounded"
              />
            </label>

            {!tiledGrid && (
              <div>
                <div className="text-xs font-bold text-zinc-500 mb-1.5">Watermark Position</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      "top-left",
                      "top-center",
                      "top-right",
                      "center-left",
                      "center",
                      "center-right",
                      "bottom-left",
                      "bottom-center",
                      "bottom-right",
                    ] as PositionPreset[]
                  ).map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => setPosition(pos)}
                      className={`py-2 px-2 rounded-lg border text-[11px] font-bold capitalize cursor-pointer ${
                        position === pos
                          ? "border-red-600 bg-red-600 text-white"
                          : "border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                      }`}
                    >
                      {pos.replace("-", " ")}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div className="flex justify-between text-xs font-bold mb-1.5">
                <span>Opacity</span>
                <span className="font-mono">{opacityPct}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={opacityPct}
                onChange={(e) => setOpacityPct(Number(e.target.value))}
                className="w-full cursor-pointer"
                style={
                  {
                    "--range-progress": `${(((opacityPct - 10) / (100 - 10)) * 100).toFixed(2)}%`,
                  } as React.CSSProperties
                }
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold mb-1.5">
                <span>Rotation Angle</span>
                <span className="font-mono">{rotationDeg}°</span>
              </div>
              <input
                type="range"
                min={-90}
                max={90}
                value={rotationDeg}
                onChange={(e) => setRotationDeg(Number(e.target.value))}
                className="w-full cursor-pointer"
                style={
                  {
                    "--range-progress": `${(((rotationDeg + 90) / 180) * 100).toFixed(2)}%`,
                  } as React.CSSProperties
                }
              />
            </div>

            {/* Export Image Format */}
            <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <div className="text-xs font-bold text-zinc-500 mb-1.5">Output Format</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ["image/jpeg", "JPG (.jpg)"],
                    ["image/webp", "WebP (.webp)"],
                    ["image/png", "PNG (.png)"],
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
          </div>

          <button
            type="button"
            onClick={handleDownload}
            className="w-full py-3.5 px-6 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-sm sm:text-base shadow-md flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="h-5 w-5" />
            <span>
              Download Watermarked{" "}
              {exportFormat === "image/webp" ? "WEBP" : exportFormat === "image/png" ? "PNG" : "JPG"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
