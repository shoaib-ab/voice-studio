/**
 * Pure TypeScript Client-Side GIF89a Encoder, Frame Extractor & Transform Engine
 * Zero external runtime dependencies — runs 100% in browser memory.
 */

export interface GifFrameInput {
  imageData: ImageData;
  delayMs: number; // Frame delay in milliseconds
}

export interface GifEncodeOptions {
  width: number;
  height: number;
  frames: GifFrameInput[];
  loopCount?: number; // 0 = infinite loop
  maxColors?: number; // 16, 32, 64, 128, 256
  fuzz?: number; // Color quantization tolerance (0-40)
  onProgress?: (ratio: number) => void;
}

export interface ExtractedFrame {
  id: string;
  index: number;
  dataUrl: string;
  imageData: ImageData;
  delayMs: number;
  timestampSec: number;
  width: number;
  height: number;
}

/**
 * Quantizes an RGBA ImageData buffer into a palette of up to `maxColors` (power of 2, max 256)
 * and returns `{ palette: Uint8Array (3 * paletteSize), indexedPixels: Uint8Array }`.
 */
function quantizeFrame(
  rgba: Uint8ClampedArray,
  maxColors = 256,
  fuzz = 0
): { palette: Uint8Array; indexed: Uint8Array; colorDepth: number } {
  const targetColors = Math.max(16, Math.min(256, maxColors));
  const colorDepth = Math.max(4, Math.ceil(Math.log2(targetColors)));
  const paletteSize = 1 << colorDepth;

  // Determine bit shift based on target palette size and fuzz factor
  const pixelCount = rgba.length >> 2;
  const indexed = new Uint8Array(pixelCount);

  // Sample unique colors with adaptive bit quantization
  const freqMap = new Map<number, { r: number; g: number; b: number; count: number }>();
  const shift = fuzz > 20 ? 4 : fuzz > 8 ? 3 : targetColors <= 64 ? 4 : 3;
  const stride = pixelCount > 120000 ? 3 : pixelCount > 50000 ? 2 : 1;

  for (let i = 0; i < pixelCount; i += stride) {
    const offset = i << 2;
    const a = rgba[offset + 3];
    if (a < 32) continue;
    const r = rgba[offset];
    const g = rgba[offset + 1];
    const b = rgba[offset + 2];
    const key = ((r >> shift) << 12) | ((g >> shift) << 6) | (b >> shift);
    const existing = freqMap.get(key);
    if (existing) {
      existing.r += r;
      existing.g += g;
      existing.b += b;
      existing.count += 1;
    } else {
      freqMap.set(key, { r, g, b, count: 1 });
    }
  }

  // Sort buckets by frequency and take up to (paletteSize - 1), reserving index 0 for black/transparent
  const sortedBuckets = Array.from(freqMap.values()).sort((a, b) => b.count - a.count);
  const chosenCount = Math.min(paletteSize - 1, sortedBuckets.length);

  const palette = new Uint8Array(paletteSize * 3);
  const palR = new Int32Array(chosenCount + 1);
  const palG = new Int32Array(chosenCount + 1);
  const palB = new Int32Array(chosenCount + 1);

  for (let i = 0; i < chosenCount; i++) {
    const b = sortedBuckets[i];
    const r = Math.round(b.r / b.count);
    const g = Math.round(b.g / b.count);
    const bl = Math.round(b.b / b.count);
    const idx = i + 1;
    palette[idx * 3] = r;
    palette[idx * 3 + 1] = g;
    palette[idx * 3 + 2] = bl;
    palR[idx] = r;
    palG[idx] = g;
    palB[idx] = bl;
  }

  // Cache 15-bit RGB lookup to nearest palette index for fast mapping
  const lut = new Int16Array(32768);
  lut.fill(-1);

  for (let i = 0; i < pixelCount; i++) {
    const offset = i << 2;
    if (rgba[offset + 3] < 32) {
      indexed[i] = 0;
      continue;
    }
    const r = rgba[offset];
    const g = rgba[offset + 1];
    const b = rgba[offset + 2];
    const key15 = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    let bestIdx = lut[key15];
    if (bestIdx === -1) {
      bestIdx = 1;
      let bestDist = 0x7fffffff;
      for (let p = 1; p <= chosenCount; p++) {
        const dr = r - palR[p];
        const dg = g - palG[p];
        const db = b - palB[p];
        const dist = dr * dr + dg * dg + db * db;
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = p;
          if (dist === 0) break;
        }
      }
      lut[key15] = bestIdx;
    }
    indexed[i] = bestIdx;
  }

  return { palette, indexed, colorDepth };
}

