"use client";

import * as React from "react";
import Link from "next/link";
import JSZip from "jszip";
import {
  Film,
  Image as ImageIcon,
  Upload,
  Link2,
  Download,
  Scissors,
  Expand,
  Crop,
  Minimize2,
  Sparkles,
  Type,
  RotateCw,
  Play,
  Pause,
  Trash2,
  Plus,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  Monitor,
  Sliders,
  Layers,
  Zap,
  RefreshCw,
  FlipHorizontal,
  FlipVertical,
  Clock,
  FileVideo,
  HelpCircle,
  ArrowRight,
} from "lucide-react";
import {
  encodeAnimatedGif,
  extractFramesFromVideoElement,
  decodeAnimatedImageFrames,
  transformFrames,
  generateSampleAnimationFrames,
  ExtractedFrame,
} from "@/utils/gifEngine";
import { buildApiUrl } from "@/lib/api-base";
import { SuiteHeaderBlock, SuiteNavItem } from "@/components/ui/suite-scroll-nav";

export type GifToolMode =
  | "video-to-gif"
  | "gif-maker"
  | "gif-to-mp4"
  | "gif-resizer"
  | "crop-gif"
  | "compress-gif"
  | "gif-splitter"
  | "add-text-to-gif"
  | "reverse-gif"
  | "webp-to-gif";

export interface GifToolConfig {
  mode: GifToolMode;
  slug: string;
  navLabel: string;
  h1: string;
  subtitle: string;
  seoTitle: string;
  seoDescription: string;
  guideHeading: string;
  guideParagraphs: string[];
  tips: string[];
  faqs: Array<{ question: string; answer: string }>;
}

