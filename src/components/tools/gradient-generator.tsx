"use client";
import * as React from "react";
import { Copy, Check, Plus, Trash2, RefreshCw, Download } from "lucide-react";

interface ColorStop {
  id: string;
  color: string;
  opacity: number; // 0..100
  position: number;
}

function uid() {
  return Math.random().toString(36).substring(2, 9);
}

function randomColor() {
  return (
    "#" +
    Math.floor(Math.random() * 0xffffff)
      .toString(16)
      .padStart(6, "0")
  );
}

function hexAndOpacityToCss(hex: string, opacity: number): string {
  if (opacity >= 100) return hex;
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return hex;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${Number((opacity / 100).toFixed(2))})`;
}

function buildGradientCSS(
  type: "linear" | "radial" | "conic",
  angle: number,
  stops: ColorStop[]
) {
  const sorted = [...stops].sort((a, b) => a.position - b.position);
  const stopStr = sorted
    .map((s) => `${hexAndOpacityToCss(s.color, s.opacity)} ${s.position}%`)
    .join(", ");
  if (type === "linear") return `linear-gradient(${angle}deg, ${stopStr})`;
  if (type === "conic") return `conic-gradient(from ${angle}deg, ${stopStr})`;
  return `radial-gradient(circle, ${stopStr})`;
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = React.useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 hover:border-zinc-300 dark:hover:border-zinc-600 transition-colors cursor-pointer shadow-xs"
    >
      {copied ? (
        <Check className="h-4 w-4 text-emerald-500" />
      ) : (
        <Copy className="h-4 w-4" />
      )}
      {copied ? "Copied!" : "Copy CSS"}
    </button>
  );
}

const PRESET_GRADIENTS: Array<{
  name: string;
  angle: number;
  colors: [string, string];
}> = [
  { name: "Indigo Rose", angle: 135, colors: ["#6366F1", "#EC4899"] },
  { name: "Sunset Ember", angle: 120, colors: ["#EF4444", "#F59E0B"] },
  { name: "Ocean Breeze", angle: 90, colors: ["#06B6D4", "#3B82F6"] },
  { name: "Emerald Mint", angle: 145, colors: ["#10B981", "#047857"] },
  { name: "Midnight Neon", angle: 135, colors: ["#0F172A", "#7C3AED"] },
];

const CHECKERBOARD_BG =
  "repeating-conic-gradient(#e4e4e7 0% 25%, #ffffff 0% 50%) 50% / 16px 16px";

export function GradientGeneratorTool() {
  const [type, setType] = React.useState<"linear" | "radial" | "conic">(
    "linear"
  );
  const [angle, setAngle] = React.useState(135);
  const [stops, setStops] = React.useState<ColorStop[]>([
    { id: uid(), color: "#6366f1", opacity: 100, position: 0 },
    { id: uid(), color: "#ec4899", opacity: 100, position: 100 },
  ]);

  const gradient = buildGradientCSS(type, angle, stops);
  const linearTrackPreview = buildGradientCSS("linear", 90, stops);
  const cssOutput = `background: ${gradient};`;

  const addStop = () => {
    const mid =
      Math.round(
        (stops[0]?.position + stops[stops.length - 1]?.position) / 2
      ) || 50;
    setStops((prev) => [
      ...prev,
      { id: uid(), color: randomColor(), opacity: 100, position: mid },
    ]);
  };

  const removeStop = (id: string) => {
    if (stops.length <= 2) return;
    setStops((prev) => prev.filter((s) => s.id !== id));
  };

  const updateStop = (
    id: string,
    key: keyof ColorStop,
    value: string | number
  ) => {
    setStops((prev) =>
      prev.map((s) => (s.id === id ? { ...s, [key]: value } : s))
    );
  };

  const randomGradient = () => {
    const count = Math.floor(Math.random() * 2) + 2;
    setStops(
      Array.from({ length: count }, (_, i) => ({
        id: uid(),
        color: randomColor(),
        opacity: 100,
        position: Math.round((i / (count - 1)) * 100),
      }))
    );
    setAngle(Math.round(Math.random() * 360));
  };

  const downloadGradient = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const sorted = [...stops].sort((a, b) => a.position - b.position);
    let grad: CanvasGradient;
    if (type === "linear" || type === "conic") {
      const rad = (angle - 90) * (Math.PI / 180);
      const x1 = 0.5 - 0.5 * Math.cos(rad),
        y1 = 0.5 - 0.5 * Math.sin(rad);
      const x2 = 0.5 + 0.5 * Math.cos(rad),
        y2 = 0.5 + 0.5 * Math.sin(rad);
      grad = ctx.createLinearGradient(
        x1 * 1200,
        y1 * 630,
        x2 * 1200,
        y2 * 630
      );
    } else {
      grad = ctx.createRadialGradient(600, 315, 0, 600, 315, 600);
    }
    sorted.forEach((s) =>
      grad.addColorStop(
        s.position / 100,
        hexAndOpacityToCss(s.color, s.opacity)
      )
    );
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 630);
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = "gradient.png";
    a.click();
  };

  return (
    <div className="w-full space-y-6">
      {/* Live preview over checkerboard for transparency support */}
      <div
        className="w-full h-48 sm:h-64 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 shadow-sm overflow-hidden"
        style={{ background: CHECKERBOARD_BG }}
      >
        <div
          className="w-full h-full transition-all duration-300"
          style={{ background: gradient }}
        />
      </div>

      {/* Controls */}
      <div className="rounded-2xl border border-zinc-200/80 bg-white dark:border-zinc-800/80 dark:bg-zinc-900/60 shadow-sm p-6 space-y-5">
        {/* Preset Gradients */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mr-1">
            Presets:
          </span>
          {PRESET_GRADIENTS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => {
                setAngle(preset.angle);
                setStops([
                  { id: uid(), color: preset.colors[0], opacity: 100, position: 0 },
                  {
                    id: uid(),
                    color: preset.colors[1],
                    opacity: 100,
                    position: 100,
                  },
                ]);
              }}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 hover:border-zinc-400 text-xs font-semibold text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
            >
              <span
                className="h-3.5 w-3.5 rounded-full border border-black/10"
                style={{
                  background: `linear-gradient(135deg, ${preset.colors[0]}, ${preset.colors[1]})`,
                }}
              />
              {preset.name}
            </button>
          ))}
        </div>

        {/* Type + angle */}
        <div className="flex flex-col sm:flex-row gap-5">
          <div className="space-y-2">
            <label className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
              Gradient Type
            </label>
            <div className="flex gap-2">
              {(["linear", "radial", "conic"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`h-11 px-4 text-sm font-bold rounded-xl border transition-all cursor-pointer ${
                    type === t
                      ? "bg-red-600 text-white border-red-600 shadow-xs"
                      : "bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700"
                  }`}
                >
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {(type === "linear" || type === "conic") && (
            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                  Direction Angle:{" "}
                  <span className="font-mono text-zinc-900 dark:text-zinc-100">
                    {angle}°
                  </span>
                </label>
                <div className="flex gap-1">
                  {[45, 90, 135, 180].map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => setAngle(deg)}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold border transition-colors cursor-pointer ${
                        angle === deg
                          ? "bg-red-600 text-white border-red-600"
                          : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700"
                      }`}
                    >
                      {deg}°
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                value={angle}
                onChange={(e) => setAngle(Number(e.target.value))}
                aria-label="Gradient direction angle"
                className="w-full h-3 rounded-full appearance-none cursor-pointer border border-zinc-300 dark:border-zinc-700"
                style={{
                  background: `linear-gradient(to right, #dc2626 0%, #dc2626 ${(angle / 360) * 100}%, #e4e4e7 ${(angle / 360) * 100}%, #e4e4e7 100%)`,
                  ["--slider-thumb-color" as any]: "#dc2626",
                }}
              />
            </div>
          )}
        </div>

        {/* Color stops with Position AND Opacity sliders */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
              Color Stops & Opacity
            </label>
            <button
              type="button"
              onClick={addStop}
              className="flex items-center gap-1.5 text-sm font-bold text-zinc-700 dark:text-zinc-300 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add Stop
            </button>
          </div>
          <div className="space-y-2.5">
            {stops.map((stop) => (
              <div
                key={stop.id}
                className="flex flex-col sm:flex-row sm:items-center gap-3 p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/40"
              >
                <div className="flex items-center gap-2.5">
                  <label className="relative h-9 w-9 rounded-lg overflow-hidden border border-zinc-300 dark:border-zinc-700 cursor-pointer shrink-0 shadow-xs">
                    <input
                      type="color"
                      value={stop.color}
                      onChange={(e) =>
                        updateStop(stop.id, "color", e.target.value)
                      }
                      className="absolute inset-0 opacity-0 cursor-pointer"
                      title="Pick stop color"
                    />
                    <span
                      className="block w-full h-full"
                      style={{ backgroundColor: stop.color }}
                    />
                  </label>
                  <input
                    type="text"
                    value={stop.color.toUpperCase()}
                    onChange={(e) => {
                      const v = e.target.value.startsWith("#")
                        ? e.target.value
                        : `#${e.target.value}`;
                      if (/^#[0-9a-fA-F]{0,6}$/.test(v)) {
                        updateStop(stop.id, "color", v);
                      }
                    }}
                    maxLength={7}
                    className="h-9 w-24 px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-mono font-bold text-zinc-800 dark:text-zinc-200 uppercase"
                  />
                </div>

                {/* Position Slider */}
                <div className="flex-1 flex items-center gap-2">
                  <span className="text-[11px] font-bold text-zinc-500 w-10">
                    Pos
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={stop.position}
                    onChange={(e) =>
                      updateStop(stop.id, "position", Number(e.target.value))
                    }
                    aria-label="Color stop position percentage"
                    className="flex-1 h-3 rounded-full appearance-none cursor-pointer border border-zinc-300 dark:border-zinc-700"
                    style={{
                      background: linearTrackPreview,
                      ["--slider-thumb-color" as any]: stop.color,
                    }}
                  />
                  <span className="text-xs font-mono font-bold text-zinc-600 dark:text-zinc-400 w-10 text-right">
                    {stop.position}%
                  </span>
                </div>

                {/* Opacity Slider */}
                <div className="sm:w-44 flex items-center gap-2">
                  <span className="text-[11px] font-bold text-zinc-500 w-12">
                    Alpha
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={stop.opacity}
                    onChange={(e) =>
                      updateStop(stop.id, "opacity", Number(e.target.value))
                    }
                    aria-label="Color stop opacity percentage"
                    className="flex-1 h-3 rounded-full appearance-none cursor-pointer border border-zinc-300 dark:border-zinc-700"
                    style={{
                      background: `linear-gradient(to right, transparent, ${stop.color})`,
                      ["--slider-thumb-color" as any]: stop.color,
                    }}
                  />
                  <span className="text-xs font-mono font-bold text-zinc-600 dark:text-zinc-400 w-10 text-right">
                    {stop.opacity}%
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => removeStop(stop.id)}
                  disabled={stops.length <= 2}
                  className="self-end sm:self-center p-1.5 rounded-lg text-zinc-400 hover:text-red-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  title="Remove color stop"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Output */}
      <div className="rounded-2xl border border-zinc-200/80 bg-white dark:border-zinc-800/80 dark:bg-zinc-900/60 shadow-sm p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-wider">
            CSS Output
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={randomGradient}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-red-600 hover:border-red-500 transition-colors shadow-xs cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              Random
            </button>
            <button
              type="button"
              onClick={downloadGradient}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-red-600 hover:border-red-500 transition-colors shadow-xs cursor-pointer"
            >
              <Download className="h-4 w-4" />
              PNG
            </button>
            <CopyButton value={cssOutput} />
          </div>
        </div>
        <pre className="text-sm font-mono bg-zinc-50 dark:bg-zinc-950/60 rounded-xl p-4 text-zinc-800 dark:text-zinc-200 overflow-x-auto whitespace-pre-wrap break-all border border-zinc-100 dark:border-zinc-800 leading-relaxed">
          {cssOutput}
        </pre>
      </div>
    </div>
  );
}
