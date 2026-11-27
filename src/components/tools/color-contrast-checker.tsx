"use client";
import * as React from "react";
import { CheckCircle2, XCircle, ArrowLeftRight, Sparkles, Copy, Check } from "lucide-react";

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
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

function relativeLuminance(r: number, g: number, b: number): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(
  fg: { r: number; g: number; b: number },
  bg: { r: number; g: number; b: number }
): number {
  const l1 = relativeLuminance(fg.r, fg.g, fg.b);
  const l2 = relativeLuminance(bg.r, bg.g, bg.b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function ColorContrastTool() {
  const [fg, setFg] = React.useState("#1A1A2E");
  const [bg, setBg] = React.useState("#F8FAFC");
  const [copiedCss, setCopiedCss] = React.useState(false);

  const fgRgb = hexToRgb(fg);
  const bgRgb = hexToRgb(bg);
  const ratio = fgRgb && bgRgb ? contrastRatio(fgRgb, bgRgb) : null;
  const ratioDisplay = ratio ? ratio.toFixed(2) : "--";

  const aaNormal = ratio ? ratio >= 4.5 : false;
  const aaLarge = ratio ? ratio >= 3 : false;
  const aaaaNormal = ratio ? ratio >= 7 : false;
  const aaaLarge = ratio ? ratio >= 4.5 : false;

  const swapColors = () => {
    setFg(bg);
    setBg(fg);
  };

  const autoFixForAA = (targetRatio = 4.5) => {
    if (!fgRgb || !bgRgb) return;
    const hsl = rgbToHsl(fgRgb.r, fgRgb.g, fgRgb.b);
    const bgLum = relativeLuminance(bgRgb.r, bgRgb.g, bgRgb.b);
    const dir = bgLum > 0.5 ? -1 : 1;
    let bestHex = fg;
    for (let step = 0; step <= 100; step++) {
      const testL = Math.max(0, Math.min(100, hsl.l + dir * step));
      const candidate = hslToHex(hsl.h, hsl.s, testL);
      const cRgb = hexToRgb(candidate);
      if (cRgb && contrastRatio(cRgb, bgRgb) >= targetRatio) {
        bestHex = candidate;
        break;
      }
    }
    setFg(bestHex);
  };

  const Badge = ({ pass, label, sub }: { pass: boolean; label: string; sub: string }) => (
    <div
      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold border ${
        pass
          ? "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/50"
          : "bg-red-50 text-red-700 border-red-200/80 dark:bg-red-950/40 dark:text-red-400 dark:border-red-800/50"
      }`}
    >
      <div>
        <div>{label}</div>
        <div className="text-[10px] font-normal opacity-80">{sub}</div>
      </div>
      <span className="flex items-center gap-1">
        {pass ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
        {pass ? "PASS" : "FAIL"}
      </span>
    </div>
  );

  return (
    <div className="w-full space-y-6">
      {/* Live preview */}
      <div
        className="w-full rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 p-8 text-center space-y-3 shadow-sm transition-colors"
        style={{ backgroundColor: bg }}
      >
        <p className="text-2xl sm:text-3xl font-extrabold" style={{ color: fg }}>
          Large Heading Sample (18pt+ / 24px)
        </p>
        <p className="text-sm sm:text-base max-w-2xl mx-auto leading-relaxed" style={{ color: fg }}>
          Normal body text sample — The quick brown fox jumps over the lazy dog. This sentence
          demonstrates how readable your foreground and background color combination is at standard
          paragraph sizes.
        </p>
        <div className="pt-2">
          <span
            className="inline-block px-4 py-1.5 rounded-lg text-xs font-bold border"
            style={{ color: fg, borderColor: fg }}
          >
            UI Component / Button Border Preview (3:1 Min)
          </span>
        </div>
      </div>

      {/* Color pickers + Lightness Sliders */}
      <div className="rounded-2xl border border-zinc-200/80 bg-white dark:border-zinc-800/80 dark:bg-zinc-900/60 shadow-sm p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {(
            [
              { label: "Foreground (Text Color)", color: fg, setColor: setFg },
              { label: "Background Color", color: bg, setColor: setBg },
            ] as const
          ).map(({ label, color, setColor }) => {
            const rgb = hexToRgb(color) ?? { r: 0, g: 0, b: 0 };
            const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
            return (
              <div key={label} className="space-y-3 p-4 rounded-xl bg-zinc-50/70 dark:bg-zinc-950/40 border border-zinc-200/70 dark:border-zinc-800">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 block">
                  {label}
                </label>
                <div className="flex items-center gap-2.5">
                  <label className="relative h-11 w-11 rounded-xl overflow-hidden border border-zinc-300 dark:border-zinc-700 cursor-pointer shrink-0 shadow-xs">
                    <input
                      type="color"
                      value={color.length === 7 ? color : "#000000"}
                      onChange={(e) => setColor(e.target.value.toUpperCase())}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                    <span className="block w-full h-full" style={{ backgroundColor: color }} />
                  </label>
                  <input
                    type="text"
                    value={color.toUpperCase()}
                    onChange={(e) => {
                      const v = e.target.value.startsWith("#")
                        ? e.target.value
                        : `#${e.target.value}`;
                      if (/^#[0-9a-fA-F]{0,6}$/.test(v)) setColor(v.toUpperCase());
                    }}
                    maxLength={7}
                    className="h-11 flex-1 px-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm font-mono font-bold text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-red-500 uppercase"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-semibold text-zinc-500">
                    <span>Lightness</span>
                    <span className="font-mono">{hsl.l}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={hsl.l}
                    onChange={(e) => setColor(hslToHex(hsl.h, hsl.s, Number(e.target.value)))}
                    aria-label={`${label} lightness`}
                    className="w-full h-3 rounded-full appearance-none cursor-pointer border border-zinc-300 dark:border-zinc-700"
                    style={{
                      background: `linear-gradient(to right, #000000 0%, hsl(${hsl.h}, ${hsl.s}%, 50%) 50%, #ffffff 100%)`,
                      ["--slider-thumb-color" as any]: color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Action Toolbar: Swap + Auto-Fix Contrast + Copy CSS */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={swapColors}
              className="h-10 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:border-red-500 text-xs font-bold text-zinc-700 dark:text-zinc-200 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Swap Colors
            </button>
            {!aaNormal && (
              <button
                type="button"
                onClick={() => autoFixForAA(4.5)}
                className="h-10 px-3.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Auto-Fix for WCAG AA (4.5:1)
              </button>
            )}
            {!aaaaNormal && (
              <button
                type="button"
                onClick={() => autoFixForAA(7.05)}
                className="h-10 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:border-emerald-500 text-xs font-bold text-zinc-700 dark:text-zinc-200 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
                Auto-Fix for WCAG AAA (7:1)
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(`color: ${fg};\nbackground-color: ${bg};`);
              setCopiedCss(true);
              setTimeout(() => setCopiedCss(false), 1500);
            }}
            className="h-10 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 hover:border-zinc-400 transition-colors cursor-pointer"
          >
            {copiedCss ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedCss ? "Copied CSS!" : "Copy CSS Pair"}
          </button>
        </div>

        {/* Ratio display */}
        <div className="flex items-center justify-center py-3 border-t border-zinc-100 dark:border-zinc-800">
          <div className="text-center">
            <div className="text-4xl sm:text-5xl font-extrabold text-zinc-900 dark:text-zinc-100 font-mono">
              {ratioDisplay}:1
            </div>
            <div className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mt-1">
              WCAG 2.1 Relative Luminance Contrast Ratio
            </div>
          </div>
        </div>

        {/* WCAG badges */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Badge pass={aaNormal} label="WCAG AA Normal Text" sub="Requires ≥ 4.5:1" />
          <Badge pass={aaLarge} label="WCAG AA Large Text & UI" sub="Requires ≥ 3.0:1" />
          <Badge pass={aaaaNormal} label="WCAG AAA Normal Text" sub="Requires ≥ 7.0:1" />
          <Badge pass={aaaLarge} label="WCAG AAA Large Text" sub="Requires ≥ 4.5:1" />
        </div>
      </div>
    </div>
  );
}