export const GIF_SUITE_TOOLS: Record<GifToolMode, GifToolConfig> = {
  "video-to-gif": {
    mode: "video-to-gif",
    slug: "/tools/video-to-gif",
    navLabel: "Video to GIF",
    h1: "MP4 Video to GIF Converter",
    subtitle:
      "Convert MP4, WebM, MOV, and AVI video clips into smooth, lightweight animated GIFs directly in your browser or via FFmpeg palette optimization.",
    seoTitle:
      "MP4 Video to GIF Converter Online Free (No Watermark, Local Processing) | TheSwiftTools",
    seoDescription:
      "Free online MP4, WebM, MOV, and AVI video to animated GIF converter. Trim start and end times, choose 5 to 30 FPS frame rate, resize dimensions, and convert locally in your browser with zero file size limits.",
    guideHeading: "Upload and convert video to GIF",
    guideParagraphs: [
      "With this online video to GIF converter you can upload your MP4, WebM, MOV, AVI, or M4V video files—or fetch a video from a direct URL or screen recording—and turn them into high-quality animated GIFs without watermarks.",
      "After loading your video, select the exact segment you want to cut by entering the start and end times (or pausing the video player and clicking 'Use current video position'). You can also configure the frame rate (FPS), output resolution, and loop count (0 for infinite looping).",
      "Once your animated GIF is generated, use the integrated action bar directly below the output preview to crop, resize, compress, reverse, add captions, or split frames in one click.",
    ],
    tips: [
      "Frame rate (FPS) controls how many frames are shown per second. Higher FPS (15–25 fps) gives smoother, cinema-grade motion, while 8–12 fps dramatically reduces GIF file size.",
      "To keep file size and browser memory reasonable, adjust the clip duration relative to your frame rate: up to 60 seconds at 5 FPS, 30 seconds at 10 FPS, and 15 seconds at 20+ FPS.",
      "Pause the video preview at any moment and click 'Use current video position' next to Start Time or End Time for frame-accurate trimming.",
      "Use the Resize, Crop, Optimize, and Add Text buttons directly beneath the generated GIF output to chain edits without re-uploading.",
    ],
    faqs: [
      {
        question: "How do I convert an MP4 video to an animated GIF without losing quality?",
        answer:
          "Upload your MP4 file, set a clean start and end range using the 'Use current video position' buttons, select 15 FPS and 480px or 600px width, and click 'Convert to GIF!'. For maximum 256-color accuracy, you can also toggle FFmpeg palette optimization.",
      },
      {
        question: "What does the 'Local processing' checkbox do?",
        answer:
          "When 'Local processing' is checked (the default), your video is decoded and encoded into a GIF89a file entirely inside your browser's RAM using HTML5 Canvas and WebCodecs. Your video never leaves your device and file size is unlimited.",
      },
      {
        question: "Can I record my screen and turn it directly into a GIF?",
        answer:
          "Yes! Click the 'Record Screen to GIF' button in the upload bar to capture any browser tab, window, or desktop region and immediately trim and convert the recording to an animated GIF.",
      },
      {
        question: "How can I make my converted GIF smaller for Discord, Slack, or GitHub?",
        answer:
          "After generating your GIF, click 'Optimize' in the output toolbar below the preview. You can reduce the color table (e.g. 128 or 64 colors), apply lossy LZW compression, or drop every 2nd frame to cut file size by 50%–75%.",
      },
    ],
  },

  "gif-maker": {
    mode: "gif-maker",
    slug: "/tools/gif-maker",
    navLabel: "GIF Maker",
    h1: "Animated GIF Maker from Images",
    subtitle:
      "Upload multiple JPG, PNG, or WebP images, arrange frame order, customize per-frame delay timing, and build smooth looping GIF animations.",
    seoTitle:
      "Animated GIF Maker Online Free — Create GIF from JPG, PNG & WebP Images | TheSwiftTools",
    seoDescription:
      "Combine multiple JPG, PNG, and WebP images into a custom animated GIF online. Reorder frames, set individual frame delays in milliseconds, add captions, and download instantly.",
    guideHeading: "Create an animated GIF from multiple images",
    guideParagraphs: [
      "Upload a sequence of JPG, PNG, or WebP images to build a custom stop-motion animation, product showcase, tutorial slideshow, or social media banner.",
      "You can reorder individual frames, duplicate key frames for pauses, adjust global delay time (in milliseconds) or set custom hold durations on specific frames, and automatically fit or center-crop mixed image dimensions.",
    ],
    tips: [
      "A delay of 100ms equals 10 frames per second (FPS); 50ms equals 20 FPS; 500ms holds each slide for half a second.",
      "You can set a custom delay on the final frame (e.g., 1500ms) so viewers can read the ending state before the GIF loops.",
      "If your uploaded images have different aspect ratios, select 'Fit with padding' or 'Center fill' so no frames appear stretched.",
    ],
    faqs: [
      {
        question: "How many images can I combine in the GIF Maker?",
        answer:
          "Because processing happens locally in your browser memory, you can upload dozens or even hundreds of JPG, PNG, and WebP frames without server upload limits.",
      },
      {
        question: "Can I set different display durations for individual frames?",
        answer:
          "Yes. Every frame card in the timeline has its own delay input (in milliseconds) so you can hold title cards or final frames longer than transition frames.",
      },
      {
        question: "Does the GIF Maker loop infinitely by default?",
        answer:
          "Yes, setting Loop Count to 0 embeds the standard Netscape 2.0 infinite loop extension so your GIF repeats continuously on all browsers and chat apps.",
      },
    ],
  },

  "gif-to-mp4": {
    mode: "gif-to-mp4",
    slug: "/tools/gif-to-mp4",
    navLabel: "GIF to MP4",
    h1: "GIF to MP4 Video Converter",
    subtitle:
      "Convert animated GIFs into lightweight, fast-loading H.264 MP4 or WebM videos for Instagram, TikTok, WhatsApp, and modern web performance.",
    seoTitle:
      "GIF to MP4 Converter Online Free — Turn Animated GIF into Video | TheSwiftTools",
    seoDescription:
      "Convert animated GIF files to crisp H.264 MP4 or WebM videos online for free. Reduce file size by up to 85% while keeping smooth frame timing for Instagram, WhatsApp, and web embeds.",
    guideHeading: "Convert animated GIF to MP4 video",
    guideParagraphs: [
      "Animated GIFs use a 1989 uncompressed LZW palette format that often produces huge file sizes. Converting an animated GIF to an H.264 MP4 or VP9 WebM video typically shrinks file size by 75% to 90% while improving playback smoothness.",
      "MP4 files are also required when sharing animations on Instagram Reels, TikTok, YouTube Shorts, and WhatsApp status updates.",
    ],
    tips: [
      "If your GIF is very short (under 2 seconds), set 'Repeat / Loop count in MP4' to 2x or 3x so social platforms accept the video length.",
      "All generated MP4 files use YUV420p pixel format and the +faststart flag for 100% compatibility across iOS Safari, Android, Windows, and macOS.",
    ],
    faqs: [
      {
        question: "Why is an MP4 video so much smaller than an animated GIF?",
        answer:
          "GIF stores every frame as an independent 256-color bitmap, whereas MP4 uses inter-frame motion compensation (H.264) that only encodes pixel changes between frames, reducing file size by up to 90%.",
      },
      {
        question: "Will the converted MP4 play on iPhone, WhatsApp, and Instagram?",
        answer:
          "Yes. Our converter outputs even-dimension H.264 video with YUV420p chroma subsampling and fast-start headers, which is universally supported on iOS, Android, WhatsApp, and Instagram.",
      },
    ],
  },

  "gif-resizer": {
    mode: "gif-resizer",
    slug: "/tools/gif-resizer",
    navLabel: "Resize",
    h1: "Online Animated GIF Resizer",
    subtitle:
      "Resize animated GIF width and height by exact pixel dimensions, scale percentage, or social presets (Discord 128×128 emoji, Slack, 480p) without breaking animation.",
    seoTitle:
      "Resize GIF Online Free — Change Animated GIF Dimensions & Scale | TheSwiftTools",
    seoDescription:
      "Resize animated GIF images online without losing animation. Scale by percentage or exact pixel width and height, lock aspect ratio, or resize for Discord & Slack emojis.",
    guideHeading: "Resize animated GIF dimensions online",
    guideParagraphs: [
      "Resizing an animated GIF in standard photo editors often flattens it into a static single-frame image. Our GIF Resizer decodes every frame, scales each canvas with high-quality bilinear interpolation, and re-assembles the animated GIF with original frame delays intact.",
      "Use our 1-click presets for Discord custom emojis (128×128), Slack icons, or web banners, or type any custom width and height.",
    ],
    tips: [
      "Reducing a GIF's width and height by 50% cuts the total pixel count per frame by 75%, which is the fastest way to shrink a heavy GIF.",
      "Keep 'Lock aspect ratio' enabled to prevent your animation from looking squished or stretched.",
    ],
    faqs: [
      {
        question: "How do I resize an animated GIF for a Discord or Slack emoji?",
        answer:
          "Upload your GIF, click the '128×128 Discord/Slack Emoji' preset button, and click 'Resize GIF!'. The tool automatically scales all frames to 128×128 pixels and optimizes the color palette to stay under Discord's 256KB emoji limit.",
      },
      {
        question: "Does resizing a GIF preserve its animation speed?",
        answer:
          "Yes, every individual frame's centisecond delay is preserved identically when re-encoding the resized GIF.",
      },
    ],
  },

  "crop-gif": {
    mode: "crop-gif",
    slug: "/tools/crop-gif",
    navLabel: "Crop",
    h1: "Crop Animated GIF Online",
    subtitle:
      "Trim unwanted borders, letterbox bars, or watermarks from animated GIFs using interactive aspect-ratio presets (1:1, 16:9, 9:16, 4:3) or exact pixel coordinates.",
    seoTitle:
      "Crop GIF Online Free — Visual Animated GIF Cropper (1:1, 16:9, Custom) | TheSwiftTools",
    seoDescription:
      "Crop animated GIF files online for free. Remove black bars, cut square 1:1 avatars, or specify exact X, Y, Width, and Height coordinates across all GIF frames.",
    guideHeading: "Crop animated GIF to any aspect ratio",
    guideParagraphs: [
      "Use our visual GIF cropper to cut out a specific region of an animated GIF or remove top and bottom black letterbox bars.",
      "Every frame in the animation is cropped to the exact same bounding box and re-encoded into a crisp animated GIF.",
    ],
    tips: [
      "Use the 1:1 Square preset to quickly turn widescreen video GIFs into profile avatars or reaction stickers.",
      "Cropping out static background margins also reduces the file size of your GIF.",
    ],
    faqs: [
      {
        question: "Can I crop an animated GIF to a square 1:1 ratio?",
        answer:
          "Yes! Click the '1:1 Square' preset button above the crop controls to automatically center a square crop box on your GIF, then fine-tune the X/Y offset if needed.",
      },
      {
        question: "Will cropping remove black bars from a video GIF?",
        answer:
          "Yes. Increase the Top (Y) offset and decrease the Height until the top and bottom letterbox bars are excluded, then click 'Crop GIF!'.",
      },
    ],
  },

  "compress-gif": {
    mode: "compress-gif",
    slug: "/tools/compress-gif",
    navLabel: "Optimize",
    h1: "GIF Optimizer & File Size Compressor",
    subtitle:
      "Shrink animated GIF file size by up to 75% using adaptive color palette reduction (256 → 32 colors), lossy LZW fuzz compression, and smart frame dropping.",
    seoTitle:
      "Compress & Optimize GIF Online Free — Reduce Animated GIF File Size | TheSwiftTools",
    seoDescription:
      "Reduce animated GIF file size online for free. Optimize GIFs with color table reduction (256 to 32 colors), lossy LZW compression, and frame skipping with live KB comparison.",
    guideHeading: "Optimize and compress animated GIF file size",
    guideParagraphs: [
      "Large GIFs slow down web pages and fail upload limits on Discord, GitHub, email signatures, and forums. Our GIF Optimizer provides three complementary ways to shrink GIFs: color quantization, lossy LZW fuzz tolerance, and frame decimation.",
      "Compare the original file size against the optimized output side by side before downloading.",
    ],
    tips: [
      "Dropping from 256 colors to 128 or 64 colors usually saves 25%–40% file size with almost no visible difference on screen recordings and UI demos.",
      "Enabling 'Drop every 2nd frame' cuts the frame count in half while doubling each remaining frame's delay so the animation plays at the exact same real-time speed!",
    ],
    faqs: [
      {
        question: "How does 'Drop every 2nd frame' keep the same animation duration?",
        answer:
          "When every 2nd frame is removed, our optimizer automatically doubles the delay duration of the remaining frames so the total playback length and speed stay 100% identical while halving the data size.",
      },
      {
        question: "What is the best setting to compress a GIF under 1MB or 256KB?",
        answer:
          "Combine 64 colors, Fuzz compression around 15, and 'Drop every 2nd frame'. If the GIF is still too large, click 'Resize' below the output to reduce the pixel width by 25%.",
      },
    ],
  },

  "gif-splitter": {
    mode: "gif-splitter",
    slug: "/tools/gif-splitter",
    navLabel: "Split",
    h1: "GIF to Frames Splitter (Extract GIF Frames)",
    subtitle:
      "Deconstruct any animated GIF or video clip into individual numbered PNG/JPG frames with exact centisecond timestamps and 1-click ZIP batch download.",
    seoTitle:
      "Split GIF into Frames Online Free — Extract PNG/JPG Images from GIF | TheSwiftTools",
    seoDescription:
      "Extract all frames from an animated GIF or video into individual PNG or JPG images online. Inspect frame delays, download single frames, or export all frames as a ZIP archive.",
    guideHeading: "Split animated GIF into individual image frames",
    guideParagraphs: [
      "Need to grab a specific still image from an animated GIF, inspect how an animation was timed, or edit individual frames? Upload any GIF (or video) to extract every frame into a browsable gallery.",
      "Each extracted frame displays its frame number, dimensions, cumulative timestamp, and hold duration in milliseconds. Download any single frame as a crisp PNG or download the entire sequence as a single `.zip` archive.",
    ],
    tips: [
      "Click 'Download All Frames (.ZIP)' to get a neatly numbered folder (`frame_001.png`, `frame_002.png`, ...) ready for Photoshop, Figma, or our GIF Maker.",
      "You can also click 'Edit in GIF Maker' to delete unwanted frames or change specific frame delays and re-build the GIF.",
    ],
    faqs: [
      {
        question: "Can I download all extracted GIF frames at once?",
        answer:
          "Yes! Click the 'Download All Frames (.ZIP)' button to package every extracted frame into a single ZIP file directly in your browser.",
      },
      {
        question: "What image format are the extracted GIF frames saved in?",
        answer:
          "Frames are extracted as lossless PNG images so no compression artifacts are introduced.",
      },
    ],
  },

  "add-text-to-gif": {
    mode: "add-text-to-gif",
    slug: "/tools/add-text-to-gif",
    navLabel: "Add Text",
    h1: "Add Text & Captions to Animated GIF",
    subtitle:
      "Overlay bold meme captions, subtitles, or watermarks at the top, center, or bottom of any animated GIF with custom font size, color, and outline stroke.",
    seoTitle:
      "Add Text to GIF Online Free — Meme Caption & Subtitle Maker for GIFs | TheSwiftTools",
    seoDescription:
      "Add custom text, captions, and meme headlines to animated GIFs online for free. Customize top, center, and bottom text, font size, colors, and outline stroke across all frames.",
    guideHeading: "Add captions and text overlays to animated GIFs",
    guideParagraphs: [
      "Turn any animated GIF into a reaction meme, instructional callout, or branded social graphic by adding crisp text overlays across every frame.",
      "Configure top, center, and bottom text lines independently, adjust font size and fill color, and add a high-contrast outline stroke so your caption stays readable over both dark and bright video frames.",
    ],
    tips: [
      "Classic meme captions use white text (#FFFFFF) with a thick black stroke (#000000) so the letters pop against any background.",
      "Changes preview live on the canvas before you render the final downloadable GIF.",
    ],
    faqs: [
      {
        question: "Does the text stay visible across all frames of the animated GIF?",
        answer:
          "Yes. Our engine renders your vector text and outline stroke onto every frame in the animation sequence before encoding the final GIF.",
      },
      {
        question: "Can I add both top and bottom text to a GIF at the same time?",
        answer:
          "Yes, you can type independent captions into the Top Text, Center Text, and Bottom Text fields simultaneously.",
      },
    ],
  },

  "reverse-gif": {
    mode: "reverse-gif",
    slug: "/tools/reverse-gif",
    navLabel: "Effects / Reverse",
    h1: "Reverse GIF, Boomerang & Speed Changer",
    subtitle:
      "Play animated GIFs backwards, create seamless forward-and-backward Boomerang loops, change playback speed (0.25x–4x), and apply visual filters.",
    seoTitle:
      "Reverse GIF & Change GIF Speed Online Free (Boomerang Loop Maker) | TheSwiftTools",
    seoDescription:
      "Reverse animated GIF frames, create seamless ping-pong Boomerang loops, speed up or slow down GIF playback (0.25x to 4x), and apply grayscale or sepia effects online.",
    guideHeading: "Reverse GIF playback, create Boomerang loops & adjust speed",
    guideParagraphs: [
      "With our GIF Effects & Speed Studio you can reverse the frame order of any animated GIF to play it backwards, or enable 'Ping-Pong Boomerang' mode so the animation plays forward and then smoothly reverses back to the start.",
      "You can also speed up sluggish animations (1.5x, 2x, 3x, 4x) or slow down fast clips (0.5x, 0.25x), flip horizontally/vertically, rotate 90°/180°/270°, and apply color filters.",
    ],
    tips: [
      "Ping-Pong (Boomerang) mode doubles the frame sequence by appending the reversed frames to the end of the original clip, eliminating abrupt loop jumps.",
      "Speeding up a GIF adjusts the centisecond delay header of each frame without dropping frames.",
    ],
    faqs: [
      {
        question: "How do I make a Boomerang loop from a GIF?",
        answer:
          "Upload your GIF, select 'Boomerang (Forward + Reverse)' under Loop Direction, and click 'Apply Effects & Render GIF!'. The animation will play forward to the end and seamlessly reverse back to frame 1.",
      },
      {
        question: "Can I change the speed of a GIF without losing frames?",
        answer:
          "Yes! Using the Speed Multiplier (0.25x to 4x) scales each frame's display delay time while keeping every frame intact.",
      },
    ],
  },

  "webp-to-gif": {
    mode: "webp-to-gif",
    slug: "/tools/webp-to-gif",
    navLabel: "WebP to GIF",
    h1: "WebP & APNG to Animated GIF Converter",
    subtitle:
      "Convert animated or static WebP and APNG files into universally supported .GIF images for legacy apps, email clients, and editors.",
    seoTitle:
      "WebP to GIF Converter Online Free — Convert Animated WebP to GIF | TheSwiftTools",
    seoDescription:
      "Convert animated or static WebP and APNG images into standard .GIF files online for free. Decode multi-frame WebP animations in your browser or via FFmpeg with zero watermarks.",
    guideHeading: "Convert animated WebP or APNG to standard GIF",
    guideParagraphs: [
      "Many websites, sticker packs, and chat apps serve animations as `.webp` files, which cannot be opened or posted in older image editors, email clients, or forums that strictly require `.gif` files.",
      "Upload any animated or static WebP, APNG, or AVIF image to decode its frames and convert it into a universally compatible GIF89a file.",
    ],
    tips: [
      "After converting your WebP to GIF, you can immediately use the Crop, Resize, Add Text, or Optimize tools below the output image.",
      "Enable 'Local processing' for instant browser WebCodecs decoding, or uncheck it to use our server-side FFmpeg decoder for unusual WebP containers.",
    ],
    faqs: [
      {
        question: "Does this converter support multi-frame animated WebP files?",
        answer:
          "Yes! Our converter uses the WebCodecs ImageDecoder API (plus FFmpeg server fallback) to extract every animation frame and its exact millisecond delay from animated WebP files.",
      },
      {
        question: "Can I also convert WebP animations directly to MP4 video?",
        answer:
          "Yes. Once your WebP is loaded, click 'Convert to MP4' in the output toolbar below the preview to export an H.264 MP4 video.",
      },
    ],
  },
};

