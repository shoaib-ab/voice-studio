"use client";
import * as React from "react";
import { Copy, Check, RefreshCw, Pipette } from "lucide-react";

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return null;
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  if (isNaN(r) || isNaN(g) || isNaN(b)) return null;
  return { r, g, b };
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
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
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hslToHex(h: number, s: number, l: number): string {
  const sl = s / 100, ll = l / 100;
  const c = (1 - Math.abs(2 * ll - 1)) * sl;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ll - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  const toHex = (n: number) => Math.min(255, Math.max(0, Math.round((n + m) * 255))).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function rgbToCmyk(r: number, g: number, b: number): { c: number; m: number; y: number; k: number } {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k === 1) return { c: 0, m: 0, y: 0, k: 100 };
  const c = Math.round(((1 - rn - k) / (1 - k)) * 100);
  const m = Math.round(((1 - gn - k) / (1 - k)) * 100);
  const y = Math.round(((1 - bn - k) / (1 - k)) * 100);
  return { c, m, y, k: Math.round(k * 100) };
}

function randomHex(): string {
  return "#" + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, "0");
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = React.useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <button
      onClick={handleCopy}
      className="ml-2 p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
      title={`Copy ${value}`}
    >
      {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
    </button>
  );
}

const PRESET_SWATCHES = [
  "#EF4444", "#F97316", "#F59E0B", "#10B981", "#06B6D4",
  "#3B82F6", "#6366F1", "#8B5CF6", "#EC4899", "#0F172A",
];

