"use client";
import * as React from "react";
import { UploadCloud, Sparkles } from "lucide-react";

type DeficiencyType = "normal" | "protanopia" | "deuteranopia" | "tritanopia" | "achromatopsia";

// Simplified color matrix simulation (LMS cone space approximations)
function simulateDeficiency(imageData: ImageData, type: DeficiencyType): ImageData {
  const data = new Uint8ClampedArray(imageData.data);
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i] / 255,
      g = data[i + 1] / 255,
      b = data[i + 2] / 255;
    let nr = r,
      ng = g,
      nb = b;
    if (type === "protanopia") {
      nr = 0.567 * r + 0.433 * g;
      ng = 0.558 * r + 0.442 * g;
      nb = 0.242 * g + 0.758 * b;
    } else if (type === "deuteranopia") {
      nr = 0.625 * r + 0.375 * g;
      ng = 0.7 * r + 0.3 * g;
      nb = 0.3 * g + 0.7 * b;
    } else if (type === "tritanopia") {
      nr = 0.95 * r + 0.05 * g;
      ng = 0.433 * g + 0.567 * b;
      nb = 0.475 * g + 0.525 * b;
    } else if (type === "achromatopsia") {
      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      nr = ng = nb = gray;
    }
    data[i] = Math.round(nr * 255);
    data[i + 1] = Math.round(ng * 255);
    data[i + 2] = Math.round(nb * 255);
  }
  return new ImageData(data, imageData.width, imageData.height);
}

function createVisionTestChartDataUrl(): string {
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 420;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  ctx.fillStyle = "#18181b";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const bands = [
    { label: "Red", color: "#EF4444" },
    { label: "Orange", color: "#F97316" },
    { label: "Amber", color: "#EAB308" },
    { label: "Green", color: "#22C55E" },
    { label: "Teal", color: "#14B8A6" },
    { label: "Blue", color: "#3B82F6" },
    { label: "Violet", color: "#8B5CF6" },
    { label: "Pink", color: "#EC4899" },
  ];

  const pad = 28;
  const w = (canvas.width - pad * 2) / bands.length;
  bands.forEach((b, i) => {
    ctx.fillStyle = b.color;
    ctx.fillRect(pad + i * w, 32, w - 8, 280);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(b.label, pad + i * w + (w - 8) / 2, 345);
  });

  ctx.fillStyle = "#a1a1aa";
  ctx.font = "14px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    "UI Contrast & Traffic Signal Spectrum Test Chart (Red / Green / Blue Cone Comparison)",
    canvas.width / 2,
    390
  );

  return canvas.toDataURL("image/png");
}

const DEFICIENCIES: Array<{ id: DeficiencyType; label: string; desc: string }> = [
  { id: "normal", label: "Normal Vision", desc: "How trichromatic human vision perceives color" },
  { id: "protanopia", label: "Protanopia", desc: "Red-blind (~1% of males) — reduced sensitivity to red light" },
  { id: "deuteranopia", label: "Deuteranopia", desc: "Green-blind (~1% of males) — red and green appear similar" },
  { id: "tritanopia", label: "Tritanopia", desc: "Blue-blind (rare, ~0.01%) — blue and yellow confusion" },
  { id: "achromatopsia", label: "Achromatopsia", desc: "Monochromacy — complete absence of cone color perception" },
];

export function ColorBlindnessTool() {
  const [imageSrc, setImageSrc] = React.useState<string | null>(null);
  const [active, setActive] = React.useState<DeficiencyType>("protanopia");
  const [isDrag, setIsDrag] = React.useState(false);
  const originalRef = React.useRef<HTMLCanvasElement>(null);
  const displayRef = React.useRef<HTMLCanvasElement>(null);

  const loadImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => setImageSrc(e.target?.result as string);
    reader.readAsDataURL(file);
  };

  const applyDeficiency = React.useCallback((type: DeficiencyType) => {
    const orig = originalRef.current;
    const disp = displayRef.current;
    if (!orig || !disp || orig.width === 0) return;
    disp.width = orig.width;
    disp.height = orig.height;
    const ctxOrig = orig.getContext("2d");
    const ctxDisp = disp.getContext("2d");
    if (!ctxOrig || !ctxDisp) return;
    const imgData = ctxOrig.getImageData(0, 0, orig.width, orig.height);
    const simulated = simulateDeficiency(imgData, type);
    ctxDisp.putImageData(simulated, 0, 0);
  }, []);

  React.useEffect(() => {
    if (!imageSrc) return;
    const img = new Image();
    img.onload = () => {
      const orig = originalRef.current;
      if (!orig) return;
      orig.width = img.naturalWidth;
      orig.height = img.naturalHeight;
      orig.getContext("2d")?.drawImage(img, 0, 0);
      applyDeficiency(active);
    };
    img.src = imageSrc;
  }, [imageSrc, active, applyDeficiency]);

  return (
    <div className="w-full space-y-6">
      <canvas ref={originalRef} className="hidden" />

      {!imageSrc ? (
        <div className="space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDrag(true);
            }}
            onDragLeave={() => setIsDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDrag(false);
              if (e.dataTransfer.files?.[0]) loadImage(e.dataTransfer.files[0]);
            }}
            onClick={() => document.getElementById("cb-input")?.click()}
            className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed py-16 px-6 text-center cursor-pointer transition-all ${
              isDrag
                ? "border-red-500 bg-red-50/50 dark:border-red-500 dark:bg-red-950/20"
                : "border-zinc-300 hover:border-red-400 bg-zinc-50/50 dark:border-zinc-700/80 dark:bg-zinc-950/40"
            }`}
          >
            <input
              id="cb-input"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) loadImage(e.target.files[0]);
              }}
            />
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400 shadow-sm mb-4">
              <UploadCloud className="h-8 w-8" />
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              Drop an image to simulate color blindness
            </h3>
            <p className="mt-2 text-base text-zinc-600 dark:text-zinc-400">
              JPG, PNG, WebP • 100% In-Browser Privacy
            </p>
            <div className="mt-5">
              <span className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-red-600 text-white font-bold text-base shadow-sm pointer-events-none">
                Choose Image File
              </span>
            </div>
          </div>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setImageSrc(createVisionTestChartDataUrl())}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:border-red-500 hover:text-red-600 transition-colors shadow-xs cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-red-500" />
              Load Sample Color Vision Spectrum Chart
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Deficiency selector */}
          <div className="flex flex-wrap gap-2.5">
            {DEFICIENCIES.map((d) => (
              <button
                key={d.id}
                onClick={() => setActive(d.id)}
                className={`px-4 py-2 text-sm font-bold rounded-xl border transition-all cursor-pointer ${
                  active === d.id
                    ? "bg-red-600 text-white border-red-600 shadow-xs"
                    : "bg-white text-zinc-700 border-zinc-200 hover:border-zinc-300 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-800"
                }`}
                title={d.desc}
              >
                {d.label}
              </button>
            ))}
          </div>

          {/* Simulated image */}
          <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 overflow-hidden">
            <canvas ref={displayRef} className="w-full" style={{ display: "block" }} />
          </div>

          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>{DEFICIENCIES.find((d) => d.id === active)?.desc}</span>
            <button
              onClick={() => setImageSrc(null)}
              className="font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
            >
              Load a different image
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
