"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  FileText,
  Music,
  Image as ImageIcon,
  Scissors,
  Zap,
  Search,
  Palette,
  ArrowLeftRight,
  Layers,
  SunMedium,
  Eye,
  Pipette,
  EyeOff,
  Minimize2,
  Expand,
  Smartphone,
  Crop,
  FolderInput,
  RotateCw,
  CalendarDays,
  Banknote,
  Receipt,
  Percent,
  GraduationCap,
  CalendarRange,
  Type,
  ListFilter,
  Braces,
  Binary,
  Link as LinkIcon,
  Fingerprint,
  KeyRound,
  QrCode,
  Hash,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Check,
  ShieldCheck,
  Cpu,
  Infinity as InfinityIcon,
  ArrowUpRight,
  Star,
  Clock,
  X,
} from "lucide-react";
import { CATEGORIES, TOOLS, ToolItem } from "@/config/tools";
import { CustomSelect } from "@/components/ui/custom-select";
import { ToolIcon } from "@/components/ui/tool-icon";
import { WalkthroughVideoPlayer } from "@/components/ui/walkthrough-video-player";

const ICON_MAP: Record<string, React.ElementType> = {
  FileText,
  Music,
  ImageIcon,
  Scissors,
  Zap,
  Palette,
  ArrowLeftRight,
  Layers,
  Swatch: Palette,
  SunMedium,
  Eye,
  Pipette,
  EyeOff,
  Minimize2,
  UserSquare: ImageIcon,
  Expand,
  Smartphone,
  FileImage: ImageIcon,
  Crop,
  FolderInput,
  RotateCw,
  CalendarDays,
  Banknote,
  Receipt,
  Percent,
  GraduationCap,
  CalendarRange,
  Type,
  ListFilter,
  Braces,
  Binary,
  Link: LinkIcon,
  Fingerprint,
  KeyRound,
  QrCode,
  Hash,
};

// Category Color Branding Inspired by iLovePDF visual identity
const CATEGORY_COLOR_STYLES: Record<
  string,
  {
    iconBg: string;
    iconColor: string;
    badgeBg: string;
    badgeText: string;
    accentHover: string;
  }
> = {
  pdf: {
    iconBg: "bg-red-50 dark:bg-red-950/50 border-red-200/80 dark:border-red-900/60",
    iconColor: "text-red-600 dark:text-red-400",
    badgeBg: "bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-800",
    badgeText: "text-red-700 dark:text-red-300",
    accentHover: "group-hover:text-red-600 dark:group-hover:text-red-400",
  },
  documents: {
    iconBg: "bg-red-50 dark:bg-red-950/50 border-red-200/80 dark:border-red-900/60",
    iconColor: "text-red-600 dark:text-red-400",
    badgeBg: "bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-800",
    badgeText: "text-red-700 dark:text-red-300",
    accentHover: "group-hover:text-red-600 dark:group-hover:text-red-400",
  },
  images: {
    iconBg: "bg-blue-50 dark:bg-blue-950/50 border-blue-200/80 dark:border-blue-900/60",
    iconColor: "text-blue-600 dark:text-blue-400",
    badgeBg: "bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800",
    badgeText: "text-blue-700 dark:text-blue-300",
    accentHover: "group-hover:text-blue-600 dark:group-hover:text-blue-400",
  },
  calculators: {
    iconBg: "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200/80 dark:border-emerald-900/60",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    badgeBg: "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800",
    badgeText: "text-emerald-700 dark:text-emerald-300",
    accentHover: "group-hover:text-emerald-600 dark:group-hover:text-emerald-400",
  },
  text: {
    iconBg: "bg-purple-50 dark:bg-purple-950/50 border-purple-200/80 dark:border-purple-900/60",
    iconColor: "text-purple-600 dark:text-purple-400",
    badgeBg: "bg-purple-50 dark:bg-purple-950/60 border-purple-200 dark:border-purple-800",
    badgeText: "text-purple-700 dark:text-purple-300",
    accentHover: "group-hover:text-purple-600 dark:group-hover:text-purple-400",
  },
  color: {
    iconBg: "bg-rose-50 dark:bg-rose-950/50 border-rose-200/80 dark:border-rose-900/60",
    iconColor: "text-rose-600 dark:text-rose-400",
    badgeBg: "bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800",
    badgeText: "text-rose-700 dark:text-rose-300",
    accentHover: "group-hover:text-rose-600 dark:group-hover:text-rose-400",
  },
  audio: {
    iconBg: "bg-red-50 dark:bg-red-950/50 border-red-200/80 dark:border-red-900/60",
    iconColor: "text-red-600 dark:text-red-400",
    badgeBg: "bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-800",
    badgeText: "text-red-700 dark:text-red-300",
    accentHover: "group-hover:text-red-600 dark:group-hover:text-red-400",
  },
  gif: {
    iconBg: "bg-amber-50 dark:bg-amber-950/50 border-amber-200/80 dark:border-amber-900/60",
    iconColor: "text-amber-600 dark:text-amber-400",
    badgeBg: "bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800",
    badgeText: "text-amber-700 dark:text-amber-300",
    accentHover: "group-hover:text-red-600 dark:group-hover:text-red-400",
  },
  video: {
    iconBg: "bg-indigo-50 dark:bg-indigo-950/50 border-indigo-200/80 dark:border-indigo-900/60",
    iconColor: "text-indigo-600 dark:text-indigo-400",
    badgeBg: "bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800",
    badgeText: "text-indigo-700 dark:text-indigo-300",
    accentHover: "group-hover:text-red-600 dark:group-hover:text-red-400",
  },
};

