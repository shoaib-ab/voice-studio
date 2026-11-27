"use client";

import * as React from "react";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { BrandLogo } from "@/components/ui/brand-logo";
import { PWAInstallButton } from "@/components/pwa/pwa-install-button";
import { CommandPalette } from "@/components/layout/command-palette";
import {
  Menu,
  X,
  ChevronDown,
  ArrowRight,
  Mic,
  Sparkles,
  Film,
  FileText,
  ImageIcon,
  Wand2,
  Languages,
  Volume2,
  Scissors,
  Minimize2,
} from "lucide-react";

const VOICE_DROPDOWN_TOOLS = [
  {
    name: "Babar Azam AI Voice",
    href: "/tools/babar-azam-voice-generator",
    desc: "Pre-calibrated 24kHz Urdu, Hindi & English speech",
    badge: "Popular",
    icon: Sparkles,
  },
  {
    name: "Custom Voice Cloning",
    href: "/tools/voice-cloning",
    desc: "Clone any voice from WAV, MP3, or iPhone .m4a",
    badge: "24kHz",
    icon: Mic,
  },
  {
    name: "AI Video Dubbing",
    href: "/tools/video-dubbing",
    desc: "Translate & dub MP4 videos with lip-synced timing",
    badge: "Studio",
    icon: Languages,
  },
  {
    name: "Audio to Text (ASR)",
    href: "/tools/speech-to-text",
    desc: "Transcribe Voice Memos & interviews in 1 click",
    icon: FileText,
  },
  {
    name: "AI Voice Designer",
    href: "/tools/voice-design",
    desc: "Create custom age, pitch & accent voice personas",
    icon: Wand2,
  },
  {
    name: "WAV to MP3 & Audio Studio",
    href: "/tools/wav-to-mp3",
    desc: "Convert iPhone .m4a/WAV to 320kbps MP3 & normalize",
    icon: Volume2,
  },
];

const GIF_VIDEO_DROPDOWN_TOOLS = [
  {
    name: "MP4 Video to GIF",
    href: "/tools/video-to-gif",
    desc: "Convert MP4, WebM & MOV into smooth looping GIFs",
    badge: "Top Tool",
    icon: Sparkles,
  },
  {
    name: "Compress & Optimize GIF",
    href: "/tools/compress-gif",
    desc: "Shrink GIF size up to 80% for Discord & Slack",
    icon: Minimize2,
  },
  {
    name: "Animated GIF Maker",
    href: "/tools/gif-maker",
    desc: "Build GIFs from images, Boomerang loops & text",
    icon: Film,
  },
  {
    name: "Resize, Crop & Split GIF",
    href: "/tools/gif-resizer",
    desc: "Change GIF aspect ratio or extract PNG frames",
    icon: Scissors,
  },
  {
    name: "Trim & Cut Video",
    href: "/tools/trim-video",
    desc: "Lossless stream-copy MP4, MOV & WebM cutter",
    icon: Scissors,
  },
  {
    name: "Compress Video",
    href: "/tools/compress-video",
    desc: "Reduce MP4 file size up to 80% in Full HD",
    icon: Minimize2,
  },
  {
    name: "Extract Voice from Video",
    href: "/tools/extract-audio-from-video",
    desc: "Rip 320kbps MP3 or 24kHz WAV voice from video",
    icon: Volume2,
  },
  {
    name: "Video Filters & Screen Recorder",
    href: "/tools/video-filters",
    desc: "Cinema color grading LUTs & watermark-free capture",
    icon: Film,
  },
];