const NAV_ITEMS: SuiteNavItem[] = [
  { id: "gif-maker", label: "GIF Maker", href: "/tools/gif-maker", icon: Sparkles },
  { id: "video-to-gif", label: "Video to GIF", href: "/tools/video-to-gif", icon: Film },
  { id: "gif-to-mp4", label: "GIF to MP4", href: "/tools/gif-to-mp4", icon: FileVideo },
  { id: "gif-resizer", label: "Resize GIF", href: "/tools/gif-resizer", icon: Expand },
  { id: "crop-gif", label: "Crop GIF", href: "/tools/crop-gif", icon: Crop },
  { id: "compress-gif", label: "Optimize GIF", href: "/tools/compress-gif", icon: Minimize2 },
  { id: "reverse-gif", label: "Effects & Reverse", href: "/tools/reverse-gif", icon: RefreshCw },
  { id: "gif-splitter", label: "Split Frames", href: "/tools/gif-splitter", icon: Scissors },
  { id: "add-text-to-gif", label: "Add Text", href: "/tools/add-text-to-gif", icon: Type },
  { id: "webp-to-gif", label: "WebP to GIF", href: "/tools/webp-to-gif", icon: Layers },
];

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function GifStudioTool({ initialMode }: { initialMode: GifToolMode }) {
  const [activeMode, setActiveMode] = React.useState<GifToolMode>(initialMode);
  React.useEffect(() => {
    setActiveMode(initialMode);
  }, [initialMode]);

  const config = GIF_SUITE_TOOLS[activeMode];

  // Upload & Source State
  const [localProcessing, setLocalProcessing] = React.useState(true);
  const [sourceUrlInput, setSourceUrlInput] = React.useState("");
  const [sourceVideoUrl, setSourceVideoUrl] = React.useState<string | null>(null);
  const [sourceFileName, setSourceFileName] = React.useState<string>("");
  const [sourceFileSize, setSourceFileSize] = React.useState<number>(0);
  const [rawSourceBlob, setRawSourceBlob] = React.useState<Blob | null>(null);

  // Extracted Frames State (shared across GIF Maker, Resize, Crop, Optimize, Split, Add Text, Reverse)
  const [frames, setFrames] = React.useState<ExtractedFrame[]>([]);

  // Video-to-GIF Controls
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const [videoDuration, setVideoDuration] = React.useState<number>(10);
  const [currentVideoTime, setCurrentVideoTime] = React.useState<number>(0);
  const [startSec, setStartSec] = React.useState<number>(0);
  const [endSec, setEndSec] = React.useState<number>(5);
  const [fps, setFps] = React.useState<number>(10);
  const [sizePreset, setSizePreset] = React.useState<string>("480");
  const [loopCount, setLoopCount] = React.useState<number>(0);

  // Resize & Crop Controls
  const [resizeWidth, setResizeWidth] = React.useState<number>(480);
  const [resizeHeight, setResizeHeight] = React.useState<number>(300);
  const [lockAspect, setLockAspect] = React.useState<boolean>(true);
  const [cropX, setCropX] = React.useState<number>(0);
  const [cropY, setCropY] = React.useState<number>(0);
  const [cropW, setCropW] = React.useState<number>(480);
  const [cropH, setCropH] = React.useState<number>(300);

  // Optimize / Compress Controls
  const [maxColors, setMaxColors] = React.useState<number>(128);
  const [fuzzLevel, setFuzzLevel] = React.useState<number>(12);
  const [frameDropMode, setFrameDropMode] = React.useState<"none" | "every2" | "every3">("none");

  // Reverse / Speed / Effects Controls
  const [directionMode, setDirectionMode] = React.useState<"normal" | "reverse" | "boomerang">(
    initialMode === "reverse-gif" ? "reverse" : "normal"
  );
  const [speedMultiplier, setSpeedMultiplier] = React.useState<number>(1.0);
  const [rotateDeg, setRotateDeg] = React.useState<0 | 90 | 180 | 270>(0);
  const [flipH, setFlipH] = React.useState<boolean>(false);
  const [flipV, setFlipV] = React.useState<boolean>(false);
  const [colorFilter, setColorFilter] = React.useState<
    "none" | "grayscale" | "sepia" | "invert" | "high-contrast" | "warm"
  >("none");

  // Add Text / Caption Controls
  const [topText, setTopText] = React.useState<string>("");
  const [centerText, setCenterText] = React.useState<string>("");
  const [bottomText, setBottomText] = React.useState<string>("");
  const [fontSize, setFontSize] = React.useState<number>(32);
  const [textColor, setTextColor] = React.useState<string>("#ffffff");
  const [strokeColor, setStrokeColor] = React.useState<string>("#000000");

  // GIF Maker global delay
  const [globalDelayMs, setGlobalDelayMs] = React.useState<number>(100);

  // Output Result State
  const [isProcessing, setIsProcessing] = React.useState<boolean>(false);
  const [progressRatio, setProgressRatio] = React.useState<number>(0);
  const [statusMessage, setStatusMessage] = React.useState<string>("");
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const [outputGifUrl, setOutputGifUrl] = React.useState<string | null>(null);
  const [outputGifBlob, setOutputGifBlob] = React.useState<Blob | null>(null);
  const [outputGifWidth, setOutputGifWidth] = React.useState<number>(480);
  const [outputGifHeight, setOutputGifHeight] = React.useState<number>(300);
  const [outputFrameCount, setOutputFrameCount] = React.useState<number>(0);

  const [outputMp4Url, setOutputMp4Url] = React.useState<string | null>(null);
  const [outputMp4Size, setOutputMp4Size] = React.useState<number>(0);

  // Screen Recording State
  const [isRecordingScreen, setIsRecordingScreen] = React.useState<boolean>(false);
  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null);

  // Max recommended duration based on FPS (matching Ezgif's tip)
  const maxRecommendedSec = React.useMemo(() => {
    if (fps <= 5) return 60;
    if (fps <= 10) return 30;
    if (fps <= 15) return 20;
    if (fps <= 20) return 15;
    return 10;
  }, [fps]);

  // Sync dimensions when frames change
  React.useEffect(() => {
    if (frames.length > 0) {
      const w = frames[0].width;
      const h = frames[0].height;
      setResizeWidth(w);
      setResizeHeight(h);
      setCropX(0);
      setCropY(0);
      setCropW(w);
      setCropH(h);
    }
  }, [frames]);

  // Handle Single or Multi-File Upload
  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMessage(null);
    const filesArray = Array.from(fileList);
    const first = filesArray[0];
    setSourceFileName(first.name);
    setSourceFileSize(filesArray.reduce((acc, f) => acc + f.size, 0));
    setRawSourceBlob(first);

    // Check if video file
    const isVideo =
      first.type.startsWith("video/") ||
      /\.(mp4|webm|mov|avi|mkv|m4v|ogv)$/i.test(first.name);

    if (isVideo) {
      const objUrl = URL.createObjectURL(first);
      setSourceVideoUrl(objUrl);
      setStartSec(0);
      setEndSec(5);
      setStatusMessage(`Loaded video "${first.name}" (${formatBytes(first.size)})`);
      return;
    }

    // Multiple images uploaded (e.g. for GIF Maker)
    if (filesArray.length > 1) {
      setIsProcessing(true);
      setStatusMessage(`Loading ${filesArray.length} image frames...`);
      try {
        const loadedFrames: ExtractedFrame[] = [];
        let baseW = 480;
        let baseH = 360;

        for (let i = 0; i < filesArray.length; i++) {
          const f = filesArray[i];
          const url = URL.createObjectURL(f);
          try {
            const img = await new Promise<HTMLImageElement>((res, rej) => {
              const el = new Image();
              el.onload = () => res(el);
              el.onerror = rej;
              el.src = url;
            });
            if (i === 0) {
              baseW = Math.min(800, img.naturalWidth || 480);
              baseH = Math.round(
                ((img.naturalHeight || 360) * baseW) / (img.naturalWidth || 480)
              );
            }
            const c = document.createElement("canvas");
            c.width = baseW;
            c.height = baseH;
            const ctx = c.getContext("2d", { willReadFrequently: true })!;
            ctx.fillStyle = "#000000";
            ctx.fillRect(0, 0, baseW, baseH);
            // Center-fit image
            const scale = Math.min(baseW / img.naturalWidth, baseH / img.naturalHeight);
            const dw = Math.round(img.naturalWidth * scale);
            const dh = Math.round(img.naturalHeight * scale);
            const dx = Math.round((baseW - dw) / 2);
            const dy = Math.round((baseH - dh) / 2);
            ctx.drawImage(img, dx, dy, dw, dh);

            loadedFrames.push({
              id: `upload-${i}-${Date.now()}`,
              index: i,
              dataUrl: c.toDataURL("image/png"),
              imageData: ctx.getImageData(0, 0, baseW, baseH),
              delayMs: globalDelayMs,
              timestampSec: Number(((i * globalDelayMs) / 1000).toFixed(2)),
              width: baseW,
              height: baseH,
            });
          } finally {
            URL.revokeObjectURL(url);
          }
        }
        setFrames(loadedFrames);
        setStatusMessage(`Loaded ${loadedFrames.length} frames (${baseW}×${baseH}px)`);
      } catch (err: any) {
        setErrorMessage(err?.message || "Failed to load image frames.");
      } finally {
        setIsProcessing(false);
      }
      return;
    }

    // Single animated GIF / WebP / PNG / JPG
    setIsProcessing(true);
    setStatusMessage(`Decoding frames from "${first.name}"...`);
    try {
      const decoded = await decodeAnimatedImageFrames(first, 140);
      setFrames(decoded);
      setStatusMessage(
        `Decoded ${decoded.length} frame${decoded.length === 1 ? "" : "s"} (${decoded[0]?.width}×${decoded[0]?.height}px)`
      );
    } catch (err: any) {
      setErrorMessage(err?.message || "Could not decode image file.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Load Built-in Sample Video or Animation
  const handleLoadSample = async () => {
    setErrorMessage(null);
    if (activeMode === "video-to-gif") {
      setSourceVideoUrl("/samples/demo/dubbing/source.mp4?v=hd2");
      setSourceFileName("hd-nature-scenes-demo.mp4");
      setSourceFileSize(965000);
      setStartSec(0);
      setEndSec(4.5);
      setStatusMessage("Loaded 720p HD multi-scene sample MP4 video. Adjust start/end or click Convert to GIF!");
    } else {
      setIsProcessing(true);
      setStatusMessage("Generating 16-frame sample animation...");
      const sampleFrames = generateSampleAnimationFrames(480, 300, 16);
      setFrames(sampleFrames);
      setSourceFileName("sample-animation.gif");
      const sampleBlob = await encodeAnimatedGif({
        width: 480,
        height: 300,
        frames: sampleFrames,
        maxColors: 128,
      });
      setSourceFileSize(sampleBlob.size);
      setRawSourceBlob(sampleBlob);
      setOutputGifBlob(sampleBlob);
      setOutputGifUrl(URL.createObjectURL(sampleBlob));
      setOutputGifWidth(480);
      setOutputGifHeight(300);
      setOutputFrameCount(sampleFrames.length);
      setIsProcessing(false);
      setStatusMessage("Sample 16-frame animated GIF loaded and ready!");
    }
  };

  // Load from Direct URL
  const handleLoadFromUrl = async () => {
    const clean = sourceUrlInput.trim();
    if (!clean) return;
    setErrorMessage(null);
    setIsProcessing(true);
    setStatusMessage("Fetching media from URL...");
    try {
      if (/\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(clean) || activeMode === "video-to-gif") {
        setSourceVideoUrl(clean);
        setSourceFileName(clean.split("/").pop() || "remote-video.mp4");
        setStatusMessage("Loaded video URL into preview player.");
      } else {
        const resp = await fetch(clean);
        if (!resp.ok) throw new Error(`HTTP ${resp.status} while fetching URL`);
        const blob = await resp.blob();
        setRawSourceBlob(blob);
        setSourceFileSize(blob.size);
        setSourceFileName(clean.split("/").pop() || "remote-animation.gif");
        const decoded = await decodeAnimatedImageFrames(blob, 120);
        setFrames(decoded);
        setStatusMessage(`Decoded ${decoded.length} frames from URL.`);
      }
    } catch (err: any) {
      setErrorMessage(
        err?.message || "Unable to fetch URL directly due to CORS. Download the file and drop it above."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  // Screen Recorder to GIF (like Ezgif's Screen recorder tab!)
  const handleToggleScreenRecord = async () => {
    if (isRecordingScreen && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecordingScreen(false);
      return;
    }
    try {
      setErrorMessage(null);
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 15 },
        audio: false,
      });
      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setIsRecordingScreen(false);
        const blob = new Blob(chunks, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        setRawSourceBlob(blob);
        setSourceFileSize(blob.size);
        setSourceFileName(`screen-recording-${Date.now()}.webm`);
        setSourceVideoUrl(url);
        setActiveMode("video-to-gif");
        setStartSec(0);
        setEndSec(5);
        setStatusMessage("Screen recording captured! Trim start/end and click Convert to GIF.");
      };

      recorder.start();
      setIsRecordingScreen(true);
      setStatusMessage("Recording screen... Click 'Stop Recording' when finished.");
    } catch (err: any) {
      setIsRecordingScreen(false);
      setErrorMessage(err?.message || "Screen recording was cancelled or blocked by browser permissions.");
    }
  };

  // Core Action 1: Convert Video to GIF (Local Browser OR Server FFmpeg)
  const handleConvertVideoToGif = async () => {
    if (!videoRef.current && !rawSourceBlob) {
      await handleLoadSample();
      return;
    }

    setErrorMessage(null);
    setIsProcessing(true);
    setProgressRatio(0.05);

    try {
      const videoEl = videoRef.current;
      const validStart = Math.max(0, Number(startSec) || 0);
      const validEnd = Math.max(validStart + 0.3, Number(endSec) || validStart + 4);

      const natW = videoEl?.videoWidth || 640;
      const natH = videoEl?.videoHeight || 360;
      const targetW =
        sizePreset === "original"
          ? Math.min(800, natW)
          : Math.min(800, Math.max(120, Number(sizePreset) || 480));
      const targetH = Math.max(80, Math.round((natH * targetW) / Math.max(1, natW)));

      // If Local Processing is unchecked AND we have a raw file/blob, use FFmpeg server palettegen/paletteuse
      if (!localProcessing && rawSourceBlob) {
        setStatusMessage("Processing on server with FFmpeg palettegen + paletteuse...");
        const resp = await fetch(
          `/api/gif/convert?mode=video-to-gif&start=${validStart}&end=${validEnd}&fps=${fps}&width=${targetW}&loop=${loopCount}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/octet-stream" },
            body: rawSourceBlob,
          }
        );
        if (resp.ok) {
          const gifBlob = await resp.blob();
          const gifUrl = URL.createObjectURL(gifBlob);
          setOutputGifBlob(gifBlob);
          setOutputGifUrl(gifUrl);
          setOutputGifWidth(targetW);
          setOutputGifHeight(targetH);
          const decoded = await decodeAnimatedImageFrames(gifBlob, 120);
          setFrames(decoded);
          setOutputFrameCount(decoded.length);
          setProgressRatio(1);
          setStatusMessage(
            `Converted to GIF (${formatBytes(gifBlob.size)}, ${decoded.length} frames, ${targetW}×${targetH}px)`
          );
          setIsProcessing(false);
          return;
        }
      }

      // Local Browser Processing via HTML5 Video + Canvas + GIF89a LZW Encoder
      if (!videoEl) {
        throw new Error("Video player is not ready yet.");
      }

      setStatusMessage("Extracting frames from video in browser...");
      const extracted = await extractFramesFromVideoElement(videoEl, {
        startSec: validStart,
        endSec: validEnd,
        fps,
        targetWidth: targetW,
        targetHeight: targetH,
        maxFrames: 150,
        onProgress: (r) => setProgressRatio(r * 0.5),
      });

      setFrames(extracted);
      setStatusMessage(`Encoding ${extracted.length} frames into GIF89a...`);

      const gifBlob = await encodeAnimatedGif({
        width: targetW,
        height: targetH,
        frames: extracted.map((f) => ({
          imageData: f.imageData,
          delayMs: Math.max(20, Math.round(f.delayMs / speedMultiplier)),
        })),
        loopCount,
        maxColors,
        fuzz: fuzzLevel,
        onProgress: (r) => setProgressRatio(0.5 + r * 0.5),
      });

      const gifUrl = URL.createObjectURL(gifBlob);
      setOutputGifBlob(gifBlob);
      setOutputGifUrl(gifUrl);
      setOutputGifWidth(targetW);
      setOutputGifHeight(targetH);
      setOutputFrameCount(extracted.length);
      setStatusMessage(
        `Created animated GIF (${formatBytes(gifBlob.size)}, ${extracted.length} frames, ${targetW}×${targetH}px)`
      );
    } catch (err: any) {
      setErrorMessage(err?.message || "Video to GIF conversion failed.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Core Action 2: Render / Process Frames for GIF Maker, Resize, Crop, Optimize, Reverse, Add Text, WebP to GIF
  const handleRenderFromFrames = async () => {
    let workingFrames = frames;
    if (workingFrames.length === 0) {
      workingFrames = generateSampleAnimationFrames(480, 300, 16);
      setFrames(workingFrames);
    }

    setErrorMessage(null);
    setIsProcessing(true);
    setProgressRatio(0.1);
    setStatusMessage("Applying frame transformations and encoding GIF89a...");

    try {
      // 1. Optional frame dropping (Optimize mode)
      let filtered = [...workingFrames];
      let delayBoost = 1;
      if (activeMode === "compress-gif" && frameDropMode === "every2" && filtered.length > 2) {
        filtered = filtered.filter((_, idx) => idx % 2 === 0);
        delayBoost = 2;
      } else if (
        activeMode === "compress-gif" &&
        frameDropMode === "every3" &&
        filtered.length > 3
      ) {
        filtered = filtered.filter((_, idx) => idx % 3 !== 2);
        delayBoost = 1.5;
      }

      // 2. Direction (Reverse / Boomerang)
      if (directionMode === "reverse") {
        filtered = [...filtered].reverse();
      } else if (directionMode === "boomerang" && filtered.length > 2) {
        const rev = [...filtered].slice(1, -1).reverse();
        filtered = [...filtered, ...rev];
      }

      // 3. Spatial & Visual Transformations (Resize, Crop, Rotate, Flip, Filter, Text Captions)
      const transformed = transformFrames(filtered, {
        targetWidth: activeMode === "gif-resizer" ? resizeWidth : undefined,
        targetHeight: activeMode === "gif-resizer" ? resizeHeight : undefined,
        crop:
          activeMode === "crop-gif"
            ? {
                x: Math.max(0, cropX),
                y: Math.max(0, cropY),
                width: Math.max(32, cropW),
                height: Math.max(32, cropH),
              }
            : null,
        rotateDeg,
        flipH,
        flipV,
        filter: colorFilter,
        caption:
          topText.trim() || centerText.trim() || bottomText.trim()
            ? {
                topText,
                centerText,
                bottomText,
                fontSize,
                textColor,
                strokeColor,
              }
            : undefined,
      });

      const finalW = transformed[0]?.width || 480;
      const finalH = transformed[0]?.height || 300;

      const gifBlob = await encodeAnimatedGif({
        width: finalW,
        height: finalH,
        frames: transformed.map((f) => ({
          imageData: f.imageData,
          delayMs: Math.max(
            20,
            Math.round(((f.delayMs || globalDelayMs) * delayBoost) / speedMultiplier)
          ),
        })),
        loopCount,
        maxColors: activeMode === "compress-gif" ? maxColors : 256,
        fuzz: activeMode === "compress-gif" ? fuzzLevel : 4,
        onProgress: (r) => setProgressRatio(0.2 + r * 0.8),
      });

      const url = URL.createObjectURL(gifBlob);
      setOutputGifBlob(gifBlob);
      setOutputGifUrl(url);
      setOutputGifWidth(finalW);
      setOutputGifHeight(finalH);
      setOutputFrameCount(transformed.length);
      setStatusMessage(
        `Rendered animated GIF: ${formatBytes(gifBlob.size)} • ${transformed.length} frames • ${finalW}×${finalH}px`
      );
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to encode GIF.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Core Action 3: Convert GIF to MP4 Video
  const handleConvertGifToMp4 = async () => {
    setErrorMessage(null);
    setIsProcessing(true);
    setStatusMessage("Converting animated GIF to H.264 MP4 video...");
    try {
      let sourceBlob = outputGifBlob || rawSourceBlob;
      if (!sourceBlob) {
        const sampleFrames = generateSampleAnimationFrames(480, 300, 16);
        setFrames(sampleFrames);
        sourceBlob = await encodeAnimatedGif({
          width: 480,
          height: 300,
          frames: sampleFrames,
        });
        setOutputGifBlob(sourceBlob);
        setOutputGifUrl(URL.createObjectURL(sourceBlob));
        setSourceFileSize(sourceBlob.size);
      }

      const resp = await fetch(buildApiUrl("/api/gif/convert?mode=gif-to-mp4"), {
        method: "POST",
        headers: { "Content-Type": "application/octet-stream" },
        body: sourceBlob,
      });

      if (!resp.ok) {
        throw new Error("Server MP4 conversion failed.");
      }

      const mp4Blob = await resp.blob();
      const mp4Url = URL.createObjectURL(mp4Blob);
      setOutputMp4Url(mp4Url);
      setOutputMp4Size(mp4Blob.size);
      setStatusMessage(
        `Converted GIF (${formatBytes(sourceBlob.size)}) → MP4 (${formatBytes(mp4Blob.size)})!`
      );
    } catch (err: any) {
      setErrorMessage(err?.message || "GIF to MP4 conversion failed.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Download all extracted frames as a ZIP archive (for GIF Splitter)
  const handleDownloadFramesZip = async () => {
    if (frames.length === 0) return;
    setIsProcessing(true);
    setStatusMessage("Packaging frames into ZIP archive...");
    try {
      const zip = new JSZip();
      for (let i = 0; i < frames.length; i++) {
        const f = frames[i];
        const b64 = f.dataUrl.replace(/^data:image\/[a-z]+;base64,/, "");
        const num = String(i + 1).padStart(3, "0");
        zip.file(`frame_${num}_${f.delayMs}ms.png`, b64, { base64: true });
      }
      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(sourceFileName || "gif").replace(/\.[^.]+$/, "")}_frames.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      setStatusMessage(`Downloaded ${frames.length} frames as ZIP!`);
    } finally {
      setIsProcessing(false);
    }
  };

  // Chain output GIF directly into another tool mode (just like Ezgif's toolbar below output!)
  const handleChainAction = async (targetMode: GifToolMode) => {
    if (outputGifBlob) {
      const decoded = await decodeAnimatedImageFrames(outputGifBlob, 140);
      setFrames(decoded);
      setSourceFileSize(outputGifBlob.size);
    }
    setActiveMode(targetMode);
    if (targetMode === "reverse-gif") {
      setDirectionMode("reverse");
    }
  };

  return (
    <div className="page-shell">
      {/* ─── UNIFIED SUITE NAVIGATION BAR & CENTERED HERO HEADER ─────────── */}
      <SuiteHeaderBlock
        ariaLabel="GIF & Animation Studio Tools Navigation"
        items={NAV_ITEMS}
        activeId={activeMode}
        onSelectItem={(id) => setActiveMode(id as GifToolMode)}
        extraLinks={[
          { label: "Trim Video", href: "/tools/trim-video", icon: Scissors, tone: "amber" },
          { label: "Video Filters", href: "/tools/video-filters", icon: Sliders, tone: "red" },
        ]}
        suiteLabel="GIF & Animation Studio"
        engineLabel="Local WebCodecs & FFmpeg Palette Engine"
        title={config.h1}
        subtitle={config.subtitle}
      />

      {/* ─── MAIN WORKSPACE CARD ─────────────────────────────────────────── */}
      <div className="rounded-2xl sm:rounded-3xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/95 shadow-xl card-pad-lg space-y-6">
        {/* ─── UPLOAD DROPZONE + DIRECT URL + LOCAL PROCESSING CHECKBOX ──── */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-4">
            <div className="flex items-center gap-2.5">
              <Film className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0" />
              <span className="font-bold text-sm sm:text-base text-zinc-900 dark:text-zinc-100">
                {sourceFileName || "Choose, paste, or drag and drop a file below"}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleLoadSample}
                className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs font-bold text-zinc-800 dark:text-zinc-200 transition-colors cursor-pointer"
              >
                Load Sample {activeMode === "video-to-gif" ? "Video" : "GIF"}
              </button>
              <button
                type="button"
                onClick={handleToggleScreenRecord}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isRecordingScreen
                    ? "bg-red-600 text-white animate-pulse"
                    : "border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 hover:bg-red-100"
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
                <span>{isRecordingScreen ? "Stop Screen Recording" : "Record Screen to GIF"}</span>
              </button>
            </div>
          </div>
          <label className="block text-xs sm:text-sm font-bold text-zinc-800 dark:text-zinc-200">
            Choose, paste, or drag and drop {activeMode === "gif-maker" ? "images (JPG, PNG, WebP)" : "a file"} here:
          </label>

          <label className="relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50/70 dark:bg-zinc-950/60 hover:border-red-500 dark:hover:border-red-500 p-6 sm:p-8 transition-colors cursor-pointer">
            <input
              type="file"
              multiple={activeMode === "gif-maker"}
              accept={
                activeMode === "video-to-gif"
                  ? "video/*,.mp4,.webm,.mov,.avi,.mkv"
                  : activeMode === "webp-to-gif"
                    ? "image/webp,image/png,image/apng,image/avif,image/gif"
                    : "image/*,video/*,.gif,.webp,.png,.jpg,.jpeg,.mp4"
              }
              onChange={(e) => handleFilesSelected(e.target.files)}
              className="sr-only"
            />
            <div className="flex flex-col items-center text-center space-y-2">
              <div className="h-12 w-12 rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 flex items-center justify-center border border-red-200/70 dark:border-red-900/50">
                <Upload className="h-6 w-6" />
              </div>
              <div className="text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-100">
                {sourceFileName ? (
                  <span>
                    Selected: <span className="text-red-600 dark:text-red-400">{sourceFileName}</span>{" "}
                    ({formatBytes(sourceFileSize)})
                  </span>
                ) : (
                  <span>Click to Choose File or Drag &amp; Drop Here</span>
                )}
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {activeMode === "video-to-gif"
                  ? "Supports MP4, WebM, MOV, AVI, MKV • Unlimited file size in Local Processing mode"
                  : activeMode === "gif-maker"
                    ? "Select multiple JPG, PNG, WebP, or GIF frames at once"
                    : "Supports Animated GIF, WebP, APNG, PNG, JPG, and MP4"}
              </p>
            </div>
          </label>

          {/* Direct URL Input + Local Processing Toggle (Matches Ezgif Screenshot) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start pt-1">
            <div className="lg:col-span-7 space-y-1.5">
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Or enter direct video / image URL:
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Link2 className="h-4 w-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    value={sourceUrlInput}
                    onChange={(e) => setSourceUrlInput(e.target.value)}
                    placeholder="https://example.com/clip.mp4 or .gif"
                    className="w-full h-10 pl-9 pr-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-red-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleLoadFromUrl}
                  className="h-10 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-white text-xs font-bold cursor-pointer shrink-0"
                >
                  Fetch URL
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/60 p-3 flex items-start gap-3">
              <input
                id="local-processing-toggle"
                type="checkbox"
                checked={localProcessing}
                onChange={(e) => setLocalProcessing(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-zinc-300 text-red-600 focus:ring-red-500 cursor-pointer"
              />
              <label
                htmlFor="local-processing-toggle"
                className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed cursor-pointer"
              >
                <strong className="text-zinc-900 dark:text-zinc-100 block">
                  Local processing (100% In-Browser)
                </strong>
                When local processing is enabled, files are processed in your browser without uploading to a server. File size is unlimited. Uncheck to use server FFmpeg palette optimization.
              </label>
            </div>
          </div>
        </div>

        {/* Status / Error Banner */}
        {errorMessage && (
          <div className="rounded-xl border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-4 py-3 text-xs sm:text-sm font-semibold text-red-700 dark:text-red-300">
            {errorMessage}
          </div>
        )}
        {statusMessage && !errorMessage && (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 px-4 py-2.5 flex items-center justify-between text-xs sm:text-sm text-zinc-700 dark:text-zinc-300">
            <span>{statusMessage}</span>
            {isProcessing && (
              <span className="font-mono font-bold text-red-600 dark:text-red-400">
                {Math.round(progressRatio * 100)}%
              </span>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            MODE-SPECIFIC INTERACTIVE CONTROLS
            ═══════════════════════════════════════════════════════════════════ */}

        {/* 1. VIDEO TO GIF CONTROLS */}
        {activeMode === "video-to-gif" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            {/* Video Preview Player */}
            <div className="lg:col-span-6 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-zinc-700 dark:text-zinc-300">
                <span>Source Video Preview</span>
                <span className="font-mono text-red-600 dark:text-red-400">
                  Current Position: {currentVideoTime.toFixed(2)}s / {videoDuration.toFixed(2)}s
                </span>
              </div>
              <div className="rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-800 aspect-video flex items-center justify-center">
                {sourceVideoUrl ? (
                  <video
                    ref={videoRef}
                    src={sourceVideoUrl}
                    controls
                    crossOrigin="anonymous"
                    onLoadedMetadata={(e) => {
                      const dur = e.currentTarget.duration || 10;
                      setVideoDuration(dur);
                      setEndSec(Number(Math.min(dur, 5).toFixed(2)));
                    }}
                    onTimeUpdate={(e) => setCurrentVideoTime(e.currentTarget.currentTime)}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="text-center p-6 space-y-3">
                    <FileVideo className="h-10 w-10 text-zinc-600 mx-auto" />
                    <p className="text-xs text-zinc-400">
                      Upload an MP4/WebM video above or click{" "}
                      <button
                        type="button"
                        onClick={handleLoadSample}
                        className="text-red-400 underline font-bold cursor-pointer"
                      >
                        Load Sample Video
                      </button>{" "}
                      to test trimming &amp; conversion.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Trim, FPS & Dimension Settings (Matches Ezgif Controls) */}
            <div className="lg:col-span-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Start Time */}
                <div className="p-3.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/50 space-y-2">
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    Start time (seconds):
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      max={Math.max(0, endSec - 0.2)}
                      value={startSec}
                      onChange={(e) => setStartSec( Math.max(0, Number(e.target.value)) )}
                      className="w-24 h-9 px-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-mono font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => setStartSec(Number(currentVideoTime.toFixed(2)))}
                      className="flex-1 h-9 px-2.5 rounded-lg bg-zinc-200/80 hover:bg-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-[11px] font-bold text-zinc-800 dark:text-zinc-200 cursor-pointer"
                    >
                      Use current position
                    </button>
                  </div>
                </div>

                {/* End Time */}
                <div className="p-3.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/50 space-y-2">
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    End time (seconds):
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="0.1"
                      min={startSec + 0.2}
                      max={videoDuration || 120}
                      value={endSec}
                      onChange={(e) => setEndSec(Math.max(startSec + 0.2, Number(e.target.value)))}
                      className="w-24 h-9 px-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-mono font-bold"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEndSec(
                          Number(Math.max(startSec + 0.5, currentVideoTime).toFixed(2))
                        )
                      }
                      className="flex-1 h-9 px-2.5 rounded-lg bg-zinc-200/80 hover:bg-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-[11px] font-bold text-zinc-800 dark:text-zinc-200 cursor-pointer"
                    >
                      Use current position
                    </button>
                  </div>
                </div>
              </div>

              {/* Size & Frame Rate (FPS) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                    Size (Width):
                  </label>
                  <select
                    value={sizePreset}
                    onChange={(e) => setSizePreset(e.target.value)}
                    aria-label="Output GIF width preset"
                    className="w-full h-10 px-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs sm:text-sm font-semibold"
                  >
                    <option value="320">320px (Compact)</option>
                    <option value="480">480px (Standard Web)</option>
                    <option value="540">540px (Social Feed)</option>
                    <option value="600">600px (HD Wide)</option>
                    <option value="800">800px (Large HD)</option>
                    <option value="original">Original (up to 800px)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                    Frame rate (FPS):
                  </label>
                  <select
                    value={fps}
                    onChange={(e) => setFps(Number(e.target.value))}
                    aria-label="Frame rate FPS"
                    className="w-full h-10 px-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs sm:text-sm font-semibold"
                  >
                    <option value={5}>5 FPS (max 60s)</option>
                    <option value={10}>10 FPS (max 30s)</option>
                    <option value={12}>12 FPS (max 25s)</option>
                    <option value={15}>15 FPS (Smooth)</option>
                    <option value={20}>20 FPS (High Motion)</option>
                    <option value={25}>25 FPS (Cinema)</option>
                    <option value={30}>30 FPS (Ultra Smooth)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                    Loop count:
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={loopCount}
                    onChange={(e) => setLoopCount(Math.max(0, Number(e.target.value)))}
                    placeholder="0 = Infinite"
                    className="w-full h-10 px-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs sm:text-sm font-mono font-bold"
                  />
                </div>
              </div>

              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Selected clip duration:{" "}
                <strong className="text-zinc-800 dark:text-zinc-200">
                  {Math.max(0, endSec - startSec).toFixed(1)}s
                </strong>{" "}
                (~{Math.max(2, Math.round((endSec - startSec) * fps))} frames at {fps} FPS • Recommended max at {fps} FPS: {maxRecommendedSec}s).
              </p>

              <button
                type="button"
                disabled={isProcessing}
                onClick={handleConvertVideoToGif}
                className="w-full py-3.5 px-6 rounded-2xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-extrabold text-sm sm:text-base shadow-md hover:shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Sparkles className="h-5 w-5" />
                <span>
                  {isProcessing ? "Converting Video to Animated GIF..." : "Convert to GIF!"}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* 2. GIF MAKER CONTROLS (MULTI-FRAME TIMELINE + DELAY) */}
        {activeMode === "gif-maker" && (
          <div className="space-y-5 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <div className="flex flex-wrap items-center justify-between gap-4 bg-zinc-50 dark:bg-zinc-950/60 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800">
              <div className="flex flex-wrap items-center gap-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                    Global Frame Delay (ms):
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={20}
                      max={5000}
                      step={10}
                      value={globalDelayMs}
                      onChange={(e) => {
                        const val = Math.max(20, Number(e.target.value));
                        setGlobalDelayMs(val);
                        setFrames((prev) => prev.map((f) => ({ ...f, delayMs: val })));
                      }}
                      className="w-28 h-9 px-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-mono font-bold"
                    />
                    <span className="text-xs text-zinc-500">
                      ({Math.round(1000 / Math.max(20, globalDelayMs))} FPS)
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                    Loop Count (0 = Infinite):
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={loopCount}
                    onChange={(e) => setLoopCount(Math.max(0, Number(e.target.value)))}
                    className="w-24 h-9 px-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-mono font-bold"
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={isProcessing}
                onClick={handleRenderFromFrames}
                className="px-6 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-extrabold shadow-sm cursor-pointer inline-flex items-center gap-2"
              >
                <Sparkles className="h-4 w-4" />
                <span>Make a GIF! ({frames.length || 16} Frames)</span>
              </button>
            </div>

            {frames.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 max-h-80 overflow-y-auto p-1">
                {frames.map((frame, idx) => (
                  <div
                    key={frame.id}
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-2 space-y-2 shadow-2xs"
                  >
                    <div className="relative aspect-video rounded-lg overflow-hidden bg-zinc-950">
                      <img
                        src={frame.dataUrl}
                        alt={`Frame ${idx + 1}`}
                        className="w-full h-full object-contain"
                      />
                      <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/75 text-white font-mono text-[10px] font-bold">
                        #{idx + 1}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <input
                        type="number"
                        min={20}
                        max={5000}
                        step={10}
                        value={frame.delayMs}
                        onChange={(e) => {
                          const v = Math.max(20, Number(e.target.value));
                          setFrames((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, delayMs: v } : item))
                          );
                        }}
                        className="w-16 h-7 px-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-[11px] font-mono"
                        title="Frame delay in ms"
                      />
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            if (idx === 0) return;
                            setFrames((prev) => {
                              const copy = [...prev];
                              const temp = copy[idx - 1];
                              copy[idx - 1] = copy[idx];
                              copy[idx] = temp;
                              return copy;
                            });
                          }}
                          className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 cursor-pointer"
                          title="Move earlier"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFrames((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/40 text-red-500 cursor-pointer"
                          title="Remove frame"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 3. GIF TO MP4 CONTROLS */}
        {activeMode === "gif-to-mp4" && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <div className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
              Convert your animated GIF into an H.264 <code className="font-mono">.mp4</code> video with YUV420p chroma and fast-start web streaming headers.
            </div>
            <button
              type="button"
              disabled={isProcessing}
              onClick={handleConvertGifToMp4}
              className="px-6 py-3.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-sm font-extrabold shadow-md cursor-pointer inline-flex items-center gap-2 shrink-0"
            >
              <Film className="h-4 w-4" />
              <span>{isProcessing ? "Converting GIF to MP4..." : "Convert GIF to MP4!"}</span>
            </button>
          </div>
        )}

        {/* 4. GIF RESIZER CONTROLS */}
        {activeMode === "gif-resizer" && (
          <div className="space-y-4 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider mr-1">
                Quick Presets:
              </span>
              {[
                { label: "128×128 Discord/Slack Emoji", w: 128, h: 128 },
                { label: "256×256 Sticker", w: 256, h: 256 },
                { label: "320×240 Compact", w: 320, h: 240 },
                { label: "480×360 Standard", w: 480, h: 360 },
                { label: "640×360 Wide 16:9", w: 640, h: 360 },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setResizeWidth(p.w);
                    setResizeHeight(p.h);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 hover:border-red-400 text-xs font-bold text-zinc-800 dark:text-zinc-200 cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  New Width (px):
                </label>
                <input
                  type="number"
                  min={16}
                  max={1200}
                  value={resizeWidth}
                  onChange={(e) => {
                    const w = Math.max(16, Number(e.target.value));
                    setResizeWidth(w);
                    if (lockAspect && frames[0]) {
                      setResizeHeight(
                        Math.round((w * frames[0].height) / Math.max(1, frames[0].width))
                      );
                    }
                  }}
                  className="w-full h-10 px-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  New Height (px):
                </label>
                <input
                  type="number"
                  min={16}
                  max={1200}
                  value={resizeHeight}
                  onChange={(e) => setResizeHeight(Math.max(16, Number(e.target.value)))}
                  className="w-full h-10 px-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-mono font-bold"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-bold text-zinc-700 dark:text-zinc-300 h-10 cursor-pointer">
                <input
                  type="checkbox"
                  checked={lockAspect}
                  onChange={(e) => setLockAspect(e.target.checked)}
                  className="h-4 w-4 rounded text-red-600"
                />
                <span>Lock Aspect Ratio</span>
              </label>
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleRenderFromFrames}
                className="h-10 px-6 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-extrabold cursor-pointer"
              >
                Resize GIF!
              </button>
            </div>
          </div>
        )}

        {/* 5. CROP GIF CONTROLS */}
        {activeMode === "crop-gif" && (
          <div className="space-y-4 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider mr-1">
                Aspect Ratio Presets:
              </span>
              {[
                {
                  label: "1:1 Square",
                  apply: (w: number, h: number) => {
                    const s = Math.min(w, h);
                    setCropX(Math.round((w - s) / 2));
                    setCropY(Math.round((h - s) / 2));
                    setCropW(s);
                    setCropH(s);
                  },
                },
                {
                  label: "16:9 Widescreen",
                  apply: (w: number, h: number) => {
                    const ch = Math.min(h, Math.round((w * 9) / 16));
                    setCropX(0);
                    setCropY(Math.round((h - ch) / 2));
                    setCropW(w);
                    setCropH(ch);
                  },
                },
                {
                  label: "4:3 Classic",
                  apply: (w: number, h: number) => {
                    const cw = Math.min(w, Math.round((h * 4) / 3));
                    setCropX(Math.round((w - cw) / 2));
                    setCropY(0);
                    setCropW(cw);
                    setCropH(h);
                  },
                },
                {
                  label: "Remove 10% Borders",
                  apply: (w: number, h: number) => {
                    setCropX(Math.round(w * 0.05));
                    setCropY(Math.round(h * 0.05));
                    setCropW(Math.round(w * 0.9));
                    setCropH(Math.round(h * 0.9));
                  },
                },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    preset.apply(frames[0]?.width || 480, frames[0]?.height || 300)
                  }
                  className="px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 hover:border-red-400 text-xs font-bold text-zinc-800 dark:text-zinc-200 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 items-end">
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  Left (X):
                </label>
                <input
                  type="number"
                  min={0}
                  value={cropX}
                  onChange={(e) => setCropX(Math.max(0, Number(e.target.value)))}
                  className="w-full h-10 px-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  Top (Y):
                </label>
                <input
                  type="number"
                  min={0}
                  value={cropY}
                  onChange={(e) => setCropY(Math.max(0, Number(e.target.value)))}
                  className="w-full h-10 px-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  Width (px):
                </label>
                <input
                  type="number"
                  min={32}
                  value={cropW}
                  onChange={(e) => setCropW(Math.max(32, Number(e.target.value)))}
                  className="w-full h-10 px-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  Height (px):
                </label>
                <input
                  type="number"
                  min={32}
                  value={cropH}
                  onChange={(e) => setCropH(Math.max(32, Number(e.target.value)))}
                  className="w-full h-10 px-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-mono font-bold"
                />
              </div>
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleRenderFromFrames}
                className="col-span-2 sm:col-span-1 h-10 px-5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-extrabold cursor-pointer"
              >
                Crop GIF!
              </button>
            </div>
          </div>
        )}

        {/* 6. OPTIMIZE / COMPRESS GIF CONTROLS */}
        {activeMode === "compress-gif" && (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                Color Palette Size:
              </label>
              <select
                value={maxColors}
                onChange={(e) => setMaxColors(Number(e.target.value))}
                aria-label="Color palette size"
                className="w-full h-10 px-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs sm:text-sm font-semibold"
              >
                <option value={256}>256 Colors (Max Quality)</option>
                <option value={128}>128 Colors (~25% Smaller)</option>
                <option value={64}>64 Colors (~45% Smaller)</option>
                <option value={32}>32 Colors (~60% Smaller)</option>
                <option value={16}>16 Colors (Ultra Compact)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                Lossy Fuzz Compression ({fuzzLevel}):
              </label>
              <input
                type="range"
                min={0}
                max={35}
                value={fuzzLevel}
                onChange={(e) => setFuzzLevel(Number(e.target.value))}
                className="w-full accent-red-600 cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                Frame Decimation:
              </label>
              <select
                value={frameDropMode}
                onChange={(e) => setFrameDropMode(e.target.value as any)}
                aria-label="Frame decimation mode"
                className="w-full h-10 px-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs sm:text-sm font-semibold"
              >
                <option value="none">Keep all frames</option>
                <option value="every2">Drop every 2nd frame (-50% size)</option>
                <option value="every3">Drop every 3rd frame (-33% size)</option>
              </select>
            </div>

            <button
              type="button"
              disabled={isProcessing}
              onClick={handleRenderFromFrames}
              className="h-10 px-6 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-extrabold cursor-pointer"
            >
              Optimize GIF!
            </button>
          </div>
        )}

        {/* 7. GIF SPLITTER (EXTRACT FRAMES GALLERY + ZIP DOWNLOAD) */}
        {activeMode === "gif-splitter" && (
          <div className="space-y-4 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs sm:text-sm font-bold text-zinc-800 dark:text-zinc-200">
                {frames.length > 0
                  ? `Extracted ${frames.length} Individual Frames (${frames[0].width}×${frames[0].height}px)`
                  : "Upload a GIF above or click Load Sample GIF to extract all frames"}
              </div>
              {frames.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadFramesZip}
                    className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer shadow-xs"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download All {frames.length} Frames (.ZIP)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveMode("gif-maker")}
                    className="px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    Edit in GIF Maker
                  </button>
                </div>
              )}
            </div>

            {frames.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 max-h-96 overflow-y-auto p-1">
                {frames.map((frame, i) => (
                  <div
                    key={frame.id}
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-2 space-y-2"
                  >
                    <div className="aspect-video rounded-lg overflow-hidden bg-black">
                      <img
                        src={frame.dataUrl}
                        alt={`Extracted frame ${i + 1}`}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-zinc-600 dark:text-zinc-400">
                      <span>
                        #{i + 1} ({frame.delayMs}ms)
                      </span>
                      <a
                        href={frame.dataUrl}
                        download={`frame_${String(i + 1).padStart(3, "0")}.png`}
                        className="font-bold text-red-600 dark:text-red-400 hover:underline"
                      >
                        PNG
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 8. ADD TEXT / CAPTIONS TO GIF CONTROLS */}
        {activeMode === "add-text-to-gif" && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                Top Caption Text:
              </label>
              <input
                type="text"
                value={topText}
                onChange={(e) => setTopText(e.target.value)}
                placeholder="WHEN THE CODE COMPILES..."
                className="w-full h-10 px-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs sm:text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                Center Text (Optional):
              </label>
              <input
                type="text"
                value={centerText}
                onChange={(e) => setCenterText(e.target.value)}
                placeholder="Center watermark or label"
                className="w-full h-10 px-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs sm:text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                Bottom Caption Text:
              </label>
              <input
                type="text"
                value={bottomText}
                onChange={(e) => setBottomText(e.target.value)}
                placeholder="...ON THE FIRST TRY!"
                className="w-full h-10 px-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs sm:text-sm font-bold"
              />
            </div>

            <div className="flex items-center gap-3">
              <div className="flex-1">
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  Font Size ({fontSize}px):
                </label>
                <input
                  type="range"
                  min={14}
                  max={64}
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
                  className="w-full accent-red-600"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  Text:
                </label>
                <input
                  type="color"
                  value={textColor}
                  onChange={(e) => setTextColor(e.target.value)}
                  className="h-9 w-12 rounded cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  Outline:
                </label>
                <input
                  type="color"
                  value={strokeColor}
                  onChange={(e) => setStrokeColor(e.target.value)}
                  className="h-9 w-12 rounded cursor-pointer"
                />
              </div>
            </div>

            <div className="sm:col-span-2 flex items-end justify-end">
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleRenderFromFrames}
                className="h-10 px-6 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-extrabold cursor-pointer"
              >
                Add Text &amp; Render GIF!
              </button>
            </div>
          </div>
        )}

        {/* 9. REVERSE, BOOMERANG, SPEED & EFFECTS CONTROLS */}
        {activeMode === "reverse-gif" && (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                Loop Direction:
              </label>
              <select
                value={directionMode}
                onChange={(e) => setDirectionMode(e.target.value as any)}
                aria-label="Loop direction mode"
                className="w-full h-10 px-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs sm:text-sm font-semibold"
              >
                <option value="reverse">Reverse (Play Backwards)</option>
                <option value="boomerang">Boomerang (Forward + Reverse)</option>
                <option value="normal">Normal (Forward)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                Speed Multiplier ({speedMultiplier}x):
              </label>
              <select
                value={speedMultiplier}
                onChange={(e) => setSpeedMultiplier(Number(e.target.value))}
                aria-label="GIF playback speed multiplier"
                className="w-full h-10 px-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs sm:text-sm font-semibold"
              >
                <option value={0.25}>0.25x (Quarter Speed)</option>
                <option value={0.5}>0.5x (Half Speed Slow-Mo)</option>
                <option value={0.75}>0.75x (Slightly Slower)</option>
                <option value={1}>1.0x (Original Speed)</option>
                <option value={1.5}>1.5x (Fast)</option>
                <option value={2}>2.0x (Double Speed)</option>
                <option value={3}>3.0x (Triple Speed)</option>
                <option value={4}>4.0x (Hyper Speed)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                Color Filter &amp; Orientation:
              </label>
              <div className="flex items-center gap-1.5">
                <select
                  value={colorFilter}
                  onChange={(e) => setColorFilter(e.target.value as any)}
                  aria-label="Visual color filter"
                  className="flex-1 h-10 px-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold"
                >
                  <option value="none">No Filter</option>
                  <option value="grayscale">Grayscale B&amp;W</option>
                  <option value="sepia">Vintage Sepia</option>
                  <option value="high-contrast">Vivid Contrast</option>
                  <option value="invert">Invert Colors</option>
                </select>
                <button
                  type="button"
                  onClick={() => setFlipH((v) => !v)}
                  className={`h-10 px-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                    flipH
                      ? "border-red-500 bg-red-50 text-red-600 dark:bg-red-950/40"
                      : "border-zinc-300 dark:border-zinc-700"
                  }`}
                  title="Flip Horizontally"
                >
                  <FlipHorizontal className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setRotateDeg((d) => (((d + 90) % 360) as 0 | 90 | 180 | 270))
                  }
                  className="h-10 px-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-bold cursor-pointer"
                  title="Rotate 90°"
                >
                  <RotateCw className="h-4 w-4" />
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={isProcessing}
              onClick={handleRenderFromFrames}
              className="h-10 px-6 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-extrabold cursor-pointer"
            >
              Apply Effects &amp; Render!
            </button>
          </div>
        )}

        {/* 10. WEBP / APNG TO GIF CONTROLS */}
        {activeMode === "webp-to-gif" && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <div className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
              Decode animated or static <code className="font-mono">.webp</code>,{" "}
              <code className="font-mono">.apng</code>, or <code className="font-mono">.avif</code>{" "}
              files and re-encode into a standard looping <code className="font-mono">.gif</code>.
            </div>
            <button
              type="button"
              disabled={isProcessing}
              onClick={handleRenderFromFrames}
              className="px-6 py-3.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-sm font-extrabold shadow-md cursor-pointer inline-flex items-center gap-2 shrink-0"
            >
              <RefreshCw className="h-4 w-4" />
              <span>{isProcessing ? "Converting to GIF..." : "Convert WebP to GIF!"}</span>
            </button>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            OUTPUT PREVIEW + EZGIF-STYLE POST-CONVERSION ACTION TOOLBAR
            ═══════════════════════════════════════════════════════════════════ */}
        {(outputGifUrl || outputMp4Url) && (
          <div className="mt-6 pt-6 border-t-2 border-zinc-200 dark:border-zinc-800 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h2 className="text-lg sm:text-xl font-extrabold text-zinc-950 dark:text-zinc-50">
                  Output {outputMp4Url && activeMode === "gif-to-mp4" ? "MP4 Video" : "Animated GIF"}
                </h2>
                <p className="text-xs font-mono text-zinc-600 dark:text-zinc-400">
                  {outputMp4Url && activeMode === "gif-to-mp4" ? (
                    <>
                      File Size: <strong>{formatBytes(outputMp4Size)}</strong> • Container: H.264 MP4 (faststart)
                    </>
                  ) : (
                    <>
                      File Size:{" "}
                      <strong className="text-emerald-600 dark:text-emerald-400">
                        {formatBytes(outputGifBlob?.size || 0)}
                      </strong>{" "}
                      {sourceFileSize > 0 &&
                        outputGifBlob &&
                        outputGifBlob.size < sourceFileSize && (
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                            (-
                            {Math.round(
                              ((sourceFileSize - outputGifBlob.size) / sourceFileSize) * 100
                            )}
                            % smaller)
                          </span>
                        )}{" "}
                      • Dimensions: <strong>{outputGifWidth}×{outputGifHeight}px</strong> • Frames:{" "}
                      <strong>{outputFrameCount}</strong>
                    </>
                  )}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {outputGifUrl && (
                  <a
                    href={outputGifUrl}
                    download={`${(sourceFileName || "animation").replace(/\.[^.]+$/, "")}.gif`}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-sm"
                  >
                    <Download className="h-4 w-4" />
                    <span>Save GIF ({formatBytes(outputGifBlob?.size || 0)})</span>
                  </a>
                )}
                {outputMp4Url && (
                  <a
                    href={outputMp4Url}
                    download={`${(sourceFileName || "animation").replace(/\.[^.]+$/, "")}.mp4`}
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-sm"
                  >
                    <Download className="h-4 w-4" />
                    <span>Save MP4 ({formatBytes(outputMp4Size)})</span>
                  </a>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-zinc-950 border border-zinc-800 p-4 flex items-center justify-center min-h-[240px]">
              {outputMp4Url && activeMode === "gif-to-mp4" ? (
                <video
                  src={outputMp4Url}
                  controls
                  loop
                  autoPlay
                  muted
                  playsInline
                  className="max-h-[420px] rounded-lg object-contain"
                />
              ) : (
                outputGifUrl && (
                  <img
                    src={outputGifUrl}
                    alt="Generated Animated GIF Output"
                    className="max-h-[420px] rounded-lg object-contain"
                  />
                )
              )}
            </div>

            {/* Ezgif-style Post-Conversion Chaining Action Toolbar */}
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 p-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2 px-1">
                Continue editing this output GIF with 1 click:
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { mode: "crop-gif" as GifToolMode, label: "Crop", icon: Crop },
                  { mode: "gif-resizer" as GifToolMode, label: "Resize", icon: Expand },
                  { mode: "compress-gif" as GifToolMode, label: "Optimize", icon: Minimize2 },
                  { mode: "reverse-gif" as GifToolMode, label: "Reverse / Speed", icon: RotateCw },
                  { mode: "add-text-to-gif" as GifToolMode, label: "Add Text", icon: Type },
                  { mode: "gif-splitter" as GifToolMode, label: "Split to Frames", icon: Scissors },
                  { mode: "gif-to-mp4" as GifToolMode, label: "Convert to MP4", icon: Film },
                ].map((act) => {
                  const Icon = act.icon;
                  return (
                    <button
                      key={act.mode}
                      type="button"
                      onClick={() => handleChainAction(act.mode)}
                      className="px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200/90 dark:border-zinc-800 hover:border-red-500 text-xs font-bold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Icon className="h-3.5 w-3.5 text-red-600 dark:text-red-400" />
                      <span>{act.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ─── EZGIF-STYLE SEO GUIDE, TIPS & CROSS-LINKS SECTION ───────────── */}
      <section className="rounded-3xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-6 sm:p-8 space-y-6 shadow-md">
        <div className="space-y-3">
          <h2 className="text-xl sm:text-2xl font-extrabold text-zinc-950 dark:text-zinc-50">
            {config.guideHeading}
          </h2>
          {config.guideParagraphs.map((p, idx) => (
            <p
              key={idx}
              className="text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed"
            >
              {p}
            </p>
          ))}
        </div>

        <div className="space-y-3 pt-2">
          <h3 className="text-lg font-extrabold text-zinc-950 dark:text-zinc-50">Tips</h3>
          <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-zinc-600 dark:text-zinc-300">
            {config.tips.map((tip, idx) => (
              <li key={idx} className="leading-relaxed">
                {tip}
              </li>
            ))}
          </ul>
        </div>

        <div className="pt-2 text-sm text-zinc-600 dark:text-zinc-400 border-t border-zinc-100 dark:border-zinc-800">
          Looking to convert the other way around (GIF to Video)? Give our{" "}
          <Link
            href="/tools/gif-to-mp4"
            className="font-bold text-red-600 dark:text-red-400 hover:underline"
          >
            GIF to MP4 Converter
          </Link>{" "}
          a try. Or if you want to build an animation from multiple still images, use our{" "}
          <Link
            href="/tools/gif-maker"
            className="font-bold text-red-600 dark:text-red-400 hover:underline"
          >
            Animated GIF Maker
          </Link>{" "}
          or{" "}
          <Link
            href="/tools/compress-gif"
            className="font-bold text-red-600 dark:text-red-400 hover:underline"
          >
            GIF Optimizer
          </Link>
          .
        </div>
      </section>

      {/* ─── STRUCTURED FAQ SECTION ──────────────────────────────────────── */}
      <section className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-6 sm:p-8 space-y-6">
        <h2 className="text-xl sm:text-2xl font-extrabold text-zinc-950 dark:text-zinc-50">
          Frequently Asked Questions — {config.h1}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {config.faqs.map((faq) => (
            <div
              key={faq.question}
              className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-2"
            >
              <h3 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-100">
                {faq.question}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
