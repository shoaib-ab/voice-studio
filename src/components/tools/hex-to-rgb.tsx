"use client";
import * as React from "react";
import { Copy, Check, ArrowLeftRight, Pipette } from "lucide-react";

// ─── Color math helpers ───────────────────────────────────────────────────
function hexToRgb(hex: string): { r: number; g: number; b: number; a?: number } | null {
  const clean = hex.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return {
      r: parseInt(clean[0] + clean[0], 16),
      g: parseInt(clean[1] + clean[1], 16),
      b: parseInt(clean[2] + clean[2], 16),
    };
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return {
      r: parseInt(clean.substring(0, 2), 16),
      g: parseInt(clean.substring(2, 4), 16),
      b: parseInt(clean.substring(4, 6), 16),
    };
  }
  if (/^[0-9a-fA-F]{8}$/.test(clean)) {
    return {
      r: parseInt(clean.substring(0, 2), 16),
      g: parseInt(clean.substring(2, 4), 16),
      b: parseInt(clean.substring(4, 6), 16),
      a: Math.round((parseInt(clean.substring(6, 8), 16) / 255) * 100),
    };
  }
  return null;
}

function rgbToHex(r: number, g: number, b: number) {
  return (
    "#" +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

function rgbToHex8(r: number, g: number, b: number, alphaPct: number) {
  const aHex = Math.max(0, Math.min(255, Math.round((alphaPct / 100) * 255)))
    .toString(16)
    .padStart(2, "0")
    .toUpperCase();
  return `${rgbToHex(r, g, b)}${aHex}`;
}

function rgbToHsl(r: number, g: number, b: number) {
  const rn = r / 255,
    gn = g / 255,
    bn = b / 255;
  const max = Math.max(rn, gn, bn),
    min = Math.min(rn, gn, bn);
  let h = 0,
    s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
        break;
      case gn:
        h = ((bn - rn) / d + 2) / 6;
        break;
      case bn:
        h = ((rn - gn) / d + 4) / 6;
        break;
    }
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hslToRgb(h: number, s: number, l: number) {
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
  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  };
}

function rgbToCmyk(r: number, g: number, b: number) {
  const rn = r / 255,
    gn = g / 255,
    bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k === 1) return { c: 0, m: 0, y: 0, k: 100 };
  return {
    c: Math.round(((1 - rn - k) / (1 - k)) * 100),
    m: Math.round(((1 - gn - k) / (1 - k)) * 100),
    y: Math.round(((1 - bn - k) / (1 - k)) * 100),
    k: Math.round(k * 100),
  };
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
      className="p-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
      title={`Copy ${value}`}
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

const CHECKERBOARD_BG =
  "repeating-conic-gradient(#e4e4e7 0% 25%, #ffffff 0% 50%) 50% / 14px 14px";

// ─── Component ────────────────────────────────────────────────────────────
export function HexToRgbTool() {
  const [hexInput, setHexInput] = React.useState("#3B82F6");
  const [rgbInput, setRgbInput] = React.useState({ r: "59", g: "130", b: "246" });
  const [hslInput, setHslInput] = React.useState({ h: "217", s: "91", l: "60" });
  const [alpha, setAlpha] = React.useState(100);
  const [activeFrom, setActiveFrom] = React.useState<"hex" | "rgb" | "hsl">("hex");

  const currentRgb = React.useMemo(() => {
    if (activeFrom === "hex") {
      const parsed = hexToRgb(hexInput);
      return parsed ? { r: parsed.r, g: parsed.g, b: parsed.b } : { r: 59, g: 130, b: 246 };
    }
    if (activeFrom === "rgb") {
      return {
        r: Math.min(255, Math.max(0, +rgbInput.r || 0)),
        g: Math.min(255, Math.max(0, +rgbInput.g || 0)),
        b: Math.min(255, Math.max(0, +rgbInput.b || 0)),
      };
    }
    const h = Math.min(360, Math.max(0, +hslInput.h || 0));
    const s = Math.min(100, Math.max(0, +hslInput.s || 0));
    const l = Math.min(100, Math.max(0, +hslInput.l || 0));
    return hslToRgb(h, s, l);
  }, [activeFrom, hexInput, rgbInput, hslInput]);

  const derived = React.useMemo(() => {
    const { r, g, b } = currentRgb;
    const hsl = rgbToHsl(r, g, b);
    const cmyk = rgbToCmyk(r, g, b);
    const alphaDec = Number((alpha / 100).toFixed(2));
    return {
      hex: rgbToHex(r, g, b),
      hexa: rgbToHex8(r, g, b, alpha),
      rgb: `rgb(${r}, ${g}, ${b})`,
      rgba: `rgba(${r}, ${g}, ${b}, ${alphaDec})`,
      hsl: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
      hsla: `hsla(${hsl.h}, ${hsl.s}%, ${hsl.l}%, ${alphaDec})`,
      cmyk: `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`,
      cssVar: `--color-primary: ${alpha < 100 ? `rgba(${r}, ${g}, ${b}, ${alphaDec})` : rgbToHex(r, g, b)};`,
    };
  }, [currentRgb, alpha]);

  const syncAllFromRgb = (r: number, g: number, b: number) => {
    const hex = rgbToHex(r, g, b);
    const hsl = rgbToHsl(r, g, b);
    setHexInput(hex);
    setRgbInput({ r: String(r), g: String(g), b: String(b) });
    setHslInput({ h: String(hsl.h), s: String(hsl.s), l: String(hsl.l) });
  };

  return (
    <div className="w-full space-y-6">
      <div className="rounded-2xl border border-zinc-200/80 bg-white dark:border-zinc-800/80 dark:bg-zinc-900/60 shadow-sm p-6 space-y-6">
        {/* Interactive Color Swatch + Alpha Preview */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <label
              className="relative h-16 w-16 rounded-xl border-2 border-zinc-200 dark:border-zinc-700 shadow-sm shrink-0 overflow-hidden cursor-pointer group"
              style={{ background: CHECKERBOARD_BG }}
              title="Click to pick color"
            >
              <input
                type="color"
                value={derived.hex}
                onChange={(e) => {
                  const parsed = hexToRgb(e.target.value);
                  if (parsed) {
                    setActiveFrom("hex");
                    syncAllFromRgb(parsed.r, parsed.g, parsed.b);
                  }
                }}
                className="absolute inset-0 opacity-0 cursor-pointer z-10"
              />
              <span
                className="block w-full h-full"
                style={{ backgroundColor: derived.rgba }}
              />
              <span className="absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity">
                <Pipette className="h-4 w-4 text-white" />
              </span>
            </label>
            <div>
              <div className="text-lg font-mono font-bold text-zinc-900 dark:text-zinc-100">
                {alpha < 100 ? derived.hexa : derived.hex}
              </div>
              <div className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
                {alpha < 100 ? derived.rgba : derived.rgb} • {derived.hsl}
              </div>
            </div>
          </div>

          {/* Opacity / Alpha Control */}
          <div className="w-full sm:w-64 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-zinc-700 dark:text-zinc-300">
              <span>Opacity / Alpha</span>
              <span className="font-mono">{alpha}%</span>
            </div>
            <div
              className="relative h-3 w-full rounded-full overflow-hidden border border-zinc-300 dark:border-zinc-700 flex items-center"
              style={{ background: CHECKERBOARD_BG }}
            >
              <input
                type="range"
                min={0}
                max={100}
                value={alpha}
                onChange={(e) => setAlpha(Number(e.target.value))}
                aria-label="Color opacity percentage"
                className="w-full h-full appearance-none cursor-pointer border-0 bg-transparent"
                style={{
                  background: `linear-gradient(to right, rgba(${currentRgb.r}, ${currentRgb.g}, ${currentRgb.b}, 0), rgb(${currentRgb.r}, ${currentRgb.g}, ${currentRgb.b}))`,
                  ["--slider-thumb-color" as any]: derived.hex,
                }}
              />
            </div>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="flex items-center gap-1 border-b border-zinc-100 dark:border-zinc-800">
          {(["hex", "rgb", "hsl"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                syncAllFromRgb(currentRgb.r, currentRgb.g, currentRgb.b);
                setActiveFrom(tab);
              }}
              className={`px-3.5 py-2 text-xs font-bold rounded-t-md -mb-px border-b-2 transition-colors cursor-pointer ${
                activeFrom === tab
                  ? "border-red-600 text-red-600 dark:text-red-400"
                  : "border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200"
              }`}
            >
              {tab.toUpperCase()}
            </button>
          ))}
          <span className="ml-2 text-[11px] text-zinc-400 dark:text-zinc-500 flex items-center gap-1">
            <ArrowLeftRight className="h-3 w-3" /> Convert from
          </span>
        </div>

        {/* Input: HEX */}
        {activeFrom === "hex" && (
          <div>
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
              HEX or HEXA Color Code (#RRGGBB or #RRGGBBAA)
            </label>
            <input
              type="text"
              value={hexInput}
              onChange={(e) => {
                setHexInput(e.target.value);
                const parsed = hexToRgb(e.target.value);
                if (parsed && typeof parsed.a === "number") {
                  setAlpha(parsed.a);
                }
              }}
              maxLength={9}
              className="h-11 w-full px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono font-bold text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-red-500 transition-all uppercase"
              placeholder="#3B82F6"
            />
          </div>
        )}

        {/* Input: RGB */}
        {activeFrom === "rgb" && (
          <div>
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
              RGB Values (0–255)
            </label>
            <div className="grid grid-cols-3 gap-3">
              {(["r", "g", "b"] as const).map((ch) => (
                <div key={ch} className="space-y-1.5">
                  <span className="block text-[11px] font-bold text-zinc-500 uppercase">
                    {ch === "r" ? "Red (R)" : ch === "g" ? "Green (G)" : "Blue (B)"}
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={255}
                    value={rgbInput[ch]}
                    onChange={(e) => setRgbInput((p) => ({ ...p, [ch]: e.target.value }))}
                    className="h-11 w-full px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono font-bold text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-red-500 transition-all"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Input: HSL */}
        {activeFrom === "hsl" && (
          <div>
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
              HSL Values
            </label>
            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  ["h", "Hue (0–360°)"],
                  ["s", "Saturation (0–100%)"],
                  ["l", "Lightness (0–100%)"],
                ] as const
              ).map(([ch, label]) => (
                <div key={ch} className="space-y-1.5">
                  <span className="block text-[11px] font-bold text-zinc-500">{label}</span>
                  <input
                    type="number"
                    min={0}
                    max={ch === "h" ? 360 : 100}
                    value={hslInput[ch]}
                    onChange={(e) => setHslInput((p) => ({ ...p, [ch]: e.target.value }))}
                    className="h-11 w-full px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono font-bold text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-red-500 transition-all"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Results */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "HEX", value: derived.hex },
          { label: "HEXA (8-Digit)", value: derived.hexa },
          { label: "RGB", value: derived.rgb },
          { label: "RGBA", value: derived.rgba },
          { label: "HSL", value: derived.hsl },
          { label: "HSLA", value: derived.hsla },
          { label: "CMYK", value: derived.cmyk },
          { label: "CSS Variable", value: derived.cssVar },
        ].map(({ label, value }) => (
          <div
            key={label}
            className="rounded-xl border border-zinc-200/80 bg-white dark:border-zinc-800/80 dark:bg-zinc-900/60 p-4 flex items-center justify-between gap-2 shadow-xs"
          >
            <div className="min-w-0">
              <div className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-1">
                {label}
              </div>
              <div className="text-xs sm:text-sm font-mono font-bold text-zinc-900 dark:text-zinc-100 break-all">
                {value}
              </div>
            </div>
            <CopyButton value={value} />
          </div>
        ))}
      </div>
    </div>
  );
}
