"use client";
import * as React from "react";
import {
  Copy,
  Check,
  RefreshCw,
  Pipette,
  Bookmark,
  Trash2,
  Sparkles,
  Sun,
  Moon,
} from "lucide-react";

// ─── Color Conversion Math (HSV / RGB / HSL / CMYK / HEX / Contrast) ──────

interface RGB {
  r: number;
  g: number;
  b: number;
}

interface HSV {
  h: number; // 0..360
  s: number; // 0..100
  v: number; // 0..100
}

interface HSL {
  h: number; // 0..360
  s: number; // 0..100
  l: number; // 0..100
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function hsvToRgb(h: number, s: number, v: number): RGB {
  const sn = clamp(s, 0, 100) / 100;
  const vn = clamp(v, 0, 100) / 100;
  const c = vn * sn;
  const hh = ((h % 360) + 360) % 360;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = vn - c;
  let r = 0,
    g = 0,
    b = 0;
  if (hh < 60) {
    r = c;
    g = x;
  } else if (hh < 120) {
    r = x;
    g = c;
  } else if (hh < 180) {
    g = c;
    b = x;
  } else if (hh < 240) {
    g = x;
    b = c;
  } else if (hh < 300) {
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

function rgbToHsv(r: number, g: number, b: number): HSV {
  const rn = r / 255,
    gn = g / 255,
    bn = b / 255;
  const max = Math.max(rn, gn, bn),
    min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  const s = max === 0 ? 0 : d / max;
  const v = max;

  if (max !== min) {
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
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    v: Math.round(v * 100),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) =>
    clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function rgbToHex8(r: number, g: number, b: number, alphaPct: number): string {
  const aByte = clamp(Math.round((alphaPct / 100) * 255), 0, 255)
    .toString(16)
    .padStart(2, "0")
    .toUpperCase();
  return `${rgbToHex(r, g, b)}${aByte}`;
}

function parseHexInput(raw: string): { rgb: RGB; alpha?: number } | null {
  const clean = raw.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return { rgb: { r, g, b } };
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return { rgb: { r, g, b } };
  }
  if (/^[0-9a-fA-F]{8}$/.test(clean)) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    const a = Math.round((parseInt(clean.slice(6, 8), 16) / 255) * 100);
    return { rgb: { r, g, b }, alpha: a };
  }
  return null;
}

function rgbToHsl(r: number, g: number, b: number): HSL {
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
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function hslToRgb(h: number, s: number, l: number): RGB {
  const sl = clamp(s, 0, 100) / 100;
  const ll = clamp(l, 0, 100) / 100;
  const hh = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * ll - 1)) * sl;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ll - c / 2;
  let r = 0,
    g = 0,
    b = 0;
  if (hh < 60) {
    r = c;
    g = x;
  } else if (hh < 120) {
    r = x;
    g = c;
  } else if (hh < 180) {
    g = c;
    b = x;
  } else if (hh < 240) {
    g = x;
    b = c;
  } else if (hh < 300) {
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
  const c = Math.round(((1 - rn - k) / (1 - k)) * 100);
  const m = Math.round(((1 - gn - k) / (1 - k)) * 100);
  const y = Math.round(((1 - bn - k) / (1 - k)) * 100);
  return { c, m, y, k: Math.round(k * 100) };
}

function relativeLuminance(r: number, g: number, b: number): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function getContrastRatio(rgb1: RGB, rgb2: RGB): number {
  const l1 = relativeLuminance(rgb1.r, rgb1.g, rgb1.b);
  const l2 = relativeLuminance(rgb2.r, rgb2.g, rgb2.b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function CopyButton({ value, label }: { value: string; label?: string }) {
  const [copied, setCopied] = React.useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <button
      type="button"
      onClick={handleCopy}
      className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer shrink-0"
      title={`Copy ${label || value}`}
      aria-label={`Copy ${label || value}`}
    >
      {copied ? (
        <Check className="h-4 w-4 text-emerald-500" />
      ) : (
        <Copy className="h-4 w-4" />
      )}
    </button>
  );
}

const PRESET_SWATCHES = [
  "#EF4444",
  "#F97316",
  "#F59E0B",
  "#10B981",
  "#06B6D4",
  "#3982F6",
  "#6366F1",
  "#8B5CF6",
  "#EC4899",
  "#0F172A",
];

const CHECKERBOARD_BG =
  "repeating-conic-gradient(#e4e4e7 0% 25%, #ffffff 0% 50%) 50% / 14px 14px";

export function ColorPickerTool() {
  // Primary source of truth: HSV + Alpha (0..100) so dragging in the 2D box never loses Hue when S=0 or V=0
  const [hsv, setHsv] = React.useState<HSV>({ h: 217, s: 77, v: 96 });
  const [alpha, setAlpha] = React.useState<number>(100);
  const [inputHex, setInputHex] = React.useState<string>("#3982F6");
  const [savedColors, setSavedColors] = React.useState<string[]>([
    "#3982F6",
    "#EF4444",
    "#10B981",
    "#8B5CF6",
    "#F59E0B",
  ]);
  const [supportsEyeDropper, setSupportsEyeDropper] = React.useState(false);

  const boxRef = React.useRef<HTMLDivElement | null>(null);
  const isDraggingRef = React.useRef(false);

  React.useEffect(() => {
    if (typeof window !== "undefined" && "EyeDropper" in window) {
      setSupportsEyeDropper(true);
    }
    try {
      const saved = localStorage.getItem("swifttools_saved_colors");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSavedColors(parsed.slice(0, 14));
        }
      }
    } catch {}
  }, []);

  const rgb = React.useMemo(() => hsvToRgb(hsv.h, hsv.s, hsv.v), [hsv]);
  const hsl = React.useMemo(() => rgbToHsl(rgb.r, rgb.g, rgb.b), [rgb]);
  const cmyk = React.useMemo(() => rgbToCmyk(rgb.r, rgb.g, rgb.b), [rgb]);

  const hexStr = React.useMemo(() => rgbToHex(rgb.r, rgb.g, rgb.b), [rgb]);
  const hex8Str = React.useMemo(
    () => rgbToHex8(rgb.r, rgb.g, rgb.b, alpha),
    [rgb, alpha]
  );

  // Sync HEX input display whenever HSV changes externally
  React.useEffect(() => {
    setInputHex(alpha < 100 ? hex8Str : hexStr);
  }, [hexStr, hex8Str, alpha]);

  const alphaDecimal = Number((alpha / 100).toFixed(2));
  const rgbStr = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
  const rgbaStr = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alphaDecimal})`;
  const hslStr = `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
  const hslaStr = `hsla(${hsl.h}, ${hsl.s}%, ${hsl.l}%, ${alphaDecimal})`;
  const hsvStr = `hsv(${hsv.h}°, ${hsv.s}%, ${hsv.v}%)`;
  const cmykStr = `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`;
  const tailwindStr =
    alpha < 100 ? `bg-[${hexStr}]/${alpha}` : `bg-[${hexStr}]`;

  const whiteContrast = React.useMemo(
    () => getContrastRatio(rgb, { r: 255, g: 255, b: 255 }),
    [rgb]
  );
  const blackContrast = React.useMemo(
    () => getContrastRatio(rgb, { r: 9, g: 9, b: 11 }),
    [rgb]
  );

  // Update color from RGB
  const setFromRgb = React.useCallback((nextRgb: RGB, nextAlpha?: number) => {
    const nextHsv = rgbToHsv(nextRgb.r, nextRgb.g, nextRgb.b);
    setHsv((prev) => ({
      h: nextHsv.s === 0 ? prev.h : nextHsv.h,
      s: nextHsv.s,
      v: nextHsv.v,
    }));
    if (typeof nextAlpha === "number") {
      setAlpha(clamp(nextAlpha, 0, 100));
    }
  }, []);

  // Interactive 2D Saturation/Value Box pointer handler
  const updateFromBoxPointer = React.useCallback(
    (clientX: number, clientY: number) => {
      const el = boxRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = clamp(clientX - rect.left, 0, rect.width);
      const y = clamp(clientY - rect.top, 0, rect.height);
      const nextS = Math.round((x / rect.width) * 100);
      const nextV = Math.round(100 - (y / rect.height) * 100);
      setHsv((prev) => ({ ...prev, s: nextS, v: nextV }));
    },
    []
  );

  const handleBoxPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromBoxPointer(e.clientX, e.clientY);
  };

  const handleBoxPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    updateFromBoxPointer(e.clientX, e.clientY);
  };

  const handleBoxPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
  };

  const handleBoxKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 5 : 1;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      setHsv((p) => ({ ...p, s: clamp(p.s + step, 0, 100) }));
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setHsv((p) => ({ ...p, s: clamp(p.s - step, 0, 100) }));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHsv((p) => ({ ...p, v: clamp(p.v + step, 0, 100) }));
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setHsv((p) => ({ ...p, v: clamp(p.v - step, 0, 100) }));
    }
  };

  const handleHexInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputHex(val);
    const parsed = parseHexInput(val);
    if (parsed) {
      setFromRgb(parsed.rgb, parsed.alpha);
    }
  };

  const handleRgbChannel = (channel: "r" | "g" | "b", value: number) => {
    const clamped = clamp(Math.round(value || 0), 0, 255);
    setFromRgb({ ...rgb, [channel]: clamped });
  };

  const handleHslChannel = (channel: "h" | "s" | "l", value: number) => {
    if (channel === "h") {
      const nextH = clamp(Math.round(value || 0), 0, 360);
      const nextRgb = hslToRgb(nextH, hsl.s, hsl.l);
      const nextHsv = rgbToHsv(nextRgb.r, nextRgb.g, nextRgb.b);
      setHsv({ h: nextH, s: nextHsv.s, v: nextHsv.v });
      return;
    }
    const nextHsl = {
      ...hsl,
      [channel]: clamp(Math.round(value || 0), 0, 100),
    };
    const nextRgb = hslToRgb(nextHsl.h, nextHsl.s, nextHsl.l);
    setFromRgb(nextRgb);
  };

  const handleRandomColor = () => {
    const h = Math.floor(Math.random() * 360);
    const s = Math.floor(Math.random() * 65) + 35;
    const v = Math.floor(Math.random() * 55) + 45;
    setHsv({ h, s, v });
  };

  const handleEyeDropper = async () => {
    if (typeof window !== "undefined" && "EyeDropper" in window) {
      try {
        const dropper = new (window as any).EyeDropper();
        const result = await dropper.open();
        if (result?.sRGBHex) {
          const parsed = parseHexInput(result.sRGBHex);
          if (parsed) setFromRgb(parsed.rgb, parsed.alpha ?? 100);
        }
      } catch {
        // User canceled eyedropper
      }
    }
  };

  const saveCurrentColor = () => {
    const token = alpha < 100 ? hex8Str : hexStr;
    setSavedColors((prev) => {
      const next = [token, ...prev.filter((c) => c !== token)].slice(0, 14);
      try {
        localStorage.setItem("swifttools_saved_colors", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // Tints & Shades strip for current Hue/Saturation
  const shadeSteps = React.useMemo(() => {
    return [92, 82, 72, 62, 52, 42, 32, 22, 14].map((l) => {
      const c = hslToRgb(hsv.h, Math.max(25, hsl.s), l);
      return { l, hex: rgbToHex(c.r, c.g, c.b), rgb: c };
    });
  }, [hsv.h, hsl.s]);

  // Quick harmonies for current color
  const harmonies = React.useMemo(() => {
    const makeHex = (degOffset: number) => {
      const h = (hsv.h + degOffset + 360) % 360;
      const c = hsvToRgb(h, hsv.s, hsv.v);
      return { hex: rgbToHex(c.r, c.g, c.b), rgb: c };
    };
    return [
      { label: "Complementary", items: [makeHex(0), makeHex(180)] },
      { label: "Analogous", items: [makeHex(-30), makeHex(0), makeHex(30)] },
      { label: "Triadic", items: [makeHex(0), makeHex(120), makeHex(240)] },
      {
        label: "Split Comp",
        items: [makeHex(0), makeHex(150), makeHex(210)],
      },
    ];
  }, [hsv]);

  return (
    <div className="w-full space-y-6">
      {/* Main Interactive Studio Card */}
      <div className="rounded-2xl border border-zinc-200/80 bg-white dark:border-zinc-800/80 dark:bg-zinc-900/60 shadow-sm overflow-hidden">
        {/* Top Interactive 2D Color Box + Live Alpha & Contrast Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-zinc-200/80 dark:border-zinc-800/80">
          {/* Interactive 2D Saturation (X) / Brightness-Value (Y) Canvas Box */}
          <div className="lg:col-span-8 p-4 sm:p-5 bg-zinc-50/60 dark:bg-zinc-950/40">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Interactive 2D Color Box — Click or Drag Anywhere to Pick
              </span>
              <span className="text-[11px] font-mono font-bold text-zinc-600 dark:text-zinc-300">
                H: {hsv.h}° • S: {hsv.s}% • B: {hsv.v}%
              </span>
            </div>

            <div
              ref={boxRef}
              role="slider"
              tabIndex={0}
              aria-label="2D Color Saturation and Brightness Picker"
              aria-valuetext={`Hue ${hsv.h} degrees, Saturation ${hsv.s} percent, Brightness ${hsv.v} percent`}
              onPointerDown={handleBoxPointerDown}
              onPointerMove={handleBoxPointerMove}
              onPointerUp={handleBoxPointerUp}
              onKeyDown={handleBoxKeyDown}
              className="relative w-full h-56 sm:h-64 rounded-xl overflow-hidden cursor-crosshair select-none touch-none border border-zinc-300/80 dark:border-zinc-700 shadow-inner focus:outline-none focus:ring-2 focus:ring-red-500"
              style={{
                backgroundColor: `hsl(${hsv.h}, 100%, 50%)`,
                backgroundImage:
                  "linear-gradient(to top, #000000, transparent), linear-gradient(to right, #ffffff, transparent)",
              }}
            >
              {/* Draggable Crosshair Handle */}
              <div
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 h-6 w-6 rounded-full border-2 border-white shadow-[0_0_0_2px_rgba(0,0,0,0.45),0_4px_10px_rgba(0,0,0,0.35)] transition-transform duration-75"
                style={{
                  left: `${hsv.s}%`,
                  top: `${100 - hsv.v}%`,
                  backgroundColor: hexStr,
                }}
              />

              {/* Bottom-left live readout pill inside the 2D picker */}
              <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-2">
                <span
                  className="px-3 py-1.5 rounded-lg text-xs font-mono font-bold backdrop-blur-md shadow-xs"
                  style={{
                    backgroundColor:
                      hsv.v > 65 && hsv.s < 55
                        ? "rgba(9,9,11,0.78)"
                        : "rgba(9,9,11,0.72)",
                    color: "#ffffff",
                  }}
                >
                  {alpha < 100 ? hex8Str : hexStr} •{" "}
                  {alpha < 100 ? rgbaStr : rgbStr}
                </span>
              </div>
            </div>
          </div>

          {/* Right Live Preview with Opacity Checkerboard + WCAG Contrast */}
          <div className="lg:col-span-4 p-4 sm:p-5 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/40 space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Live Swatch & Opacity
                </span>
                <span className="text-xs font-mono font-bold text-zinc-700 dark:text-zinc-300">
                  Opacity: {alpha}%
                </span>
              </div>

              {/* Split Solid vs Alpha Checkerboard Preview */}
              <div
                className="relative h-36 sm:h-40 w-full rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-700 shadow-xs flex"
                style={{ background: CHECKERBOARD_BG }}
              >
                {/* Left half: Solid 100% */}
                <div
                  className="w-1/2 h-full flex flex-col justify-between p-3"
                  style={{ backgroundColor: hexStr }}
                >
                  <span className="self-start px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-black/45 text-white backdrop-blur-xs">
                    Solid
                  </span>
                  <span
                    className="text-xs font-mono font-bold"
                    style={{
                      color: whiteContrast >= blackContrast ? "#ffffff" : "#09090b",
                    }}
                  >
                    {hexStr}
                  </span>
                </div>

                {/* Right half: Live Alpha */}
                <div
                  className="w-1/2 h-full flex flex-col justify-between p-3 border-l border-white/20"
                  style={{ backgroundColor: rgbaStr }}
                >
                  <span className="self-end px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-black/45 text-white backdrop-blur-xs">
                    {alpha}% Alpha
                  </span>
                  <span
                    className="text-xs font-mono font-bold self-end"
                    style={{
                      color:
                        alpha > 50 && whiteContrast >= blackContrast
                          ? "#ffffff"
                          : "#09090b",
                    }}
                  >
                    {alpha < 100 ? hex8Str : "100%"}
                  </span>
                </div>
              </div>
            </div>

            {/* Live WCAG Text Contrast Check against White & Black */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
                Readability & WCAG Contrast
              </span>
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Sun className="h-3.5 w-3.5 text-amber-500" />
                    <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                      White
                    </span>
                  </div>
                  <span
                    className={`text-xs font-mono font-bold px-1.5 py-0.5 rounded ${
                      whiteContrast >= 4.5
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        : "bg-zinc-200/70 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                    }`}
                  >
                    {whiteContrast.toFixed(1)}:1
                  </span>
                </div>

                <div className="p-2.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Moon className="h-3.5 w-3.5 text-indigo-500" />
                    <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                      Black
                    </span>
                  </div>
                  <span
                    className={`text-xs font-mono font-bold px-1.5 py-0.5 rounded ${
                      blackContrast >= 4.5
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        : "bg-zinc-200/70 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                    }`}
                  >
                    {blackContrast.toFixed(1)}:1
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Primary Hue & Opacity Sliders (Immediate Visual Access) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-4 rounded-xl bg-zinc-50/80 dark:bg-zinc-950/50 border border-zinc-200/70 dark:border-zinc-800/80">
            {/* Hue Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                  Hue Spectrum (0° – 360°)
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    max={360}
                    value={hsv.h}
                    onChange={(e) =>
                      setHsv((p) => ({
                        ...p,
                        h: clamp(Math.round(Number(e.target.value) || 0), 0, 360),
                      }))
                    }
                    aria-label="Hue degrees"
                    className="w-16 h-7 px-2 text-right text-xs font-mono font-bold rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100"
                  />
                  <span className="text-xs font-mono font-bold text-zinc-500">
                    °
                  </span>
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                value={hsv.h}
                onChange={(e) =>
                  setHsv((p) => ({ ...p, h: Number(e.target.value) }))
                }
                aria-label="Primary Hue Spectrum"
                className="w-full h-3.5 rounded-full appearance-none cursor-pointer border border-zinc-300/90 dark:border-zinc-700 shadow-inner"
                style={{
                  background:
                    "linear-gradient(to right, #ef4444 0%, #eab308 17%, #22c55e 33%, #06b6d4 50%, #3b82f6 67%, #a855f7 83%, #ef4444 100%)",
                  ["--slider-thumb-color" as any]: `hsl(${hsv.h}, 100%, 50%)`,
                }}
              />
            </div>

            {/* Opacity / Alpha Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                  Opacity / Alpha (0% – 100%)
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={alpha}
                    onChange={(e) =>
                      setAlpha(
                        clamp(Math.round(Number(e.target.value) || 0), 0, 100)
                      )
                    }
                    aria-label="Opacity percentage"
                    className="w-16 h-7 px-2 text-right text-xs font-mono font-bold rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100"
                  />
                  <span className="text-xs font-mono font-bold text-zinc-500">
                    %
                  </span>
                </div>
              </div>
              <div
                className="relative h-3.5 w-full rounded-full overflow-hidden border border-zinc-300/90 dark:border-zinc-700 flex items-center"
                style={{ background: CHECKERBOARD_BG }}
              >
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={alpha}
                  onChange={(e) => setAlpha(Number(e.target.value))}
                  aria-label="Color Opacity Percentage"
                  className="w-full h-full appearance-none cursor-pointer border-0 bg-transparent"
                  style={{
                    background: `linear-gradient(to right, rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0), rgb(${rgb.r}, ${rgb.g}, ${rgb.b}))`,
                    ["--slider-thumb-color" as any]: hexStr,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Native Color Dialog + Screen Eyedropper + HEX/HEXA Input + Save + Random */}
          <div className="flex flex-wrap items-end gap-3">
            <label
              className="relative flex h-11 w-11 shrink-0 cursor-pointer rounded-xl overflow-hidden border-2 border-zinc-200 dark:border-zinc-700 shadow-xs group"
              title="Open system color dialog"
            >
              <input
                type="color"
                value={hexStr}
                onChange={(e) => {
                  const parsed = parseHexInput(e.target.value);
                  if (parsed) setFromRgb(parsed.rgb);
                }}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                aria-label="System color dialog"
              />
              <span
                className="block w-full h-full rounded-xl"
                style={{ backgroundColor: hexStr }}
              />
              <span className="absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity">
                <Pipette className="h-4 w-4 text-white drop-shadow" />
              </span>
            </label>

            {supportsEyeDropper && (
              <button
                type="button"
                onClick={handleEyeDropper}
                className="h-11 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 hover:text-red-600 hover:border-red-500 transition-colors text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                title="Pick any color from your screen"
              >
                <Pipette className="h-4 w-4" />
                <span>Pick from Screen</span>
              </button>
            )}

            <div className="flex-1 min-w-[180px]">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                HEX / HEXA Code (Supports #RRGGBB & #RRGGBBAA)
              </label>
              <input
                type="text"
                value={inputHex.toUpperCase()}
                onChange={handleHexInput}
                maxLength={9}
                className="h-11 w-full px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono font-bold text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-red-500 transition-all uppercase"
                placeholder="#3982F6"
              />
            </div>

            <button
              type="button"
              onClick={saveCurrentColor}
              className="h-11 px-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              title="Save current color to history"
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>Save Swatch</span>
            </button>

            <button
              type="button"
              onClick={handleRandomColor}
              className="h-11 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white transition-colors text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
              title="Generate random color"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Random</span>
            </button>
          </div>

          {/* Quick Presets & Saved Swatches */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mr-1">
                Presets:
              </span>
              {PRESET_SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => {
                    const parsed = parseHexInput(swatch);
                    if (parsed) setFromRgb(parsed.rgb);
                  }}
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

            {savedColors.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mr-1">
                  Saved:
                </span>
                {savedColors.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      const parsed = parseHexInput(item);
                      if (parsed) setFromRgb(parsed.rgb, parsed.alpha ?? 100);
                    }}
                    className="h-6 w-6 rounded-md border border-black/15 dark:border-white/15 transition-transform hover:scale-110 cursor-pointer"
                    style={{ backgroundColor: item }}
                    title={`Load saved ${item}`}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setSavedColors([]);
                    try {
                      localStorage.removeItem("swifttools_saved_colors");
                    } catch {}
                  }}
                  className="p-1 text-zinc-400 hover:text-red-600 transition-colors cursor-pointer"
                  title="Clear saved colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* RGB & HSL Channel Sliders Side-by-Side */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
            {/* RGB Sliders */}
            <div className="space-y-3.5">
              <div className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                RGB Channel Sliders (0 – 255)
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
                        onChange={(e) =>
                          handleRgbChannel(ch, Number(e.target.value))
                        }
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
                      onChange={(e) =>
                        handleRgbChannel(ch, Number(e.target.value))
                      }
                      aria-label={`${labels[ch]} numeric value`}
                      className="w-14 h-8 px-2 text-right text-xs font-mono font-bold rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-red-500"
                    />
                  </div>
                );
              })}
            </div>

            {/* HSL Sliders */}
            <div className="space-y-3.5">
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
                      onChange={(e) =>
                        handleHslChannel(item.ch, Number(e.target.value))
                      }
                      aria-label={`${item.label} slider`}
                      className="w-full h-3 rounded-full appearance-none cursor-pointer border border-zinc-300/90 dark:border-zinc-700 shadow-inner"
                      style={{
                        background: item.bg,
                        ["--slider-thumb-color" as any]: hexStr,
                      }}
                    />
                  </div>
                  <div className="flex items-center gap-0.5">
                    <input
                      type="number"
                      min={item.min}
                      max={item.max}
                      value={item.val}
                      onChange={(e) =>
                        handleHslChannel(item.ch, Number(e.target.value))
                      }
                      aria-label={`${item.label} numeric value`}
                      className="w-14 h-8 px-2 text-right text-xs font-mono font-bold rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-red-500"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Tints & Shades Strip */}
          <div className="space-y-2 pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Interactive Tints & Shades (Click any step to select)
              </span>
              <span className="text-[11px] text-zinc-400">
                Light (92%) → Dark (14%)
              </span>
            </div>
            <div className="grid grid-cols-9 gap-1.5">
              {shadeSteps.map((step) => (
                <button
                  key={step.l}
                  type="button"
                  onClick={() => setFromRgb(step.rgb)}
                  className="group relative h-11 rounded-lg border border-black/10 dark:border-white/10 transition-transform hover:scale-105 cursor-pointer flex items-end justify-center p-1"
                  style={{ backgroundColor: step.hex }}
                  title={`Select ${step.hex}`}
                >
                  <span
                    className="text-[9px] font-mono font-bold opacity-85 group-hover:opacity-100"
                    style={{ color: step.l > 52 ? "#09090b" : "#ffffff" }}
                  >
                    {step.hex}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Instant Color Harmonies */}
          <div className="space-y-2.5 pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              <Sparkles className="h-3.5 w-3.5 text-red-500" />
              Matching Color Harmonies (Click swatch to apply)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {harmonies.map((group) => (
                <div
                  key={group.label}
                  className="p-3 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 space-y-2"
                >
                  <div className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400">
                    {group.label}
                  </div>
                  <div className="flex gap-1.5">
                    {group.items.map((item, idx) => (
                      <button
                        key={`${group.label}-${idx}`}
                        type="button"
                        onClick={() => setFromRgb(item.rgb)}
                        className="flex-1 h-9 rounded-lg border border-black/10 dark:border-white/10 transition-transform hover:scale-105 cursor-pointer flex items-center justify-center"
                        style={{ backgroundColor: item.hex }}
                        title={`Use ${item.hex}`}
                      >
                        <span className="text-[10px] font-mono font-bold px-1 py-0.5 rounded bg-black/35 text-white">
                          {item.hex}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* All 8 Copyable Output Formats (Including Opacity / Alpha Formats) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "HEX", value: hexStr },
          { label: "HEXA (With Opacity)", value: hex8Str },
          { label: "RGB", value: rgbStr },
          { label: "RGBA (With Opacity)", value: rgbaStr },
          { label: "HSL", value: hslStr },
          { label: "HSLA (With Opacity)", value: hslaStr },
          { label: "HSV / HSB", value: hsvStr },
          { label: "CMYK / Tailwind", value: `${cmykStr} • ${tailwindStr}` },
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
            <CopyButton value={value} label={label} />
          </div>
        ))}
      </div>
    </div>
  );
}