const SEO_HUB_SECTIONS = [
  {
    index: "01",
    id: "seo-voice-tools",
    categoryKey: "audio",
    kicker: "Flagship AI Audio & Speech Suite · 24kHz Studio Engine",
    title: "AI Voice Cloning, Babar Azam Voice Generator & Video Dubbing Tools",
    lead:
      "Built for creators, podcasters, educators, and cricket fans searching for realistic neural speech synthesis, instant voice cloning from mobile recordings, and multi-language video translation.",
    seoBody:
      "Our AI Voice & Audio Studio combines instant 24kHz neural voice generation with practical audio engineering utilities. Generate commentary with the Babar Azam AI Voice Generator in Urdu, Hindi, or English, clone a custom voice from an iPhone Voice Memo (.m4a), transcribe interviews to clean text, or dub an MP4 video into 7+ languages with synchronized SRT subtitles.",
    featuredTools: [
      {
        name: "Babar Azam AI Voice Generator",
        href: "/tools/babar-azam-voice-generator",
        meta: "24kHz Reference · Urdu, English & Hindi · MP3/WAV",
        desc: "Generate realistic Babar Azam speech and cricket commentary in ~2.5 seconds using pre-calibrated 24kHz reference audio.",
      },
      {
        name: "Custom AI Voice Cloning (Copy Voice)",
        href: "/tools/voice-cloning",
        meta: "646 Languages · Upload or Record · Cloud Saved",
        desc: "Clone any voice from a 10–30 second audio sample or voice memo and synthesize custom scripts with adjustable stability.",
      },
      {
        name: "AI Video Dubbing & Translator Studio",
        href: "/tools/video-dubbing",
        meta: "MP4 Dubbing · Smart-Fit Lip Timing · SRT Export",
        desc: "Translate and dub videos into Urdu, Hindi, Arabic, Spanish, French, Chinese, and Japanese using cloned or studio voices.",
      },
      {
        name: "Audio to Text & Voice Memo Transcriber",
        href: "/tools/speech-to-text",
        meta: "M4A / MP3 / WAV · Filler Cleanup · Copy Transcript",
        desc: "Convert voice memos, lectures, and interviews into clean, punctuated transcripts with 1-click copy and voice clone handoff.",
      },
      {
        name: "WAV to MP3 & iPhone Voice Memo Studio",
        href: "/tools/wav-to-mp3",
        meta: "M4A to MP3 · -16 LUFS Normalize · Trim Silence",
        desc: "Convert Apple iPhone Voice Memos (.m4a) and uncompressed WAV files into 320kbps MP3s or 24kHz voice cloning clips.",
      },
      {
        name: "Multi-Voice Audiobook & AI Voice Designer",
        href: "/tools/audiobook-studio",
        meta: "Multi-Character Scripts · Custom Timbre & Pitch",
        desc: "Assign distinct synthetic or cloned voices to dialogue lines and export full narrated audiobook chapters.",
      },
    ],
  },
  {
    index: "02",
    id: "seo-video-tools",
    categoryKey: "video",
    kicker: "Browser & FFmpeg Studio · Zero Watermarks",
    title: "Online Video Editor Tools: Trim Video, Extract Voice, Add Audio & Filters",
    lead:
      "Fast, watermark-free video utilities for YouTubers, TikTok/Reels editors, educators, and social media managers who need precision cuts, audio mixing, and aspect-ratio formatting.",
    seoBody:
      "Skip heavy desktop timelines for everyday video tasks. Cut MP4, MOV, and WebM clips with lossless stream-copy speed, rip clean vocal tracks to 320kbps MP3 or 24kHz WAV, mix background music or AI voiceovers onto video with independent volume sliders, grade footage with 8 cinema LUT presets, and compress large recordings for WhatsApp or Discord.",
    featuredTools: [
      {
        name: "Trim Video & Lossless Video Cutter",
        href: "/tools/trim-video",
        meta: "MP4 / WebM / MOV · Exact Timestamps · Loop Preview",
        desc: "Cut unwanted intros, outros, or dead air from any video file with millisecond start/end controls and instant download.",
      },
      {
        name: "Extract Voice & Audio from Video",
        href: "/tools/extract-audio-from-video",
        meta: "MP4 to MP3/WAV · Vocal Clarity · Clone Handoff",
        desc: "Rip speech, podcasts, or songs from video into 320kbps MP3 or 24kHz WAV and send extracted vocals straight to Voice Cloning.",
      },
      {
        name: "Add Voice or Audio to Video",
        href: "/tools/add-audio-to-video",
        meta: "Mix or Replace · Mic Recording · Volume Balance",
        desc: "Overlay a voiceover, music track, or AI voice clip onto any video with custom start offset and original-audio ducking.",
      },
      {
        name: "Video Filters & Cinema Color Grading",
        href: "/tools/video-filters",
        meta: "8 Cinema Presets · Brightness / Contrast / Saturation",
        desc: "Transform flat video clips with Teal & Orange, Warm Vintage, B&W Noir, and custom exposure, hue, and sharpness sliders.",
      },
      {
        name: "Compress Video & 9:16 Vertical Crop",
        href: "/tools/compress-video",
        meta: "Save up to 80% · WhatsApp / Discord · TikTok 9:16",
        desc: "Shrink oversized MP4 videos for email and messaging apps or reframe widescreen clips to 9:16, 1:1, and 4:5.",
      },
      {
        name: "Screen Recorder, Speed, Mute & Reverse",
        href: "/tools/screen-recorder",
        meta: "1080p60 Screen Capture · 0.25x–4x Speed · Boomerang",
        desc: "Record your screen or tab with mic audio, create slow-motion or timelapse clips, mute noisy audio, or play video in reverse.",
      },
    ],
  },
  {
    index: "03",
    id: "seo-gif-tools",
    categoryKey: "gif",
    kicker: "Frame-Accurate Animation Engine · Discord & Web Ready",
    title: "Animated GIF Studio: Video to GIF, GIF Compressor, Splitter & Meme Maker",
    diagramUrl: "/assets/seo/gif-studio-comparison.svg",
    diagramAlt: "Before and after comparison showing a 14.8 MB raw animation compressed to a 2.1 MB adaptive LZW looping GIF (85% smaller) alongside MP4 to GIF and PNG frame splitter tools",
    lead:
      "Create, optimize, resize, crop, caption, and convert animated GIFs for Discord emotes, GitHub documentation, Slack reactions, and high-converting social posts.",
    seoBody:
      "Every tool in our Animated GIF Studio gives you frame-level control without watermarks. Convert MP4, WebM, or MOV video segments into smooth 5–30 FPS looping GIFs, shrink file sizes by up to 75% using adaptive LZW palette quantization, convert heavy GIFs into lightweight H.264 MP4 loops, or unpack every frame of an animation into a single ZIP file.",
    featuredTools: [
      {
        name: "Video to GIF Converter (MP4 to GIF)",
        href: "/tools/video-to-gif",
        meta: "MP4 / WebM / MOV · 5–30 FPS · Screen to GIF",
        desc: "Turn video highlights or live screen recordings into smooth looping GIFs with custom frame rates and dimensions.",
      },
      {
        name: "GIF Optimizer & File Size Compressor",
        href: "/tools/compress-gif",
        meta: "Up to 75% Smaller · Color Reduction · Frame Drop",
        desc: "Compress animated GIFs by tuning color palettes (32–256 colors) and LZW compression while keeping motion crisp.",
      },
      {
        name: "Animated GIF Maker from Images",
        href: "/tools/gif-maker",
        meta: "JPG / PNG / WebP · Per-Frame Delay · Reorder",
        desc: "Combine multiple still photos or illustrations into a looping animated GIF with custom millisecond timing.",
      },
      {
        name: "Split GIF to Individual PNG Frames",
        href: "/tools/gif-splitter",
        meta: "Frame Inspector · Individual PNGs · 1-Click ZIP",
        desc: "Deconstruct any animated GIF into numbered high-resolution PNG frames and download single frames or a full ZIP.",
      },
      {
        name: "Add Text to GIF, Crop & Resize GIF",
        href: "/tools/add-text-to-gif",
        meta: "Meme Captions · 1:1 / 16:9 Crop · Discord 128×128",
        desc: "Overlay stroked captions on GIFs, crop out black bars across all frames, or resize to exact pixel presets.",
      },
      {
        name: "Reverse GIF, Boomerang & GIF to MP4",
        href: "/tools/reverse-gif",
        meta: "Ping-Pong Loop · H.264 MP4 · WebP/APNG to GIF",
        desc: "Play GIFs backwards, generate seamless forward-and-reverse Boomerangs, or convert GIFs to 85% smaller MP4 videos.",
      },
    ],
  },
];