/**
 * Standard GIF89a LZW Variable-Length Encoder
 */
function lzwEncode(indexedPixels: Uint8Array, minCodeSize: number): number[] {
  const clearCode = 1 << minCodeSize;
  const endCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let nextCode = endCode + 1;

  // Dictionary mapping (prefix << 8) | suffix -> code
  const dict = new Int32Array(4096 * 256);
  dict.fill(-1);

  const outBytes: number[] = [];
  let bitBuffer = 0;
  let bitCount = 0;

  const writeCode = (code: number, size: number) => {
    bitBuffer |= code << bitCount;
    bitCount += size;
    while (bitCount >= 8) {
      outBytes.push(bitBuffer & 0xff);
      bitBuffer >>= 8;
      bitCount -= 8;
    }
  };

  writeCode(clearCode, codeSize);

  if (indexedPixels.length === 0) {
    writeCode(endCode, codeSize);
    if (bitCount > 0) outBytes.push(bitBuffer & 0xff);
    return outBytes;
  }

  let prefix = indexedPixels[0];

  for (let i = 1; i < indexedPixels.length; i++) {
    const k = indexedPixels[i];
    const dictKey = (prefix << 8) | k;
    const found = dict[dictKey];
    if (found !== -1) {
      prefix = found;
    } else {
      writeCode(prefix, codeSize);
      if (nextCode < 4096) {
        dict[dictKey] = nextCode;
        if (nextCode === 1 << codeSize && codeSize < 12) {
          codeSize++;
        }
        nextCode++;
      } else {
        writeCode(clearCode, codeSize);
        dict.fill(-1);
        codeSize = minCodeSize + 1;
        nextCode = endCode + 1;
      }
      prefix = k;
    }
  }

  writeCode(prefix, codeSize);
  writeCode(endCode, codeSize);
  if (bitCount > 0) {
    outBytes.push(bitBuffer & 0xff);
  }

  return outBytes;
}

/**
 * Encodes multiple frames into a standard animated GIF89a Blob
 */