const MEGAMENU_SECTIONS = [
  {
    title: "Voice & Audio AI",
    category: "audio",
    color: "text-red-600 dark:text-red-400",
    tools: [
      { name: "Babar Azam AI Voice", href: "/tools/babar-azam-voice-generator", desc: "Pre-loaded 24kHz Urdu & English clone" },
      { name: "Custom Voice Cloning", href: "/tools/voice-cloning", desc: "Clone any voice from WAV/MP3 or mic" },
      { name: "AI Video Dubbing", href: "/tools/video-dubbing", desc: "Multilingual video & audio dubbing" },
      { name: "Audio to Text (ASR)", href: "/tools/speech-to-text", desc: "Speech transcription & clone handoff" },
      { name: "AI Voice Designer", href: "/tools/voice-design", desc: "Custom age, pitch & accent personas" },
      { name: "WAV to MP3 & Audio", href: "/tools/wav-to-mp3", desc: "Convert, trim & normalize audio" },
      { name: "Saved Voices Library", href: "/tools/saved-voices", desc: "Cloud synced voice profiles" },
    ],
  },
  {
    title: "GIF & Video Studio",
    category: "video",
    color: "text-amber-600 dark:text-amber-400",
    tools: [
      { name: "Video to GIF & Studio", href: "/tools/video-to-gif", desc: "Convert MP4 to GIF, optimize & split" },
      { name: "Compress & Resize GIF", href: "/tools/compress-gif", desc: "Shrink GIF size up to 80%" },
      { name: "Trim Video / Cutter", href: "/tools/trim-video", desc: "Lossless MP4, MOV & WebM cutter" },
      { name: "Compress Video", href: "/tools/compress-video", desc: "Shrink MP4 up to 80% for Discord/Web" },
      { name: "Extract Voice from Video", href: "/tools/extract-audio-from-video", desc: "Rip MP3/WAV voice from video" },
      { name: "Add Voice to Video", href: "/tools/add-audio-to-video", desc: "Mix or replace video audio track" },
      { name: "Video Filters & Grade", href: "/tools/video-filters", desc: "8 cinema color presets & sliders" },
    ],
  },
  {
    title: "PDF & Documents",
    category: "pdf",
    color: "text-red-600 dark:text-red-400",
    tools: [
      { name: "PDF to Word (Tables)", href: "/tools/pdf-to-word", desc: "Convert PDF & tables to editable DOCX" },
      { name: "Word to PDF", href: "/tools/word-to-pdf", desc: "Convert DOCX to standard PDF" },
      { name: "Merge PDF", href: "/tools/merge-pdf", desc: "Combine multiple PDFs in order" },
      { name: "Split PDF", href: "/tools/split-pdf", desc: "Separate pages or extract ranges" },
      { name: "Compress PDF", href: "/tools/compress-pdf", desc: "Reduce file size losslessly" },
      { name: "Rotate PDF", href: "/tools/rotate-pdf", desc: "Rotate specific or all pages" },
      { name: "PDF to JPG", href: "/tools/pdf-to-jpg", desc: "Extract PDF pages as images" },
    ],
  },
  {
    title: "Image, Color & Calc",
    category: "images",
    color: "text-blue-600 dark:text-blue-400",
    tools: [
      { name: "Compress Image", href: "/tools/compress-image", desc: "Split-screen preview & 20KB-1MB targets" },
      { name: "Passport Photo Maker", href: "/tools/passport-photo-maker", desc: "Official white-background crop" },
      { name: "Image Resizer", href: "/tools/image-resizer", desc: "Scale dimensions by px or %" },
      { name: "Add Watermark to Image", href: "/tools/add-watermark-to-image", desc: "Logo & tiled copyright protection" },
      { name: "Color Picker & Palette", href: "/tools/color-picker", desc: "HEX, RGB, HSL & WCAG contrast" },
      { name: "Salary Tax & EMI Calc", href: "/tools/salary-tax-calculator", desc: "FBR tax slabs, loan EMI & age" },
    ],
  },
];

type OpenMenuType = "voice" | "gif" | "all" | null;

