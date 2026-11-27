"use client";
import * as React from "react";
import { Copy, Check, RefreshCw } from "lucide-react";

function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return { h: 239, s: 84, l: 67 };
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b);
  let h = 0,
    s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      case b:
        h = ((r - g) / d + 4) / 6;
        break;
    }
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hslToHex(h: number, s: number, l: number): string {
  const sl = s / 100,
    ll = l / 100;
  const c = (1 - Math.abs(2 * ll - 1)) * sl;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ll - c / 2;
  let r = 0,
    g = 0,
    b = 0;
  if (h < 60) {
    r = c;
    g = x;
  } else if (h < 120) {
    r = x;
    g = c;
  } else if (h < 180) {
    g = c;
    b = x;
  } else if (h < 240) {
    g = x;
    b = c;
  } else if (h < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }
  const toHex = (n: number) =>
    Math.min(255, Math.max(0, Math.round((n + m) * 255)))
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function generateScale(hex: string): Array<{ shade: number; hex: string; textColor: string }> {
  const { h, s } = hexToHsl(hex);
  const shades = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
  return shades.map((shade) => {
    const l = Math.round(96 - (shade / 1000) * 90);
    const colorHex = hslToHex(h, s, Math.max(5, Math.min(96, l)));
    return { shade, hex: colorHex, textColor: l > 52 ? "#18181b" : "#ffffff" };
  });
}

function Swatch({
  shade,
  hex,
  textColor,
}: {
  shade: number;
  hex: string;
  textColor: string;
}) {
  const [copied, setCopied] = React.useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard.writeText(hex);
        setCopied(true);
        setTimeout(() => setCopied(false), 1200);
      }}
      className="flex items-center justify-between px-4 py-3 rounded-xl transition-all hover:scale-[1.005] active:scale-[0.995] cursor-pointer w-full text-left border border-black/5 dark:border-white/5"
      style={{ backgroundColor: hex }}
    >
      <div className="flex items-center gap-4">
        <span className="text-xs font-extrabold w-10" style={{ color: textColor }}>
          {shade}
        </span>
        <span className="text-xs sm:text-sm font-mono font-bold" style={{ color: textColor }}>
          {hex}
        </span>
      </div>
      <span className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: textColor }}>
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5" />
            <span>Copied</span>
          </>
        ) : (
          <Copy className="h-3.5 w-3.5 opacity-75" />
        )}
      </span>
    </button>
  );
}

export function ShadesTintsTool() {
  const [color, setColor] = React.useState("#6366F1");
  const [copiedMode, setCopiedMode] = React.useState<"css" | "tailwind" | null>(null);
  const hsl = hexToHsl(color);
  const scale = generateScale(color);

  const copyCssVars = () => {
    const css = `:root {\n${scale.map((s) => `  --color-brand-${s.shade}: ${s.hex};`).join("\n")}\n}`;
    navigator.clipboard.writeText(css);
    setCopiedMode("css");
    setTimeout(() => setCopiedMode(null), 1500);
  };

  const copyTailwindJson = () => {
    const obj = Object.fromEntries(scale.map((s) => [s.shade, s.hex]));
    navigator.clipboard.writeText(JSON.stringify({ brand: obj }, null, 2));
    setCopiedMode("tailwind");
    setTimeout(() => setCopiedMode(null), 1500);
  };

  return (
    <div className="w-full space-y-6">
      <div className="rounded-2xl border border-zinc-200/80 bg-white dark:border-zinc-800/80 dark:bg-zinc-900/60 shadow-sm p-6 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-3">
            <label className="relative h-12 w-12 rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-700 cursor-pointer shrink-0 shadow-xs">
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value.toUpperCase())}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
              <span className="block w-full h-full" style={{ backgroundColor: color }} />
            </label>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                Base Brand Color
              </label>
              <input
                type="text"
                value={color.toUpperCase()}
                onChange={(e) => {
                  const v = e.target.value.startsWith("#") ? e.target.value : `#${e.target.value}`;
                  if (/^#[0-9a-fA-F]{6}$/.test(v)) setColor(v.toUpperCase());
                }}
                maxLength={7}
                className="h-10 w-36 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono font-bold text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-red-500 uppercase"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                const rand =
                  "#" +
                  Math.floor(Math.random() * 0xffffff)
                    .toString(16)
                    .padStart(6, "0")
                    .toUpperCase();
                setColor(rand);
              }}
              className="h-10 px-3.5 mt-5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:border-red-500 flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Random
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={copyCssVars}
              className="h-10 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:border-red-500 flex items-center gap-1.5 cursor-pointer"
            >
              {copiedMode === "css" ? (
                <Check className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedMode === "css" ? "Copied CSS!" : "Copy CSS Variables"}
            </button>
            <button
              type="button"
              onClick={copyTailwindJson}
              className="h-10 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:border-red-500 flex items-center gap-1.5 cursor-pointer"
            >
              {copiedMode === "tailwind" ? (
                <Check className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedMode === "tailwind" ? "Copied Tailwind JSON!" : "Copy Tailwind Scale"}
            </button>
          </div>
        </div>

        {/* Hue & Saturation Sliders */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-bold text-zinc-600 dark:text-zinc-400">
              <span>Hue</span>
              <span className="font-mono">{hsl.h}°</span>
            </div>
            <input
              type="range"
              min={0}
              max={360}
              value={hsl.h}
              onChange={(e) => setColor(hslToHex(Number(e.target.value), hsl.s, hsl.l))}
              aria-label="Hue slider"
              className="w-full h-3 rounded-full appearance-none cursor-pointer border border-zinc-300 dark:border-zinc-700"
              style={{
                background:
                  "linear-gradient(to right, #ef4444 0%, #eab308 17%, #22c55e 33%, #06b6d4 50%, #3b82f6 67%, #a855f7 83%, #ef4444 100%)",
                ["--slider-thumb-color" as any]: color,
              }}
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-bold text-zinc-600 dark:text-zinc-400">
              <span>Saturation</span>
              <span className="font-mono">{hsl.s}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={hsl.s}
              onChange={(e) => setColor(hslToHex(hsl.h, Number(e.target.value), hsl.l))}
              aria-label="Saturation slider"
              className="w-full h-3 rounded-full appearance-none cursor-pointer border border-zinc-300 dark:border-zinc-700"
              style={{
                background: `linear-gradient(to right, hsl(${hsl.h}, 0%, 50%), hsl(${hsl.h}, 100%, 50%))`,
                ["--slider-thumb-color" as any]: color,
              }}
            />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200/80 bg-white dark:border-zinc-800/80 dark:bg-zinc-900/60 shadow-sm p-4 space-y-1.5">
        {scale.map(({ shade, hex: h, textColor }) => (
          <Swatch key={shade} shade={shade} hex={h} textColor={textColor} />
        ))}
      </div>
    </div>
  );
}
