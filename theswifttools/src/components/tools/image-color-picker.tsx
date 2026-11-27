"use client";
import * as React from "react";
import { UploadCloud, Copy, Check, Sparkles } from "lucide-react";

function rgbToHex(r: number, g: number, b: number) {
  return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
}

function rgbToHslString(r: number, g: number, b: number): string {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn: h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6; break;
      case gn: h = ((bn - rn) / d + 2) / 6; break;
      case bn: h = ((rn - gn) / d + 4) / 6; break;
    }
  }
  return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}

function createSampleChartDataUrl(): string {
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 500;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const swatches = [
    ["#EF4444", "#F97316", "#F59E0B", "#EAB308", "#84CC16", "#22C55E"],
    ["#10B981", "#14B8A6", "#06B6D4", "#0EA5E9", "#3B82F6", "#6366F1"],
    ["#8B5CF6", "#A855F7", "#D946EF", "#EC4899", "#F43F5E", "#FB7185"],
    ["#09090B", "#27272A", "#52525B", "#A1A1AA", "#E4E4E7", "#FFFFFF"],
  ];

  const cols = 6;
  const rows = 4;
  const cellW = canvas.width / cols;
  const cellH = canvas.height / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = swatches[r][c];
      ctx.fillRect(c * cellW, r * cellH, cellW, cellH);
    }
  }

  return canvas.toDataURL("image/png");
}

export function ImageColorPickerTool() {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [imageSrc, setImageSrc] = React.useState<string | null>(null);
  const [pickedColor, setPickedColor] = React.useState<{
    hex: string;
    rgb: string;
    hsl: string;
  } | null>(null);
  const [history, setHistory] = React.useState<string[]>([]);
  const [copied, setCopied] = React.useState<string | null>(null);
  const [isDrag, setIsDrag] = React.useState(false);

  const loadImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => setImageSrc(e.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) loadImage(e.target.files[0]);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDrag(false);
    if (e.dataTransfer.files?.[0]) loadImage(e.dataTransfer.files[0]);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = Math.min(canvas.width - 1, Math.max(0, Math.round((e.clientX - rect.left) * scaleX)));
    const y = Math.min(canvas.height - 1, Math.max(0, Math.round((e.clientY - rect.top) * scaleY)));
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const px = ctx.getImageData(x, y, 1, 1).data;
    const hex = rgbToHex(px[0], px[1], px[2]);
    const rgb = `rgb(${px[0]}, ${px[1]}, ${px[2]})`;
    const hsl = rgbToHslString(px[0], px[1], px[2]);
    setPickedColor({ hex, rgb, hsl });
    setHistory((prev) => [hex, ...prev.filter((h) => h !== hex)].slice(0, 8));
  };

  // Draw image to canvas when imageSrc changes
  React.useEffect(() => {
    if (!imageSrc) return;
    const img = new Image();
    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");
      ctx?.drawImage(img, 0, 0);
      // Automatically sample center pixel on load
      if (ctx) {
        const px = ctx.getImageData(
          Math.floor(img.naturalWidth / 2),
          Math.floor(img.naturalHeight / 2),
          1,
          1
        ).data;
        const hex = rgbToHex(px[0], px[1], px[2]);
        setPickedColor({
          hex,
          rgb: `rgb(${px[0]}, ${px[1]}, ${px[2]})`,
          hsl: rgbToHslString(px[0], px[1], px[2]),
        });
      }
    };
    img.src = imageSrc;
  }, [imageSrc]);

  const copy = (val: string) => {
    navigator.clipboard.writeText(val);
    setCopied(val);
    setTimeout(() => setCopied(null), 1500);
  };

  return (
    <div className="w-full space-y-6">
      {!imageSrc ? (
        <div className="space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDrag(true);
            }}
            onDragLeave={() => setIsDrag(false)}
            onDrop={handleDrop}
            onClick={() => document.getElementById("img-color-input")?.click()}
            className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed py-16 px-6 text-center cursor-pointer transition-all ${
              isDrag
                ? "border-red-500 bg-red-50/40 dark:border-red-400 dark:bg-red-950/20"
                : "border-zinc-300 hover:border-red-400 bg-zinc-50/50 dark:border-zinc-700/80 dark:bg-zinc-950/40"
            }`}
          >
            <input
              id="img-color-input"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400 shadow-sm mb-4">
              <UploadCloud className="h-8 w-8" />
            </div>
            <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              Drop an image here, or{" "}
              <span className="text-red-600 dark:text-red-400 underline underline-offset-4">
                browse files
              </span>
            </h3>
            <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              JPG, PNG, WebP, GIF • Click any pixel to inspect its exact HEX, RGB &amp; HSL color
            </p>
          </div>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setImageSrc(createSampleChartDataUrl())}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:border-red-500 hover:text-red-600 transition-colors shadow-xs cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-red-500" />
              Load Sample 24-Swatch Color Chart
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 overflow-hidden bg-zinc-950/5">
            <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              className="w-full cursor-crosshair max-h-[500px] object-contain"
              style={{ display: "block" }}
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              Click any pixel on the image to sample its color
            </span>
            <button
              onClick={() => {
                setImageSrc(null);
                setPickedColor(null);
              }}
              className="text-xs font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
            >
              Load a different image
            </button>
          </div>
        </div>
      )}

      {pickedColor && (
        <div className="rounded-2xl border border-zinc-200/80 bg-white dark:border-zinc-800/80 dark:bg-zinc-900/60 shadow-sm p-5 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div
              className="h-16 w-16 rounded-xl border border-zinc-200 dark:border-zinc-700 shrink-0 shadow-sm"
              style={{ backgroundColor: pickedColor.hex }}
            />
            <div className="flex-1 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Sampled Pixel Color
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: "HEX", value: pickedColor.hex },
                  { label: "RGB", value: pickedColor.rgb },
                  { label: "HSL", value: pickedColor.hsl },
                ].map(({ label, value }) => (
                  <button
                    key={label}
                    onClick={() => copy(value)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-mono font-bold text-zinc-900 dark:text-zinc-100 hover:border-red-400 transition-colors cursor-pointer"
                  >
                    <span className="text-[10px] text-zinc-400 mr-0.5">{label}</span>
                    {value}
                    {copied === value ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-zinc-400" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {history.length > 1 && (
            <div className="flex items-center gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Recent Picks:
              </span>
              {history.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => copy(h)}
                  className="h-6 w-6 rounded-md border border-black/15 dark:border-white/15 cursor-pointer hover:scale-110 transition-transform"
                  style={{ backgroundColor: h }}
                  title={`Copy ${h}`}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