const EXACT_KB_LINKS = [
  { label: "Compress Image to 20KB", href: "/compress-image-to-20kb", note: "Signatures & Exam Portals" },
  { label: "Compress Image to 50KB", href: "/compress-image-to-50kb", note: "Passport & Job Forms" },
  { label: "Compress Image to 100KB", href: "/compress-image-to-100kb", note: "Visa & University Uploads" },
  { label: "Compress Image to 200KB", href: "/compress-image-to-200kb", note: "Government & KYC Portals" },
  { label: "Compress Image to 500KB", href: "/compress-image-to-500kb", note: "Web & Blog Graphics" },
  { label: "Compress Image to 1MB", href: "/compress-image-to-1mb", note: "High-Res Email Attachments" },
];

const FAQS = [
  {
    q: "How does TheSwiftTools process files without uploading them to a server?",
    a: "Core document, image, calculator, and developer transformations use WebAssembly (WASM), HTML5 Canvas, and local JavaScript running directly inside your browser. Your files load into local RAM and are never permanently stored in cloud buckets.",
  },
  {
    q: "What makes the AI Voice Cloning and Babar Azam Voice Generator tools unique?",
    a: "Our AI Voice & Audio Studio features a pre-calibrated 24kHz Babar Azam voice model supporting English, Urdu, and Hindi in ~2.5 seconds, alongside custom AI Voice Cloning from any WAV, MP3, or iPhone Voice Memo (.m4a), AI Video Dubbing with SRT subtitles, and Speech-to-Text transcription.",
  },
  {
    q: "Can I trim videos, extract voice from video, and add audio without watermarks?",
    a: "Yes. Every tool in our Video Studio and GIF Studio—including Trim Video, Extract Voice/Audio to MP3 or 24kHz WAV, Add Audio to Video, Cinema Video Filters, Screen Recorder, and Video to GIF—exports clean files with zero watermarks or sign-up gates.",
  },
  {
    q: "How do I compress an image to an exact size like 20KB, 50KB, or 100KB in WebP or JPG?",
    a: "Open the Compress Image tool (or pick a dedicated preset like Compress Image to 50KB), choose Original, WebP, JPEG, or PNG output, and use the interactive Before/After Split Comparison Slider to verify visual sharpness before downloading.",
  },
  {
    q: "Is the Salary Tax Calculator updated for current Pakistan FBR tax slabs?",
    a: "Yes. It implements the official Pakistan Federal Board of Revenue progressive tax slabs for the 2024–2025 and 2025–2026 fiscal years, including monthly and annual breakdowns for salaried individuals.",
  },
  {
    q: "Are there any file count limits, daily credits, or registration paywalls?",
    a: "No artificial limits exist. You can compress images, merge PDFs, edit videos, convert GIFs, and run calculations as many times as you need without creating an account.",
  },
];

export default function HomePage() {
  return (
    <React.Suspense fallback={null}>
      <HomeContent />
    </React.Suspense>
  );
}