export function Header() {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [activeDropdown, setActiveDropdown] = React.useState<OpenMenuType>(null);
  const navRef = React.useRef<HTMLElement>(null);

  // Close dropdown when clicking outside or pressing Escape
  React.useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setActiveDropdown(null);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setActiveDropdown(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const toggleDropdown = (menu: Exclude<OpenMenuType, null>) => {
    setActiveDropdown((prev) => (prev === menu ? null : menu));
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-red-200/60 bg-gradient-to-r from-white via-red-50 to-white/95 backdrop-blur-md dark:border-zinc-800/80 dark:bg-gradient-to-r dark:from-zinc-950 dark:via-red-950/25 dark:to-zinc-950 shadow-md shadow-red-500/5 dark:shadow-black/40 transition-all">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Brand Identity */}
        <div className="flex items-center shrink-0">
          <Link
            href="/"
            onClick={() => setActiveDropdown(null)}
            className="flex items-center gap-2.5 text-zinc-950 dark:text-zinc-50 group shrink-0 focus-visible:outline-none"
          >
            <BrandLogo size={36} />
            <span className="font-extrabold text-lg sm:text-xl tracking-tight text-zinc-950 dark:text-zinc-50 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors whitespace-nowrap">
              TheSwiftTools
            </span>
          </Link>
        </div>

        {/* Center: Premium Single-Line Desktop Nav with Categorized Select Dropdowns */}
        <nav
          ref={navRef}
          aria-label="Primary Navigation"
          className="hidden lg:flex flex-1 items-center justify-center gap-1.5 text-sm font-semibold text-zinc-700 dark:text-zinc-300"
        >
            {/* 1. Voice AI Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleDropdown("voice")}
                aria-expanded={activeDropdown === "voice"}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl whitespace-nowrap font-bold transition-all cursor-pointer ${
                  activeDropdown === "voice"
                    ? "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/50"
                    : "hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100/90 dark:hover:bg-zinc-900"
                }`}
              >
                <Mic className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0" />
                <span>Voice AI</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-200 ${
                    activeDropdown === "voice" ? "rotate-180 text-red-600 dark:text-red-400" : " opacity-70"
                  }`}
                />
              </button>

              {activeDropdown === "voice" && (
                <div className="absolute top-full left-0 mt-2.5 w-[400px] rounded-2xl border border-zinc-200/90 dark:border-zinc-800/90 bg-white dark:bg-zinc-950 p-4 shadow-2xl z-50">
                  <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-zinc-100 dark:border-zinc-800/80 px-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-red-600 dark:text-red-400">
                      AI Voice &amp; Audio Studio (24kHz)
                    </span>
                    <Link
                      href="/#seo-voice-tools"
                      onClick={() => setActiveDropdown(null)}
                      className="text-xs font-bold text-zinc-500 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                    >
                      View Suite →
                    </Link>
                  </div>
                  <ul className="space-y-1">
                    {VOICE_DROPDOWN_TOOLS.map((tool) => {
                      const Icon = tool.icon;
                      return (
                        <li key={tool.href}>
                          <Link
                            href={tool.href}
                            onClick={() => setActiveDropdown(null)}
                            className="group flex items-start gap-3 p-2.5 rounded-xl hover:bg-zinc-100/90 dark:hover:bg-zinc-900 transition-colors"
                          >
                            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400 border border-red-200/60 dark:border-red-900/50">
                              <Icon className="h-4 w-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                                  {tool.name}
                                </span>
                                {tool.badge && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300">
                                    {tool.badge}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-1 mt-0.5">
                                {tool.desc}
                              </p>
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>

            {/* 2. GIF & Video Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleDropdown("gif")}
                aria-expanded={activeDropdown === "gif"}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl whitespace-nowrap font-bold transition-all cursor-pointer ${
                  activeDropdown === "gif"
                    ? "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/50"
                    : "hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100/90 dark:hover:bg-zinc-900"
                }`}
              >
                <Film className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>GIF &amp; Video</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-200 ${
                    activeDropdown === "gif" ? "rotate-180 text-red-600 dark:text-red-400" : "opacity-70"
                  }`}
                />
              </button>

              {activeDropdown === "gif" && (
                <div className="absolute top-full left-0 mt-2.5 w-[520px] rounded-2xl border border-zinc-200/90 dark:border-zinc-800/90 bg-white dark:bg-zinc-950 p-4 shadow-2xl z-50">
                  <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-zinc-100 dark:border-zinc-800/80 px-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                      Animated GIF &amp; Online Video Studio
                    </span>
                    <Link
                      href="/#seo-gif-tools"
                      onClick={() => setActiveDropdown(null)}
                      className="text-xs font-bold text-zinc-500 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                    >
                      Explore All →
                    </Link>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {GIF_VIDEO_DROPDOWN_TOOLS.map((tool) => {
                      const Icon = tool.icon;
                      return (
                        <Link
                          key={tool.href}
                          href={tool.href}
                          onClick={() => setActiveDropdown(null)}
                          className="group flex items-start gap-2.5 p-2.5 rounded-xl hover:bg-zinc-100/90 dark:hover:bg-zinc-900 transition-colors"
                        >
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400 border border-amber-200/60 dark:border-amber-900/50">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors truncate">
                                {tool.name}
                              </span>
                            </div>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-1 mt-0.5">
                              {tool.desc}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* 3. All Tools Megamenu Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleDropdown("all")}
                aria-expanded={activeDropdown === "all"}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl whitespace-nowrap font-bold transition-all cursor-pointer ${
                  activeDropdown === "all"
                    ? "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/50"
                    : "hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100/90 dark:hover:bg-zinc-900"
                }`}
              >
                <span>All Tools</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-200 ${
                    activeDropdown === "all" ? "rotate-180 text-red-600 dark:text-red-400" : "opacity-70"
                  }`}
                />
              </button>

              {activeDropdown === "all" && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2.5 w-[860px] rounded-2xl border border-zinc-200/90 dark:border-zinc-800/90 bg-white dark:bg-zinc-950 p-6 shadow-2xl z-50">
                  <div className="grid grid-cols-4 gap-6">
                    {MEGAMENU_SECTIONS.map((sec) => (
                      <div key={sec.title} className="space-y-3">
                        <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2">
                          <h4 className={`text-xs font-extrabold uppercase tracking-wider ${sec.color}`}>
                            {sec.title}
                          </h4>
                        </div>
                        <ul className="space-y-1">
                          {sec.tools.map((tool) => (
                            <li key={tool.href}>
                              <Link
                                href={tool.href}
                                onClick={() => setActiveDropdown(null)}
                                className="group block p-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                              >
                                <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                                  {tool.name}
                                </div>
                                <div className="text-xs text-zinc-500 dark:text-zinc-400 font-medium line-clamp-1 mt-0.5">
                                  {tool.desc}
                                </div>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 pt-4 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs sm:text-sm text-zinc-500">
                    <div className="flex items-center gap-4">
                      <span className="font-medium">65+ browser utilities • Zero watermarks</span>
                      <Link
                        href="/about"
                        onClick={() => setActiveDropdown(null)}
                        className="font-semibold text-zinc-700 dark:text-zinc-300 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                      >
                        About &amp; Documentary
                      </Link>
                      <Link
                        href="/contact"
                        onClick={() => setActiveDropdown(null)}
                        className="font-semibold text-zinc-700 dark:text-zinc-300 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                      >
                        Contact Support
                      </Link>
                    </div>
                    <Link
                      href="/#explore"
                      onClick={() => setActiveDropdown(null)}
                      className="font-bold text-red-600 dark:text-red-400 hover:underline flex items-center gap-1.5"
                    >
                      Browse full directory <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <span className="h-4 w-px bg-zinc-200 dark:bg-zinc-800 mx-1.5" aria-hidden="true" />

            {/* 4. Direct SEO Links: About & Contact */}
            <Link
              href="/about"
              onClick={() => setActiveDropdown(null)}
              className="px-3 py-2 rounded-xl whitespace-nowrap font-bold hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100/90 dark:hover:bg-zinc-900 transition-colors"
            >
              About
            </Link>
            <Link
              href="/contact"
              onClick={() => setActiveDropdown(null)}
              className="px-3 py-2 rounded-xl whitespace-nowrap font-bold hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100/90 dark:hover:bg-zinc-900 transition-colors"
            >
              Contact
            </Link>
        </nav>

        {/* Right Actions: Quick Search + Install App + Theme Toggle + Single-Line CTA */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <CommandPalette />
          <PWAInstallButton />
          <ThemeToggle />

          <Link
            href="/#explore"
            onClick={() => setActiveDropdown(null)}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold whitespace-nowrap shadow-sm hover:shadow transition-all"
          >
            <span>Explore Tools</span>
            <ArrowRight className="h-4 w-4" />
          </Link>

          {/* Mobile menu toggle */}
          <button
            className="lg:hidden p-2 rounded-xl text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile nav drawer */}
      {menuOpen && (
        <div className="lg:hidden border-t border-zinc-200/80 dark:border-zinc-800/80 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md px-4 py-4 space-y-4 max-h-[80vh] overflow-y-auto shadow-2xl">
          {/* Mobile CTA + About/Contact SEO Links */}
          <div className="space-y-2 pb-1">
            <Link
              href="/#explore"
              onClick={() => setMenuOpen(false)}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold shadow-sm transition-all"
            >
              Browse All 65+ Tools <ArrowRight className="h-4 w-4" />
            </Link>
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/about"
                onClick={() => setMenuOpen(false)}
                className="py-2.5 px-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-center text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100 hover:border-red-300 dark:hover:border-red-900/60 hover:text-red-600 transition-colors"
              >
                About &amp; Video Tour
              </Link>
              <Link
                href="/contact"
                onClick={() => setMenuOpen(false)}
                className="py-2.5 px-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-center text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100 hover:border-red-300 dark:hover:border-red-900/60 hover:text-red-600 transition-colors"
              >
                Contact &amp; Support
              </Link>
            </div>
            <PWAInstallButton compact />
          </div>

          {/* Quick Shortcuts: Main Audio & GIF Tools */}
          <div className="space-y-2 pb-2 border-b border-zinc-100 dark:border-zinc-800/80">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Main Audio &amp; GIF Tools
            </h4>
            <div className="grid grid-cols-2 gap-2">
              {[
                { name: "Babar Azam AI Voice", href: "/tools/babar-azam-voice-generator" },
                { name: "Voice Cloning Studio", href: "/tools/voice-cloning" },
                { name: "AI Video Dubbing", href: "/tools/video-dubbing" },
                { name: "Audio to Text (ASR)", href: "/tools/speech-to-text" },
                { name: "Video to GIF Studio", href: "/tools/video-to-gif" },
                { name: "Optimize & Compress GIF", href: "/tools/compress-gif" },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="px-3 py-2.5 rounded-xl bg-zinc-100/90 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800/60 hover:border-red-300 dark:hover:border-red-900/60 hover:text-red-600 dark:hover:text-red-400 text-xs font-bold text-zinc-900 dark:text-zinc-100 transition-colors flex items-center justify-between"
                >
                  <span className="truncate">{item.name}</span>
                  <ArrowRight className="h-3 w-3 text-zinc-400 shrink-0 ml-1" />
                </Link>
              ))}
            </div>
          </div>

          {/* Categorized Tools */}
          {MEGAMENU_SECTIONS.map((sec) => (
            <div key={sec.title} className="space-y-2">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 border-b border-zinc-100 dark:border-zinc-800 pb-1">
                {sec.title}
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {sec.tools.map((tool) => (
                  <Link
                    key={tool.href}
                    href={tool.href}
                    onClick={() => setMenuOpen(false)}
                    className="p-2.5 min-h-[42px] rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/50 dark:border-zinc-800/50 hover:bg-white dark:hover:bg-zinc-900 hover:border-red-300 dark:hover:border-red-800/60 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:text-red-600 dark:hover:text-red-400 transition-all flex items-center"
                  >
                    <span className="truncate">{tool.name}</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </header>
  );
}