export function ColorPickerTool() {
  const [hex, setHex] = React.useState("#3b82f6");
  const [inputHex, setInputHex] = React.useState("#3b82f6");

  const rgb = hexToRgb(hex) ?? { r: 59, g: 130, b: 246 };
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const cmyk = rgbToCmyk(rgb.r, rgb.g, rgb.b);

  const hexStr = hex.toUpperCase();
  const rgbStr = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
  const hslStr = `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
  const cmykStr = `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`;

  const applyNewHex = (nextHex: string) => {
    const clean = nextHex.toLowerCase();
    setHex(clean);
    setInputHex(clean.toUpperCase());
  };

  const handleColorInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    applyNewHex(e.target.value);
  };

  const handleHexInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputHex(val);
    const normalized = val.startsWith("#") ? val : `#${val}`;
    if (/^#[0-9a-fA-F]{6}$/.test(normalized)) {
      setHex(normalized.toLowerCase());
    }
  };

  const handleRgbSlider = (channel: "r" | "g" | "b", value: number) => {
    const clamped = Math.min(255, Math.max(0, Math.round(value || 0)));
    const next = { ...rgb, [channel]: clamped };
    const h = next.r.toString(16).padStart(2, "0");
    const g2 = next.g.toString(16).padStart(2, "0");
    const b2 = next.b.toString(16).padStart(2, "0");
    applyNewHex(`#${h}${g2}${b2}`);
  };

  const handleHslSlider = (channel: "h" | "s" | "l", value: number) => {
    const next = { ...hsl, [channel]: value };
    applyNewHex(hslToHex(next.h, next.s, next.l));
  };

  return (
    <div className="w-full space-y-6">
      {/* Main picker card */}
      <div className="rounded-2xl border border-zinc-200/80 bg-white dark:border-zinc-800/80 dark:bg-zinc-900/60 shadow-sm overflow-hidden">
        {/* Color swatch area with live contrast readout */}
        <div
          className="w-full h-44 sm:h-56 transition-colors duration-150 relative flex items-end justify-between p-5"
          style={{ backgroundColor: hex }}
        >
          <span
            className="px-3 py-1.5 rounded-lg text-xs font-mono font-bold backdrop-blur-md shadow-xs"
            style={{
              backgroundColor: hsl.l > 58 ? "rgba(9,9,11,0.75)" : "rgba(255,255,255,0.85)",
              color: hsl.l > 58 ? "#ffffff" : "#09090b",
            }}
          >
            {hexStr} • {rgbStr}
          </span>
        </div>

        <div className="p-6 space-y-6">
          {/* Native color picker + hex input + random */}
          <div className="flex flex-wrap items-center gap-3">
            <label
              className="relative flex h-12 w-12 shrink-0 cursor-pointer rounded-xl overflow-hidden border-2 border-zinc-200 dark:border-zinc-700 shadow-xs group"
              title="Click to open system color dialog"
            >
              <input
                type="color"
                value={hex}
                onChange={handleColorInput}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                aria-label="Color picker"
              />
              <span className="block w-full h-full rounded-xl" style={{ backgroundColor: hex }} />
              <span className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity">
                <Pipette className="h-4 w-4 text-white drop-shadow" />
              </span>
            </label>
            <div className="flex-1 min-w-[180px]">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                HEX Value
              </label>
              <input
                type="text"
                value={inputHex.toUpperCase()}
                onChange={handleHexInput}
                maxLength={7}
                className="h-10 w-full px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono font-bold text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-red-500 transition-all uppercase"
                placeholder="#000000"
              />
            </div>
            <button
              onClick={() => applyNewHex(randomHex())}
              className="h-10 px-4 mt-5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              title="Random color"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Random</span>
            </button>
          </div>

          {/* Quick Preset Swatches */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mr-1">
              Presets:
            </span>
            {PRESET_SWATCHES.map((swatch) => (
              <button
                key={swatch}
                type="button"
                onClick={() => applyNewHex(swatch)}
                className={`h-7 w-7 rounded-lg border transition-transform hover:scale-110 cursor-pointer ${
                  hexStr === swatch
                    ? "ring-2 ring-offset-2 ring-zinc-900 dark:ring-white border-white"
                    : "border-black/15 dark:border-white/15"
                }`}
                style={{ backgroundColor: swatch }}
                title={`Select ${swatch}`}
                aria-label={`Select preset color ${swatch}`}
              />
            ))}
          </div>

          {/* RGB Sliders with live channel gradient tracks */}
          <div className="space-y-3.5">
            <div className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
              RGB Sliders
            </div>
            {(["r", "g", "b"] as const).map((ch) => {
              const colors = { r: "#ef4444", g: "#22c55e", b: "#3b82f6" };
              const labels = { r: "Red", g: "Green", b: "Blue" };
              const trackGradient =
                ch === "r"
                  ? `linear-gradient(to right, rgb(0, ${rgb.g}, ${rgb.b}), rgb(255, ${rgb.g}, ${rgb.b}))`
                  : ch === "g"
                    ? `linear-gradient(to right, rgb(${rgb.r}, 0, ${rgb.b}), rgb(${rgb.r}, 255, ${rgb.b}))`
                    : `linear-gradient(to right, rgb(${rgb.r}, ${rgb.g}, 0), rgb(${rgb.r}, ${rgb.g}, 255))`;

              return (
                <div key={ch} className="flex items-center gap-3">
                  <span className="w-12 text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    {labels[ch]}
                  </span>
                  <div className="relative flex-1 flex items-center">
                    <input
                      type="range"
                      min={0}
                      max={255}
                      value={rgb[ch]}
                      onChange={(e) => handleRgbSlider(ch, Number(e.target.value))}
                      aria-label={`${labels[ch]} channel (0 to 255)`}
                      className="w-full h-3 rounded-full appearance-none cursor-pointer border border-zinc-300/90 dark:border-zinc-700 shadow-inner"
                      style={{
                        background: trackGradient,
                        accentColor: colors[ch],
                        ["--slider-thumb-color" as any]: colors[ch],
                      }}
                    />
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={255}
                    value={rgb[ch]}
                    onChange={(e) => handleRgbSlider(ch, Number(e.target.value))}
                    aria-label={`${labels[ch]} numeric value`}
                    className="w-14 h-8 px-2 text-right text-xs font-mono font-bold rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-red-500"
                  />
                </div>
              );
            })}
          </div>

          {/* HSL Sliders with live spectrum tracks */}
          <div className="space-y-3.5 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
            <div className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
              HSL Fine-Tuning Sliders
            </div>
            {[
              {
                ch: "h" as const,
                label: "Hue",
                min: 0,
                max: 360,
                unit: "°",
                val: hsl.h,
                bg: "linear-gradient(to right, #ef4444 0%, #eab308 17%, #22c55e 33%, #06b6d4 50%, #3b82f6 67%, #a855f7 83%, #ef4444 100%)",
              },
              {
                ch: "s" as const,
                label: "Sat",
                min: 0,
                max: 100,
                unit: "%",
                val: hsl.s,
                bg: `linear-gradient(to right, hsl(${hsl.h}, 0%, ${hsl.l}%), hsl(${hsl.h}, 100%, ${hsl.l}%))`,
              },
              {
                ch: "l" as const,
                label: "Light",
                min: 0,
                max: 100,
                unit: "%",
                val: hsl.l,
                bg: `linear-gradient(to right, #000000 0%, hsl(${hsl.h}, ${hsl.s}%, 50%) 50%, #ffffff 100%)`,
              },
            ].map((item) => (
              <div key={item.ch} className="flex items-center gap-3">
                <span className="w-12 text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  {item.label}
                </span>
                <div className="relative flex-1 flex items-center">
                  <input
                    type="range"
                    min={item.min}
                    max={item.max}
                    value={item.val}
                    onChange={(e) => handleHslSlider(item.ch, Number(e.target.value))}
                    aria-label={`${item.label} slider`}
                    className="w-full h-3 rounded-full appearance-none cursor-pointer border border-zinc-300/90 dark:border-zinc-700 shadow-inner"
                    style={{
                      background: item.bg,
                      ["--slider-thumb-color" as any]: hex,
                    }}
                  />
                </div>
                <span className="w-14 text-right text-xs font-mono font-bold text-zinc-700 dark:text-zinc-300">
                  {item.val}
                  {item.unit}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Output values */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "HEX", value: hexStr },
          { label: "RGB", value: rgbStr },
          { label: "HSL", value: hslStr },
          { label: "CMYK", value: cmykStr },
        ].map(({ label, value }) => (
          <div
            key={label}
            className="rounded-xl border border-zinc-200/80 bg-white dark:border-zinc-800/80 dark:bg-zinc-900/60 p-4 flex items-center justify-between gap-2 shadow-xs"
          >
            <div>
              <div className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-1">
                {label}
              </div>
              <div className="text-sm font-mono font-bold text-zinc-900 dark:text-zinc-100 break-all">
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