function HomeContent() {
  const searchParams = useSearchParams();
  const catParam = searchParams.get("cat") || null;

  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState<string | null>(catParam);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(24);
  const [openFaq, setOpenFaq] = React.useState<number>(0);
  const [recentHrefs, setRecentHrefs] = React.useState<string[]>([]);
  const [pinnedHrefs, setPinnedHrefs] = React.useState<string[]>([]);

  const searchInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const loadStoredTools = () => {
      try {
        const r = window.localStorage.getItem("tst_recent_tools");
        if (r) setRecentHrefs(JSON.parse(r));
        const p = window.localStorage.getItem("tst_pinned_tools");
        if (p) setPinnedHrefs(JSON.parse(p));
      } catch {}
    };
    loadStoredTools();
    window.addEventListener("tst-recent-tools-updated", loadStoredTools);
    window.addEventListener("tst-recent-updated", loadStoredTools);
    return () => {
      window.removeEventListener("tst-recent-tools-updated", loadStoredTools);
      window.removeEventListener("tst-recent-updated", loadStoredTools);
    };
  }, []);

  const togglePinTool = React.useCallback((e: React.MouseEvent, href: string) => {
    e.preventDefault();
    e.stopPropagation();
    let updatedList: string[] = [];
    setPinnedHrefs((prev) => {
      updatedList = prev.includes(href)
        ? prev.filter((h) => h !== href)
        : [href, ...prev].slice(0, 8);
      return updatedList;
    });
    queueMicrotask(() => {
      try {
        window.localStorage.setItem("tst_pinned_tools", JSON.stringify(updatedList));
        window.dispatchEvent(new Event("tst-recent-updated"));
      } catch {}
    });
  }, []);

  const clearRecentTools = React.useCallback(() => {
    setRecentHrefs([]);
    queueMicrotask(() => {
      try {
        window.localStorage.removeItem("tst_recent_tools");
        window.dispatchEvent(new Event("tst-recent-updated"));
      } catch {}
    });
  }, []);

  const pinnedToolObjects = React.useMemo(
    () => pinnedHrefs.map((h) => TOOLS.find((t) => t.href === h)).filter(Boolean) as ToolItem[],
    [pinnedHrefs]
  );

  const recentToolObjects = React.useMemo(
    () =>
      recentHrefs
        .filter((h) => !pinnedHrefs.includes(h))
        .map((h) => TOOLS.find((t) => t.href === h))
        .filter(Boolean) as ToolItem[],
    [recentHrefs, pinnedHrefs]
  );

  React.useEffect(() => {
    if (catParam) {
      setSelectedCategory(catParam);
    } else {
      setSelectedCategory(null);
    }
    setCurrentPage(1);
  }, [catParam]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory]);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.key === "/" || (e.key === "k" && (e.metaKey || e.ctrlKey))) && document.activeElement !== searchInputRef.current) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const filteredTools = React.useMemo(() => {
    return TOOLS.filter((tool) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesQuery =
        !q ||
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q);
      const matchesCat =
        !selectedCategory ||
        tool.category === selectedCategory ||
        (selectedCategory === "pdf" && tool.category === "documents");
      return matchesQuery && matchesCat;
    });
  }, [searchQuery, selectedCategory]);

  const totalPages = Math.ceil(filteredTools.length / pageSize) || 1;
  const paginatedTools = React.useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredTools.slice(startIndex, startIndex + pageSize);
  }, [filteredTools, currentPage, pageSize]);

  return (
    <main className="flex-1 flex flex-col bg-transparent">
      {/* ─── 1. HERO: CENTERED TITLE, SEARCH & CATEGORY FILTERS ────────────── */}
      <section className="bg-transparent pt-8 pb-4 sm:pt-14 sm:pb-8 px-[var(--token-page-px)]">
        <div className="mx-auto max-w-7xl text-center flex flex-col items-center gap-4 sm:gap-6">
          <h1 className="type-hero text-zinc-950 dark:text-zinc-50 text-balance max-w-4xl mx-auto">
            Every tool you need for AI Voice, Video, GIF, PDF &amp; Images in{" "}
            <span className="heading-highlight">one place</span>
          </h1>

          <p className="type-lead text-zinc-600 dark:text-zinc-300 max-w-2xl sm:max-w-3xl mx-auto">
            65+ fast, free online tools at your fingertips. Clone voices in 24kHz, trim &amp; extract voice from videos, convert MP4 to GIF, compress images with live split-screen preview, and merge PDFs with zero watermarks.
          </p>

          {/* Search bar */}
          <div className="w-full max-w-2xl mx-auto pt-1">
            <div className="relative flex items-center rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-gradient-to-b from-white via-white to-zinc-50/80 dark:from-zinc-900/90 dark:via-zinc-900/90 dark:to-zinc-950/90 focus-within:bg-white dark:focus-within:bg-zinc-900 focus-within:border-red-600 dark:focus-within:border-red-500 shadow-md shadow-zinc-200/40 dark:shadow-black/40 focus-within:shadow-xl transition-all">
              <Search className="h-5 w-5 text-zinc-400 ml-3.5 sm:ml-4 shrink-0 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder={`Search ${TOOLS.length}+ tools (voice clone, babar azam, trim video, pdf to word)...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-12 sm:h-14 pl-3 pr-16 sm:pr-20 text-sm sm:text-base font-medium bg-transparent text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 focus:outline-none"
              />
              <div className="absolute right-3 sm:right-3.5 flex items-center gap-1.5">
                {searchQuery ? (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="px-2.5 py-1 text-xs text-zinc-600 hover:text-zinc-950 dark:hover:text-zinc-100 font-bold cursor-pointer"
                  >
                    Clear
                  </button>
                ) : (
                  <kbd className="hidden sm:inline-flex items-center px-2 py-1 text-xs font-mono text-zinc-500 bg-zinc-200/70 dark:bg-zinc-800 rounded-md border border-zinc-300 dark:border-zinc-700">
                    /
                  </kbd>
                )}
              </div>
            </div>
          </div>

          {/* Interactive Category Filter Buttons */}
          <div className="tag-cluster justify-center pt-2 max-w-7xl mx-auto w-full">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`text-xs sm:text-[15px] font-bold px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full whitespace-nowrap transition-all cursor-pointer ${selectedCategory === null
                ? "bg-red-600 text-white shadow-xs"
                : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                }`}
            >
              All Tools ({TOOLS.length})
            </button>
            {CATEGORIES.filter((c) => c.id !== "documents").map((cat) => {
              const isSelected = selectedCategory === cat.id;
              const count = TOOLS.filter(
                (t) => t.category === cat.id || (cat.id === "pdf" && t.category === "documents")
              ).length;

              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(isSelected ? null : cat.id)}
                  className={`text-xs sm:text-[15px] font-bold px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full whitespace-nowrap transition-all cursor-pointer ${isSelected
                    ? "bg-red-600 text-white shadow-xs"
                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                    }`}
                >
                  {cat.label} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── 2. MAIN TOOL DIRECTORY GRID ───────────────────────────────────── */}
      <section id="explore" className="page-container pt-4 pb-12 sm:py-12 flex flex-col gap-6 sm:gap-8 scroll-mt-20">
        {/* Pinned Favorites & Recently Used Quick-Launch Bar */}
        {(pinnedToolObjects.length > 0 || recentToolObjects.length > 0) && (
          <div className="card-premium rounded-2xl sm:rounded-3xl p-4 sm:p-5 flex flex-col gap-3 max-w-7xl mx-auto w-full">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                {pinnedToolObjects.length > 0 ? (
                  <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500 shrink-0" />
                ) : (
                  <Clock className="h-3.5 w-3.5 text-red-600 dark:text-red-400 shrink-0" />
                )}
                <span>Your Quick-Launch Workspace</span>
              </div>
              {recentToolObjects.length > 0 && (
                <button
                  type="button"
                  onClick={clearRecentTools}
                  className="text-xs font-semibold text-zinc-500 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
                >
                  Clear recent
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {pinnedToolObjects.map((pt) => (
                <Link
                  key={`pin-${pt.href}`}
                  href={pt.href}
                  className="group inline-flex items-center gap-2 pl-3 pr-2 py-1.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 hover:border-amber-400 text-xs font-bold text-zinc-900 dark:text-zinc-100 transition-all"
                >
                  <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500 shrink-0" />
                  <span className="group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                    {pt.name}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => togglePinTool(e, pt.href)}
                    title="Unpin tool"
                    aria-label={`Unpin ${pt.name}`}
                    className="p-0.5 rounded-md text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Link>
              ))}

              {recentToolObjects.map((rt) => (
                <Link
                  key={`rec-${rt.href}`}
                  href={rt.href}
                  className="group inline-flex items-center gap-2 pl-3 pr-2 py-1.5 rounded-xl bg-zinc-100/90 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 hover:border-red-300 dark:hover:border-red-900/60 text-xs font-bold text-zinc-800 dark:text-zinc-200 transition-all"
                >
                  <Clock className="h-3 w-3 text-zinc-400 shrink-0" />
                  <span className="group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                    {rt.name}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => togglePinTool(e, rt.href)}
                    title="Pin to favorites"
                    aria-label={`Pin ${rt.name}`}
                    className="p-0.5 rounded-md text-zinc-400 hover:text-amber-500 cursor-pointer"
                  >
                    <Star className="h-3 w-3" />
                  </button>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Count & Pagination Meta Bar */}
        <div className="flex flex-row items-center justify-between gap-2 sm:gap-4 text-xs sm:text-[15px] text-zinc-600 dark:text-zinc-400 border-b border-zinc-200 dark:border-zinc-800 pb-3 sm:pb-4">
          <span className="font-medium truncate pr-1">
            Showing <strong className="text-zinc-950 dark:text-zinc-100 tabular-nums">{(currentPage - 1) * pageSize + 1}</strong>–
            <strong className="text-zinc-950 dark:text-zinc-100 tabular-nums">{Math.min(currentPage * pageSize, filteredTools.length)}</strong> of{" "}
            <strong className="text-zinc-950 dark:text-zinc-100 tabular-nums">{filteredTools.length} tools</strong>
          </span>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span className="font-medium text-xs sm:text-sm hidden sm:inline">Show per page:</span>
            <span className="font-medium text-xs sm:hidden text-zinc-500">Show:</span>
            <CustomSelect
              value={pageSize}
              onChange={(val) => {
                setPageSize(Number(val));
                setCurrentPage(1);
              }}
              options={[
                { value: 24, label: "24 tools" },
                { value: 48, label: "48 tools" },
                { value: 100, label: "All tools" },
              ]}
              size="sm"
              className="w-28 sm:w-36"
            />
          </div>
        </div>

        {/* Empty State */}
        {filteredTools.length === 0 ? (
          <div className="text-center py-20 rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 p-8 space-y-4 bg-white dark:bg-zinc-900">
            <h3 className="text-xl sm:text-2xl font-bold text-zinc-950 dark:text-zinc-50">
              No matching tools found
            </h3>
            <p className="text-base text-zinc-600 dark:text-zinc-400 max-w-md mx-auto">
              We couldn&apos;t find any tool matching &ldquo;{searchQuery}&rdquo;. Try another keyword or clear your filters.
            </p>
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory(null);
              }}
              className="px-6 py-3 rounded-full bg-red-600 text-white text-sm sm:text-base font-bold cursor-pointer hover:bg-red-700 transition-colors shadow-xs"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-8 sm:gap-10">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 grid-gap">
              {paginatedTools.map((tool) => {
                const colors = CATEGORY_COLOR_STYLES[tool.category] || CATEGORY_COLOR_STYLES.text;
                const isReady = tool.status === "ready";
                const isPinned = pinnedHrefs.includes(tool.href);

                return (
                  <Link
                    key={tool.id}
                    href={tool.href}
                    className="group relative flex flex-col justify-between rounded-2xl sm:rounded-3xl border border-zinc-200/80 dark:border-zinc-800/80 bg-gradient-to-b from-white via-white to-zinc-50/75 dark:from-zinc-900/95 dark:via-zinc-900/90 dark:to-zinc-950/95 card-pad shadow-md shadow-zinc-200/50 dark:shadow-black/50 hover:shadow-2xl hover:shadow-zinc-300/50 dark:hover:shadow-black/80 hover:border-red-500/35 dark:hover:border-red-500/35 hover:-translate-y-1.5 transition-all duration-300 min-h-[220px]"
                  >
                    <div className="flex flex-col gap-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <ToolIcon toolId={tool.id} category={tool.category} size="md" />

                        <div className="flex items-center gap-2">
                          {tool.badge && (
                            <span className="text-xs font-mono font-semibold text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                              {tool.badge}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={(e) => togglePinTool(e, tool.href)}
                            title={isPinned ? "Unpin from favorites" : "Pin tool to quick-launch"}
                            aria-label={isPinned ? `Unpin ${tool.name}` : `Pin ${tool.name}`}
                            className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                              isPinned
                                ? "bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-500"
                                : "border-transparent text-zinc-300 dark:text-zinc-700 hover:text-amber-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                            }`}
                          >
                            <Star className={`h-3.5 w-3.5 ${isPinned ? "fill-amber-500" : ""}`} />
                          </button>
                        </div>
                      </div>

                      <h2
                        className={`type-card-title text-zinc-950 dark:text-zinc-50 transition-colors ${colors.accentHover}`}
                      >
                        {tool.name}
                      </h2>

                      <p className="type-card-desc text-zinc-600 dark:text-zinc-300 line-clamp-3">
                        {tool.description}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between text-sm">
                      <span className="font-mono text-zinc-400 dark:text-zinc-500 uppercase tracking-wider text-xs">
                        {tool.category}
                      </span>
                      <span className="font-bold text-zinc-950 dark:text-zinc-50 flex items-center gap-1.5 group-hover:translate-x-1 group-hover:text-red-600 dark:group-hover:text-red-400 transition-all text-sm whitespace-nowrap">
                        {isReady ? "Open Tool" : "Preview"} <ArrowRight className="h-4 w-4" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 border-t border-zinc-200 dark:border-zinc-800 text-sm sm:text-base font-medium">
                <span className="text-zinc-600 dark:text-zinc-400">
                  Page <strong className="text-zinc-950 dark:text-zinc-100 tabular-nums">{currentPage}</strong> of{" "}
                  <strong className="text-zinc-950 dark:text-zinc-100 tabular-nums">{totalPages}</strong>
                </span>

                <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="flex-1 sm:flex-none justify-center h-10 px-4 rounded-full border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-bold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer inline-flex items-center whitespace-nowrap"
                  >
                    <ArrowLeft className="h-4 w-4 inline mr-1" /> Previous
                  </button>

                  <div className="hidden sm:flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`h-10 w-10 rounded-full text-sm font-bold cursor-pointer transition-colors tabular-nums ${currentPage === page
                          ? "bg-red-600 text-white shadow-xs"
                          : "border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                          }`}
                      >
                        {page}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="flex-1 sm:flex-none justify-center h-10 px-4 rounded-full border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-bold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer inline-flex items-center whitespace-nowrap"
                  >
                    Next <ArrowRight className="h-4 w-4 inline ml-1" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* ─── 3. SIMPLE FULL-WIDTH VIDEO INTRODUCTION SECTION ───────────────── */}
      <section
        id="video-tour"
        aria-labelledby="video-tour-heading"
        className="section-band bg-white/75 dark:bg-zinc-900/75 backdrop-blur-xs border-t border-b border-zinc-200/80 dark:border-zinc-800/80"
      >
        <div className="mx-auto max-w-7xl flex flex-col gap-[var(--token-stack-lg)]">
          <div className="section-header">
            <h2
              id="video-tour-heading"
              className="type-section-title text-zinc-950 dark:text-zinc-50 text-balance"
            >
              See <span className="heading-highlight">TheSwiftTools</span> in Action
            </h2>
            <p className="type-lead text-zinc-600 dark:text-zinc-400">
              Watch a quick walkthrough of how our 24kHz AI Voice Cloning, Lossless Video Editor, Animated GIF Maker, Split-Screen Image Compressor, and Private PDF Tools work right inside your browser.
            </p>
          </div>

          <WalkthroughVideoPlayer />
        </div>
      </section>

      {/* ─── 4. HIGH-TRAFFIC SEO PILLAR SECTIONS (VOICE, VIDEO, GIF, IMAGE/PDF) ─ */}
      <section
        id="seo-hubs"
        aria-labelledby="seo-hubs-heading"
        className="section-container"
      >
        <div className="section-header">
          <h2
            id="seo-hubs-heading"
            className="type-section-title text-zinc-950 dark:text-zinc-50 text-balance"
          >
            Explore Our Core <span className="heading-highlight">Creative &amp; Utility Suites</span>
          </h2>
          <p className="type-lead text-zinc-600 dark:text-zinc-400">
            Dedicated tool ecosystems engineered for instant browser execution, zero watermarks, and studio-grade output.
          </p>
        </div>

        <div className="flex flex-col gap-[var(--token-section-gap)]">
          {SEO_HUB_SECTIONS.map((hub) => {
            const colors = CATEGORY_COLOR_STYLES[hub.categoryKey] || CATEGORY_COLOR_STYLES.audio;
            return (
              <article
                key={hub.id}
                id={hub.id}
                className="card-premium rounded-2xl sm:rounded-3xl card-pad-lg flex flex-col gap-6 sm:gap-8"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5 sm:gap-6 border-b border-zinc-200 dark:border-zinc-800 pb-6">
                  <div className="flex flex-col gap-3 max-w-3xl">
                    <div className="type-label font-mono text-red-600 dark:text-red-400">
                      {hub.index}. {hub.kicker}
                    </div>
                    <h3 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance">
                      {hub.title}
                    </h3>
                    <p className="type-lead text-zinc-700 dark:text-zinc-200">
                      {hub.lead}
                    </p>
                    <p className="type-body text-zinc-600 dark:text-zinc-400">
                      {hub.seoBody}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory(hub.categoryKey);
                        document.getElementById("explore")?.scrollIntoView({ behavior: "smooth" });
                      }}
                      className="btn-brand-primary px-5 py-2.5 rounded-full text-sm sm:text-[15px] whitespace-nowrap inline-flex items-center justify-center gap-2"
                    >
                      Filter All {CATEGORIES.find((c) => c.id === hub.categoryKey)?.label}
                      <ArrowUpRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* SEO Visual Workflow / Comparison Diagram */}
                {hub.diagramUrl && (
                  <figure
                    itemScope
                    itemType="https://schema.org/ImageObject"
                    className="w-full overflow-hidden rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-950 shadow-sm"
                  >
                    <meta itemProp="name" content={hub.title} />
                    <meta itemProp="contentUrl" content={hub.diagramUrl} />
                    <img
                      itemProp="url"
                      src={hub.diagramUrl}
                      alt={hub.diagramAlt}
                      width={1200}
                      height={420}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-auto block"
                    />
                    <figcaption itemProp="caption" className="sr-only">
                      {hub.diagramAlt}
                    </figcaption>
                  </figure>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 grid-gap">
                  {hub.featuredTools.map((ft) => (
                    <Link
                      key={ft.href}
                      href={ft.href}
                      className="group relative flex flex-col justify-between rounded-2xl sm:rounded-3xl border border-zinc-200/80 dark:border-zinc-800/80 bg-gradient-to-b from-white via-white to-zinc-50/75 dark:from-zinc-900/95 dark:via-zinc-900/90 dark:to-zinc-950/95 card-pad shadow-md shadow-zinc-200/50 dark:shadow-black/50 hover:shadow-2xl hover:shadow-zinc-300/50 dark:hover:shadow-black/80 hover:border-red-500/35 dark:hover:border-red-500/35 hover:-translate-y-1 transition-all duration-300 gap-4"
                    >
                      <div className="flex flex-col gap-2.5">
                        <div className="type-label font-mono text-zinc-500 dark:text-zinc-400">
                          {ft.meta}
                        </div>
                        <h4 className={`type-card-title text-zinc-950 dark:text-zinc-50 transition-colors ${colors.accentHover}`}>
                          {ft.name}
                        </h4>
                        <p className="type-card-desc text-zinc-600 dark:text-zinc-300">
                          {ft.desc}
                        </p>
                      </div>
                      <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between text-sm">
                        <span className="font-mono text-zinc-400 dark:text-zinc-500 uppercase tracking-wider text-xs">
                          {hub.categoryKey}
                        </span>
                        <span className="font-bold text-zinc-950 dark:text-zinc-50 flex items-center gap-1.5 group-hover:translate-x-1 group-hover:text-red-600 dark:group-hover:text-red-400 transition-all text-sm whitespace-nowrap">
                          Open Tool <ArrowRight className="h-4 w-4" />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </article>
            );
          })}

          {/* 04. Image Exact-KB Portals, PDF Suite, Calculators & Color SEO Matrix */}
          <article
            id="seo-image-pdf-calculators"
            className="card-premium rounded-2xl sm:rounded-3xl card-pad-lg flex flex-col gap-6 sm:gap-8"
          >
            <div className="flex flex-col gap-3 max-w-3xl border-b border-zinc-200 dark:border-zinc-800 pb-6">
              <div className="type-label font-mono text-red-600 dark:text-red-400">
                04. High-Intent Document, Image &amp; Financial Utilities
              </div>
              <h3 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance">
                Exact-KB Image Compression, Private PDF Tools &amp; Pakistan FBR Tax Calculators
              </h3>
              <p className="type-body text-zinc-600 dark:text-zinc-400">
                Need to compress a passport photo or signature to an exact kilobyte target for an online exam or visa portal? Or merge confidential PDF contracts, convert PDF tables to editable Word (.docx), and calculate 2025–2026 FBR salary tax without uploading files? Jump directly to our highest-volume browser utilities below.
              </p>
            </div>

            <figure
              itemScope
              itemType="https://schema.org/ImageObject"
              className="w-full overflow-hidden rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-950 shadow-sm"
            >
              <meta
                itemProp="name"
                content="Interactive Split-Screen Image Compressor (20KB, 50KB, 100KB) and Private Client-Side PDF Engine"
              />
              <meta itemProp="contentUrl" content="/assets/seo/image-pdf-comparison.svg" />
              <img
                itemProp="url"
                src="/assets/seo/image-pdf-comparison.svg"
                alt="Before and after split-screen image compression comparison showing 2,410 KB original photo reduced to 48.2 KB WebP/JPEG (98% smaller) alongside local RAM PDF merge and FBR salary tax calculator"
                width={1200}
                height={420}
                loading="lazy"
                decoding="async"
                className="w-full h-auto block"
              />
              <figcaption itemProp="caption" className="sr-only">
                Split-screen image compression comparison and 100% client-side PDF processing overview.
              </figcaption>
            </figure>

            <div className="flex flex-col gap-4">
              <h4 className="type-card-title text-zinc-950 dark:text-zinc-100">
                Exact File-Size Image Compression Portals (JPG, PNG &amp; WebP)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 grid-gap">
                {EXACT_KB_LINKS.map((kb) => (
                  <Link
                    key={kb.href}
                    href={kb.href}
                    className="group flex items-center justify-between p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-gradient-to-b from-white via-white to-zinc-50/75 dark:from-zinc-900/95 dark:via-zinc-900/90 dark:to-zinc-950/95 hover:border-red-500/35 dark:hover:border-red-500/35 transition-all"
                  >
                    <div className="flex flex-col gap-1">
                      <div className="type-card-title text-zinc-950 dark:text-zinc-50 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                        {kb.label}
                      </div>
                      <div className="type-label font-mono text-zinc-500 dark:text-zinc-400">
                        {kb.note}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-zinc-400 group-hover:text-red-600 group-hover:translate-x-1 transition-all shrink-0" />
                  </Link>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 grid-gap pt-6 border-t border-zinc-200 dark:border-zinc-800">
              <div className="flex flex-col gap-3">
                <h4 className="type-card-title text-zinc-950 dark:text-zinc-100">
                  Image Editing &amp; Conversion
                </h4>
                <ul className="flex flex-col gap-2 type-body text-zinc-600 dark:text-zinc-400">
                  <li><Link href="/tools/compress-image" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">Split-Screen Image Compressor</Link></li>
                  <li><Link href="/tools/passport-photo-maker" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">Passport Size Photo Maker</Link></li>
                  <li><Link href="/tools/heic-to-jpg" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">iPhone HEIC to JPG Converter</Link></li>
                  <li><Link href="/tools/add-watermark-to-image" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">Add Logo &amp; Text Watermark</Link></li>
                  <li><Link href="/tools/image-resizer" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">Resize Image in Pixels / %</Link></li>
                </ul>
              </div>

              <div className="flex flex-col gap-3">
                <h4 className="type-card-title text-zinc-950 dark:text-zinc-100">
                  100% Client-Side PDF Suite
                </h4>
                <ul className="flex flex-col gap-2 type-body text-zinc-600 dark:text-zinc-400">
                  <li><Link href="/tools/pdf-to-word" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">PDF to Word (Editable Tables)</Link></li>
                  <li><Link href="/tools/merge-pdf" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">Merge Multiple PDF Files</Link></li>
                  <li><Link href="/tools/compress-pdf" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">Compress PDF File Size</Link></li>
                  <li><Link href="/tools/split-pdf" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">Split &amp; Extract PDF Pages</Link></li>
                  <li><Link href="/tools/word-to-pdf" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">Word (.DOCX) to PDF Converter</Link></li>
                </ul>
              </div>

              <div className="flex flex-col gap-3">
                <h4 className="type-card-title text-zinc-950 dark:text-zinc-100">
                  Financial &amp; Academic Calculators
                </h4>
                <ul className="flex flex-col gap-2 type-body text-zinc-600 dark:text-zinc-400">
                  <li><Link href="/tools/salary-tax-calculator" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">Pakistan FBR Salary Tax Calculator</Link></li>
                  <li><Link href="/tools/emi-calculator" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">Loan EMI &amp; Amortization Schedule</Link></li>
                  <li><Link href="/tools/age-calculator" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">Exact Age Calculator</Link></li>
                  <li><Link href="/age-calculator-in-days" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">Age Calculator in Total Days</Link></li>
                  <li><Link href="/tools/cgpa-calculator" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">University CGPA / GPA Calculator</Link></li>
                </ul>
              </div>

              <div className="flex flex-col gap-3">
                <h4 className="type-card-title text-zinc-950 dark:text-zinc-100">
                  Developer &amp; Color Utilities
                </h4>
                <ul className="flex flex-col gap-2 type-body text-zinc-600 dark:text-zinc-400">
                  <li><Link href="/tools/json-formatter" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">JSON Formatter &amp; Validator</Link></li>
                  <li><Link href="/tools/qr-code-generator" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">Custom QR Code Generator</Link></li>
                  <li><Link href="/tools/color-contrast-checker" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">WCAG Color Contrast Checker</Link></li>
                  <li><Link href="/tools/image-color-picker" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">Eyedropper Image Color Picker</Link></li>
                  <li><Link href="/tools/word-counter" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">Word &amp; Reading Time Counter</Link></li>
                </ul>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* ─── 5. WHY CHOOSE THESWIFTTOOLS (PRIVACY, SPEED & ZERO PAYWALLS) ──── */}
      <section className="section-band bg-white/75 dark:bg-zinc-900/75 backdrop-blur-xs border-t border-b border-zinc-200/80 dark:border-zinc-800/80">
        <div className="mx-auto max-w-7xl flex flex-col gap-[var(--token-stack-lg)]">
          <div className="section-header">
            <h2 className="type-section-title text-zinc-950 dark:text-zinc-50 text-balance">
              The privacy standard for{" "}
              <span className="heading-highlight">modern web utilities</span>
            </h2>
            <p className="type-lead text-zinc-600 dark:text-zinc-400">
              Why thousands of creators, students, and engineers choose TheSwiftTools over legacy upload portals.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 grid-gap">
            <div className="card-pad-lg rounded-3xl border border-red-100/80 dark:border-zinc-800 bg-gradient-to-b from-white via-white to-red-50/25 dark:from-zinc-900/90 dark:via-zinc-900/90 dark:to-red-950/20 shadow-xl shadow-zinc-200/50 dark:shadow-black/50 hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 flex flex-col gap-3.5">
              <div className="h-12 w-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-200 dark:border-emerald-800">
                <ShieldCheck className="h-6 w-6 stroke-[2.2]" />
              </div>
              <h3 className="type-faq-q text-zinc-950 dark:text-zinc-50">
                100% In-Browser Privacy
              </h3>
              <p className="type-body text-zinc-600 dark:text-zinc-400">
                Your private contracts, tax returns, and passport photos never travel across the internet. Files are loaded into local RAM and cleared when the tab closes.
              </p>
            </div>

            <div className="card-pad-lg rounded-3xl border border-red-100/80 dark:border-zinc-800 bg-gradient-to-b from-white via-white to-red-50/25 dark:from-zinc-900/90 dark:via-zinc-900/90 dark:to-red-950/20 shadow-xl shadow-zinc-200/50 dark:shadow-black/50 hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 flex flex-col gap-3.5">
              <div className="h-12 w-12 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-200 dark:border-blue-800">
                <Cpu className="h-6 w-6 stroke-[2.2]" />
              </div>
              <h3 className="type-faq-q text-zinc-950 dark:text-zinc-50">
                Native CPU &amp; Studio Speed
              </h3>
              <p className="type-body text-zinc-600 dark:text-zinc-400">
                WebAssembly, HTML5 Canvas, and dedicated studio pipelines deliver instant image compression, lossless video trimming, and 24kHz AI voice synthesis.
              </p>
            </div>

            <div className="card-pad-lg rounded-3xl border border-red-100/80 dark:border-zinc-800 bg-gradient-to-b from-white via-white to-red-50/25 dark:from-zinc-900/90 dark:via-zinc-900/90 dark:to-red-950/20 shadow-xl shadow-zinc-200/50 dark:shadow-black/50 hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 flex flex-col gap-3.5">
              <div className="h-12 w-12 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center border border-purple-200 dark:border-purple-800">
                <InfinityIcon className="h-6 w-6 stroke-[2.2]" />
              </div>
              <h3 className="type-faq-q text-zinc-950 dark:text-zinc-50">
                Uncapped &amp; Zero Watermarks
              </h3>
              <p className="type-body text-zinc-600 dark:text-zinc-400">
                Export clean MP4 videos, looping GIFs, WebP images, merged PDFs, and cloned voice audio without forced watermarks, daily credit limits, or sign-ups.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 6. SEO-OPTIMIZED FAQ SECTION ──────────────────────────────────── */}
      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="section-container"
      >
        <div className="section-header">
          <h2
            id="faq-heading"
            className="type-section-title text-zinc-950 dark:text-zinc-50"
          >
            Frequently Asked <span className="heading-highlight">Questions</span>
          </h2>
          <p className="type-lead text-zinc-600 dark:text-zinc-400">
            Everything you need to know about our AI Voice Studio, Video &amp; GIF Editors, and client-side utilities.
          </p>
        </div>

        <dl className="divide-y divide-zinc-200 dark:divide-zinc-800 border-t border-b border-zinc-200 dark:border-zinc-800">
          {FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={faq.q} className="py-5 sm:py-6">
                <dt>
                  <button
                    onClick={() => setOpenFaq(idx)}
                    className="w-full flex items-center justify-between text-left type-faq-q text-zinc-950 dark:text-zinc-100 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
                    aria-expanded={isOpen}
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-5 w-5 text-zinc-400 transition-transform duration-200 shrink-0 ml-4 ${isOpen ? "rotate-180" : ""
                        }`}
                    />
                  </button>
                </dt>
                {isOpen && (
                  <dd className="mt-3.5 type-body text-zinc-600 dark:text-zinc-300 max-w-3xl pr-4">
                    {faq.a}
                  </dd>
                )}
              </div>
            );
          })}
        </dl>
      </section>
    </main>
  );
}