export async function encodeAnimatedGif(options: GifEncodeOptions): Promise<Blob> {
  const {
    width,
    height,
    frames,
    loopCount = 0,
    maxColors = 256,
    fuzz = 0,
    onProgress,
  } = options;

  const bytes: number[] = [];
  const writeByte = (b: number) => bytes.push(b & 0xff);
  const writeShort = (v: number) => {
    bytes.push(v & 0xff, (v >> 8) & 0xff);
  };
  const writeAscii = (str: string) => {
    for (let i = 0; i < str.length; i++) {
      bytes.push(str.charCodeAt(i) & 0xff);
    }
  };

  // 1. GIF89a Header
  writeAscii("GIF89a");

  // 2. Logical Screen Descriptor (Use local color table per frame for maximum color accuracy)
  writeShort(width);
  writeShort(height);
  writeByte(0x70); // No GCT, 8-bit color resolution
  writeByte(0x00); // Background color index
  writeByte(0x00); // Default pixel aspect ratio

  // 3. Netscape 2.0 Application Extension for Looping
  writeByte(0x21); // Extension Introducer
  writeByte(0xff); // Application Extension Label
  writeByte(0x0b); // Block Size (11)
  writeAscii("NETSCAPE2.0");
  writeByte(0x03); // Sub-block size
  writeByte(0x01); // Loop sub-block ID
  writeShort(loopCount >= 0 ? loopCount : 0); // 0 = infinite
  writeByte(0x00); // Block Terminator

  // 4. Encode Each Frame
  for (let idx = 0; idx < frames.length; idx++) {
    const frame = frames[idx];
    const delayCs = Math.max(2, Math.round(frame.delayMs / 10)); // GIF delay is in 1/100s

    const { palette, indexed, colorDepth } = quantizeFrame(
      frame.imageData.data,
      maxColors,
      fuzz
    );

    // Graphic Control Extension
    writeByte(0x21); // Extension Introducer
    writeByte(0xf9); // Graphic Control Label
    writeByte(0x04); // Byte size
    writeByte(0x04); // Disposal method 1 (Do not dispose / overwrite)
    writeShort(delayCs);
    writeByte(0x00); // Transparent color index (not active)
    writeByte(0x00); // Block terminator

    // Image Descriptor
    writeByte(0x2c); // Image Separator
    writeShort(0); // Left
    writeShort(0); // Top
    writeShort(width);
    writeShort(height);
    const lctSizeBits = colorDepth - 1;
    writeByte(0x80 | lctSizeBits); // Local Color Table Flag = 1 + size

    // Write Local Color Table
    for (let p = 0; p < palette.length; p++) {
      writeByte(palette[p]);
    }

    // LZW Image Data
    const minCodeSize = Math.max(2, colorDepth);
    writeByte(minCodeSize);
    const compressed = lzwEncode(indexed, minCodeSize);

    // Write 255-byte sub-blocks
    let pos = 0;
    while (pos < compressed.length) {
      const chunkLen = Math.min(255, compressed.length - pos);
      writeByte(chunkLen);
      for (let k = 0; k < chunkLen; k++) {
        writeByte(compressed[pos + k]);
      }
      pos += chunkLen;
    }
    writeByte(0x00); // Sub-block terminator

    if (onProgress) {
      onProgress((idx + 1) / frames.length);
      // Yield briefly to keep UI responsive
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  // 5. GIF Trailer
  writeByte(0x3b);

  return new Blob([new Uint8Array(bytes)], { type: "image/gif" });
}

/**
 * Extracts frames from an HTMLVideoElement between startSec and endSec at the target FPS.
 */
export async function extractFramesFromVideoElement(
  video: HTMLVideoElement,
  options: {
    startSec: number;
    endSec: number;
    fps: number;
    targetWidth: number;
    targetHeight: number;
    maxFrames?: number;
    onProgress?: (ratio: number) => void;
  }
): Promise<ExtractedFrame[]> {
  const {
    startSec,
    endSec,
    fps,
    targetWidth,
    targetHeight,
    maxFrames = 150,
    onProgress,
  } = options;

  const duration = Math.max(0.2, endSec - startSec);
  const rawFrameCount = Math.max(2, Math.round(duration * fps));
  const frameCount = Math.min(maxFrames, rawFrameCount);
  const stepSec = duration / frameCount;
  const delayMs = Math.round(1000 / fps);

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;

  const extracted: ExtractedFrame[] = [];
  const wasPaused = video.paused;
  video.pause();

  for (let i = 0; i < frameCount; i++) {
    const timeSec = Math.min(video.duration || endSec, startSec + i * stepSec);
    await new Promise<void>((resolve) => {
      const onSeeked = () => {
        video.removeEventListener("seeked", onSeeked);
        resolve();
      };
      video.addEventListener("seeked", onSeeked);
      video.currentTime = timeSec;
      // Safety fallback timeout in case seeked doesn't fire
      setTimeout(() => {
        video.removeEventListener("seeked", onSeeked);
        resolve();
      }, 350);
    });

    ctx.clearRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(video, 0, 0, targetWidth, targetHeight);
    const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.88);

    extracted.push({
      id: `frame-${i}-${Date.now()}`,
      index: i,
      dataUrl,
      imageData,
      delayMs,
      timestampSec: Number(timeSec.toFixed(2)),
      width: targetWidth,
      height: targetHeight,
    });

    if (onProgress) {
      onProgress((i + 1) / frameCount);
    }
  }

  if (!wasPaused) {
    video.play().catch(() => {});
  }

  return extracted;
}

/**
 * Decodes an animated GIF or WebP Blob into individual frames using the modern WebCodecs ImageDecoder API
 * (with automatic Canvas fallback for browsers without ImageDecoder or single-frame images).
 */
export async function decodeAnimatedImageFrames(
  fileOrBlob: Blob,
  maxFrames = 120
): Promise<ExtractedFrame[]> {
  const mimeType = fileOrBlob.type || "image/gif";

  // 1. Try native WebCodecs ImageDecoder if supported (Chrome/Edge/Firefox/Safari 16.4+)
  if (typeof (window as any).ImageDecoder !== "undefined") {
    try {
      const arrayBuf = await fileOrBlob.arrayBuffer();
      const ImageDecoderClass = (window as any).ImageDecoder;
      const decoder = new ImageDecoderClass({
        data: arrayBuf,
        type: mimeType,
      });
      await decoder.tracks.ready;
      const track = decoder.tracks.selectedTrack;
      const frameCount = Math.min(maxFrames, Math.max(1, track?.frameCount || 1));

      const frames: ExtractedFrame[] = [];
      let cumulativeSec = 0;

      for (let i = 0; i < frameCount; i++) {
        const result = await decoder.decode({ frameIndex: i });
        const vf = result.image;
        const w = vf.displayWidth || vf.codedWidth || 480;
        const h = vf.displayHeight || vf.codedHeight || 360;
        // duration in WebCodecs VideoFrame is in microseconds
        const delayMs = vf.duration ? Math.max(20, Math.round(vf.duration / 1000)) : 100;

        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
        ctx.drawImage(vf, 0, 0, w, h);
        vf.close();

        const imageData = ctx.getImageData(0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/png");

        frames.push({
          id: `gif-frame-${i}-${Date.now()}`,
          index: i,
          dataUrl,
          imageData,
          delayMs,
          timestampSec: Number(cumulativeSec.toFixed(2)),
          width: w,
          height: h,
        });
        cumulativeSec += delayMs / 1000;
      }

      decoder.close();
      if (frames.length > 0) {
        return frames;
      }
    } catch {
      // Fallback below
    }
  }

  // 2. Fallback: Load via <img> into Canvas
  const url = URL.createObjectURL(fileOrBlob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });

    const w = img.naturalWidth || 480;
    const h = img.naturalHeight || 360;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0, w, h);
    const imageData = ctx.getImageData(0, 0, w, h);
    const dataUrl = canvas.toDataURL("image/png");

    return [
      {
        id: `img-frame-0-${Date.now()}`,
        index: 0,
        dataUrl,
        imageData,
        delayMs: 100,
        timestampSec: 0,
        width: w,
        height: h,
      },
    ];
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Applies transformations (resize, crop, flip, rotate, filter, text overlay) to a list of frames
 */
export interface FrameTransformConfig {
  targetWidth?: number;
  targetHeight?: number;
  crop?: { x: number; y: number; width: number; height: number } | null;
  rotateDeg?: 0 | 90 | 180 | 270;
  flipH?: boolean;
  flipV?: boolean;
  filter?: "none" | "grayscale" | "sepia" | "invert" | "high-contrast" | "warm";
  caption?: {
    topText?: string;
    bottomText?: string;
    centerText?: string;
    fontSize?: number;
    textColor?: string;
    strokeColor?: string;
    fontFamily?: string;
  };
}

export function transformFrames(
  frames: ExtractedFrame[],
  config: FrameTransformConfig
): ExtractedFrame[] {
  if (frames.length === 0) return [];
  const first = frames[0];
  const srcW = first.width;
  const srcH = first.height;

  const cropRect = config.crop || { x: 0, y: 0, width: srcW, height: srcH };
  const isRotated90 = config.rotateDeg === 90 || config.rotateDeg === 270;
  const baseOutW = config.targetWidth || cropRect.width;
  const baseOutH = config.targetHeight || cropRect.height;
  const outW = isRotated90 ? baseOutH : baseOutW;
  const outH = isRotated90 ? baseOutW : baseOutH;

  const srcCanvas = document.createElement("canvas");
  srcCanvas.width = srcW;
  srcCanvas.height = srcH;
  const srcCtx = srcCanvas.getContext("2d")!;

  const dstCanvas = document.createElement("canvas");
  dstCanvas.width = outW;
  dstCanvas.height = outH;
  const dstCtx = dstCanvas.getContext("2d", { willReadFrequently: true })!;

  return frames.map((frame, i) => {
    srcCtx.putImageData(frame.imageData, 0, 0);

    dstCtx.save();
    dstCtx.clearRect(0, 0, outW, outH);

    // Apply CSS filter on canvas if requested
    if (config.filter === "grayscale") {
      dstCtx.filter = "grayscale(100%)";
    } else if (config.filter === "sepia") {
      dstCtx.filter = "sepia(100%)";
    } else if (config.filter === "invert") {
      dstCtx.filter = "invert(100%)";
    } else if (config.filter === "high-contrast") {
      dstCtx.filter = "contrast(145%) saturate(130%)";
    } else if (config.filter === "warm") {
      dstCtx.filter = "sepia(35%) saturate(140%) brightness(105%)";
    } else {
      dstCtx.filter = "none";
    }

    dstCtx.translate(outW / 2, outH / 2);
    if (config.rotateDeg) {
      dstCtx.rotate((config.rotateDeg * Math.PI) / 180);
    }
    dstCtx.scale(config.flipH ? -1 : 1, config.flipV ? -1 : 1);

    dstCtx.drawImage(
      srcCanvas,
      cropRect.x,
      cropRect.y,
      cropRect.width,
      cropRect.height,
      -baseOutW / 2,
      -baseOutH / 2,
      baseOutW,
      baseOutH
    );
    dstCtx.restore();

    // Draw Caption Text Overlay if present
    if (config.caption) {
      const {
        topText = "",
        bottomText = "",
        centerText = "",
        fontSize = 28,
        textColor = "#ffffff",
        strokeColor = "#000000",
        fontFamily = "Impact, Inter, sans-serif",
      } = config.caption;

      const scaledFont = Math.max(12, Math.round((fontSize * outW) / 480));
      dstCtx.save();
      dstCtx.font = `900 ${scaledFont}px ${fontFamily}`;
      dstCtx.textAlign = "center";
      dstCtx.lineJoin = "round";
      dstCtx.lineWidth = Math.max(3, Math.round(scaledFont / 6));
      dstCtx.strokeStyle = strokeColor;
      dstCtx.fillStyle = textColor;

      if (topText.trim()) {
        const y = scaledFont + 12;
        dstCtx.strokeText(topText.trim(), outW / 2, y, outW - 20);
        dstCtx.fillText(topText.trim(), outW / 2, y, outW - 20);
      }
      if (centerText.trim()) {
        const y = outH / 2 + scaledFont / 3;
        dstCtx.strokeText(centerText.trim(), outW / 2, y, outW - 20);
        dstCtx.fillText(centerText.trim(), outW / 2, y, outW - 20);
      }
      if (bottomText.trim()) {
        const y = outH - 16;
        dstCtx.strokeText(bottomText.trim(), outW / 2, y, outW - 20);
        dstCtx.fillText(bottomText.trim(), outW / 2, y, outW - 20);
      }
      dstCtx.restore();
    }

    const newImageData = dstCtx.getImageData(0, 0, outW, outH);
    const newDataUrl = dstCanvas.toDataURL("image/png");

    return {
      ...frame,
      index: i,
      imageData: newImageData,
      dataUrl: newDataUrl,
      width: outW,
      height: outH,
    };
  });
}

/**
 * Generates a vibrant, multi-frame sample animation in memory so users can test
 * any GIF tool (Optimizer, Splitter, Crop, Reverse, Add Text, GIF to MP4) immediately.
 */
export function generateSampleAnimationFrames(
  width = 480,
  height = 300,
  frameCount = 16
): ExtractedFrame[] {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const frames: ExtractedFrame[] = [];

  for (let i = 0; i < frameCount; i++) {
    const t = i / frameCount;
    const angle = t * Math.PI * 2;

    // Gradient background
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, "#0f172a");
    grad.addColorStop(0.5, "#1e1b4b");
    grad.addColorStop(1, "#31102f");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Animated glowing rings & bouncing orb
    const cx = width * 0.5 + Math.cos(angle) * (width * 0.22);
    const cy = height * 0.5 + Math.sin(angle * 2) * (height * 0.18);

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 42, 0, Math.PI * 2);
    ctx.fillStyle = "#ef4444";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#fca5a5";
    ctx.stroke();

    // Secondary orbiting satellite
    const sx = width * 0.5 - Math.cos(angle) * (width * 0.26);
    const sy = height * 0.5 + Math.cos(angle) * (height * 0.2);
    ctx.beginPath();
    ctx.arc(sx, sy, 24, 0, Math.PI * 2);
    ctx.fillStyle = "#38bdf8";
    ctx.fill();

    // HUD frame counter badge
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = "bold 20px Inter, system-ui, sans-serif";
    ctx.fillText(`TheSwiftTools GIF Studio • Frame ${i + 1}/${frameCount}`, 22, 36);

    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.font = "600 13px monospace";
    ctx.fillText(`${width}x${height}px • 10 FPS • ${(i * 0.1).toFixed(1)}s`, 22, height - 18);
    ctx.restore();

    frames.push({
      id: `sample-${i}`,
      index: i,
      dataUrl: canvas.toDataURL("image/png"),
      imageData: ctx.getImageData(0, 0, width, height),
      delayMs: 100,
      timestampSec: Number((i * 0.1).toFixed(2)),
      width,
      height,
    });
  }

  return frames;
}
