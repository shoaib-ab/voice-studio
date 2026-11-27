import type { Metadata } from "next";
import Link from "next/link";
import {
  ShieldCheck,
  Cpu,
  ArrowRight,
  HeartHandshake,
  CheckCircle2,
  Sparkles,
  Mic,
  Film,
  Image as ImageIcon,
  FileText,
  Calculator,
  Play,
} from "lucide-react";
import { WalkthroughVideoPlayer } from "@/components/ui/walkthrough-video-player";

export const metadata: Metadata = {
  title: "About TheSwiftTools — Privacy-First AI Voice, Video, GIF, Image & PDF Architecture",
  description:
    "Watch the official TheSwiftTools documentary walkthrough and learn how our 65+ browser-native WebAssembly, Canvas, and 24kHz Neural AI Voice utilities work with zero watermarks and strict privacy.",
};

const PLATFORM_STUDIOS = [
  {
    icon: Mic,
    badge: "AI Voice & Audio Studio",
    title: "24kHz Neural Voice Cloning, Celebrity Presets & Video Dubbing",
    desc: "Generate studio-grade 24kHz WAV speech with Pakistani Cricket Legend (Babar Azam), Hindi/Urdu & global presets, clone any voice from a 5-second WAV/MP3/iPhone .m4a sample across 646 languages, dub videos with lip-timed voiceovers, and transcribe Voice Memos.",
    links: [
      { label: "Babar Azam AI Voice", href: "/tools/babar-azam-voice-generator" },
      { label: "AI Voice Cloning", href: "/tools/voice-cloning" },
      { label: "AI Video Dubbing", href: "/tools/video-dubbing" },
    ],
  },
  {
    icon: Film,
    badge: "Online Video Studio",
    title: "Frame-Accurate Video Trimming, Compression, Filters & Audio Mixing",
    desc: "Cut and trim MP4/MOV/WebM clips with lossless stream copy, shrink video sizes up to 80% for Discord and WhatsApp, extract 320kbps MP3 or 24kHz WAV audio, mix voiceovers, apply real-time LUT color grading, and record your screen without watermarks.",
    links: [
      { label: "Trim Video", href: "/tools/trim-video" },
      { label: "Compress Video", href: "/tools/compress-video" },
      { label: "Screen Recorder", href: "/tools/screen-recorder" },
    ],
  },
  {
    icon: Sparkles,
    badge: "Animated GIF Studio",
    title: "High-Framerate Video to GIF, Speed Control & Lossy LZW Compression",
    desc: "Convert MP4, WebM, and MOV clips into crystal-clear animated GIFs with adaptive 256-color palettes, custom FPS (up to 30 FPS), ping-pong boomerang loops, region cropping, text overlays, and up to 80% file size reduction.",
    links: [
      { label: "Video to GIF", href: "/tools/video-to-gif" },
      { label: "Compress GIF", href: "/tools/compress-gif" },
      { label: "Resize & Crop GIF", href: "/tools/gif-resizer" },
    ],
  },
  {
    icon: ImageIcon,
    badge: "Image & WebP Studio",
    title: "Interactive Split-Screen Image Compression & Exact-KB Targets",
    desc: "Compress JPG, PNG, and WebP photos up to 90% smaller with a real-time interactive before/after split-screen comparison slider, binary-search auto-fit to exact portal limits (20KB, 50KB, 100KB, 200KB), tiled watermarking, and multi-format conversion.",
    links: [
      { label: "Compress Image", href: "/tools/compress-image" },
      { label: "Image Resizer", href: "/tools/image-resizer" },
      { label: "Add Watermark", href: "/tools/add-watermark-to-image" },
    ],
  },
  {
    icon: FileText,
    badge: "Zero-Upload PDF Suite",
    title: "100% Client-Side PDF Merging, Splitting, Locking & Conversion",
    desc: "Merge multiple PDFs, split page ranges, compress large scans, convert Word/JPG/PNG to PDF, add custom watermarks, and lock or unlock encrypted PDF files entirely inside your browser's local memory.",
    links: [
      { label: "Merge PDF", href: "/tools/merge-pdf" },
      { label: "Compress PDF", href: "/tools/compress-pdf" },
      { label: "Word to PDF", href: "/tools/word-to-pdf" },
    ],
  },
  {
    icon: Calculator,
    badge: "Calculators & Dev Utilities",
    title: "Financial, Academic, Health & Color Engineering Calculators",
    desc: "Run instant FBR salary tax, EMI/loan, compound interest, GPA/CGPA, chronological age-in-days, BMI/BMR, and WCAG contrast & palette conversions with zero page reloads.",
    links: [
      { label: "Age Calculator", href: "/tools/age-calculator" },
      { label: "EMI Calculator", href: "/tools/emi-calculator" },
      { label: "Color Picker", href: "/tools/color-picker" },
    ],
  },
];

const ARCHITECTURE_COMPARISON = [
  {
    dimension: "File Privacy & Data Custody",
    legacy: "Uploads private PDFs, photos, and voice clips to third-party cloud queues with opaque retention policies.",
    swift: "Client-side WebAssembly, HTML5 Canvas, and Web Audio processing — files stay in local device RAM.",
  },
  {
    dimension: "Output Quality & Watermarks",
    legacy: "Stamps branding watermarks on exported videos/GIFs or locks 1080p/24kHz exports behind subscriptions.",
    swift: "100% watermark-free exports at full native resolution, 320kbps MP3, and 24kHz broadcast WAV.",
  },
  {
    dimension: "Account & Paywall Friction",
    legacy: "Forces email sign-up, credit card trials, or daily 2-file conversion caps before downloading.",
    swift: "Zero sign-ups, zero credit cards, and unlimited batch processing right from the browser.",
  },
  {
    dimension: "Processing Latency",
    legacy: "Slow upload/download round-trips and congested remote worker queues.",
    swift: "Instant hardware-accelerated execution starting the millisecond you drop a file.",
  },
];

export default function AboutPage() {
  return (
    <div className="page-shell">
      {/* Hero Section with Embedded Platform Documentary / Introduction Video */}
      <section className="card-premium rounded-2xl sm:rounded-3xl p-6 sm:p-10 lg:p-12 flex flex-col gap-8">
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-red-200/80 dark:border-red-900/60 bg-red-50/80 dark:bg-red-950/40 text-red-600 dark:text-red-400">
            <Sparkles className="h-4 w-4 shrink-0" />
            <span className="type-label !text-red-600 dark:!text-red-400">
              Platform Documentary &amp; Architecture
            </span>
          </div>

          <h1 className="font-heading text-3xl sm:text-5xl font-black tracking-tight text-zinc-950 dark:text-zinc-50 leading-tight text-balance">
            65+ Studio-Grade Web Utilities Engineered for{" "}
            <span className="heading-highlight">Speed &amp; Privacy</span>
          </h1>

          <p className="type-lead text-zinc-600 dark:text-zinc-300">
            TheSwiftTools replaces fragmented, ad-bloated online file converters with a unified suite of{" "}
            <strong className="font-semibold text-zinc-950 dark:text-zinc-100">
              AI Voice &amp; Video Dubbing, Frame-Accurate Video &amp; GIF Editors, Split-Screen Image Compressors, and Zero-Upload PDF Tools
            </strong>{" "}
            — completely free, watermark-free, and with zero account sign-ups.
          </p>
        </div>

        {/* Hero Documentary / Introduction Video Showcase */}
        <WalkthroughVideoPlayer id="about-video-tour" showCaptionBar />

        {/* Key Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
          <div className="p-4 sm:p-5 rounded-2xl bg-zinc-50/90 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80">
            <div className="font-heading text-2xl sm:text-3xl font-black text-red-600 dark:text-red-400 tabular-digits">
              65+
            </div>
            <div className="type-card-desc mt-1">Production Web Utilities</div>
          </div>
          <div className="p-4 sm:p-5 rounded-2xl bg-zinc-50/90 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80">
            <div className="font-heading text-2xl sm:text-3xl font-black text-zinc-950 dark:text-zinc-50 tabular-digits">
              24kHz
            </div>
            <div className="type-card-desc mt-1">Neural AI Voice &amp; Dubbing</div>
          </div>
          <div className="p-4 sm:p-5 rounded-2xl bg-zinc-50/90 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80">
            <div className="font-heading text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 tabular-digits">
              0 Bytes
            </div>
            <div className="type-card-desc mt-1">Cloud Upload for Local Tools</div>
          </div>
          <div className="p-4 sm:p-5 rounded-2xl bg-zinc-50/90 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80">
            <div className="font-heading text-2xl sm:text-3xl font-black text-zinc-950 dark:text-zinc-50 tabular-digits">
              100%
            </div>
            <div className="type-card-desc mt-1">Free &amp; Watermark-Free</div>
          </div>
        </div>
      </section>

      {/* Six Core Studios */}
      <section className="space-y-6">
        <div className="space-y-2">
          <span className="type-label text-red-600 dark:text-red-400">Complete Ecosystem</span>
          <h2 className="type-section-title">
            Six Specialized Studios Under One Roof
          </h2>
          <p className="type-lead max-w-3xl">
            Every tool on TheSwiftTools is purpose-built with dedicated controls, live interactive previews, and direct cross-tool handoffs.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {PLATFORM_STUDIOS.map((studio) => {
            const Icon = studio.icon;
            return (
              <div
                key={studio.badge}
                className="card-premium rounded-2xl sm:rounded-3xl p-6 sm:p-7 flex flex-col justify-between space-y-5 hover:border-red-500/35 dark:hover:border-red-500/35 hover:-translate-y-1 transition-all duration-300"
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400 border border-red-200/60 dark:border-red-900/50">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="type-label px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800/90 border border-zinc-200/70 dark:border-zinc-700/70">
                      {studio.badge}
                    </span>
                  </div>
                  <h3 className="type-card-title">{studio.title}</h3>
                  <p className="type-card-desc">{studio.desc}</p>
                </div>

                <div className="pt-3 border-t border-zinc-200/70 dark:border-zinc-800/70 flex flex-wrap gap-2">
                  {studio.links.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-xl bg-zinc-100/90 hover:bg-red-50 text-zinc-800 hover:text-red-600 dark:bg-zinc-800/70 dark:text-zinc-200 dark:hover:bg-red-950/40 dark:hover:text-red-400 transition-colors"
                    >
                      <span>{item.label}</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Architecture Comparison Table */}
      <section className="space-y-6">
        <div className="space-y-2">
          <span className="type-label text-red-600 dark:text-red-400">Why Creators Switch</span>
          <h2 className="type-section-title">
            How TheSwiftTools Compares to Legacy Converters
          </h2>
        </div>

        <div className="card-premium rounded-2xl sm:rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/90 dark:bg-zinc-900/80">
                  <th className="py-4 px-5 type-label">Capability</th>
                  <th className="py-4 px-5 type-label">Legacy Cloud Converters</th>
                  <th className="py-4 px-5 type-label !text-emerald-600 dark:!text-emerald-400">
                    TheSwiftTools Architecture
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
                {ARCHITECTURE_COMPARISON.map((row) => (
                  <tr key={row.dimension} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-900/40 transition-colors">
                    <td className="py-4 px-5 type-faq-q whitespace-nowrap">{row.dimension}</td>
                    <td className="py-4 px-5 type-card-desc">{row.legacy}</td>
                    <td className="py-4 px-5 type-card-desc !text-zinc-900 dark:!text-zinc-100 font-medium">
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>{row.swift}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Core Engineering Pillars */}
      <section className="space-y-6">
        <div className="space-y-2">
          <span className="type-label text-red-600 dark:text-red-400">Engineering Standards</span>
          <h2 className="type-section-title">
            Our Three Non-Negotiable Principles
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="card-premium rounded-2xl sm:rounded-3xl p-6 sm:p-7 space-y-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/60">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="type-card-title">Privacy by Architecture</h3>
            <p className="type-card-desc">
              PDFs, images, GIFs, and calculators execute directly inside your browser&apos;s sandboxed memory using WebAssembly, HTML5 Canvas, and Web Workers. Sensitive documents never sit on remote storage buckets.
            </p>
          </div>

          <div className="card-premium rounded-2xl sm:rounded-3xl p-6 sm:p-7 space-y-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400 border border-blue-200/60 dark:border-blue-800/60">
              <Cpu className="h-5 w-5" />
            </div>
            <h3 className="type-card-title">Precision Controls &amp; Verification</h3>
            <p className="type-card-desc">
              Whether you need an exact 50KB passport photo verified with our interactive split-screen slider or a -16 LUFS broadcast-normalized 24kHz WAV voiceover, every output gives you deterministic control.
            </p>
          </div>

          <div className="card-premium rounded-2xl sm:rounded-3xl p-6 sm:p-7 space-y-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/60">
              <HeartHandshake className="h-5 w-5" />
            </div>
            <h3 className="type-card-title">Zero Paywalls or Dark Patterns</h3>
            <p className="type-card-desc">
              We never let you spend five minutes configuring a video, GIF, or voiceover only to demand a subscription at download time. Every feature on TheSwiftTools is unlocked from second one.
            </p>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="card-premium rounded-2xl sm:rounded-3xl p-8 sm:p-10 flex flex-col lg:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-center lg:text-left max-w-2xl">
          <h2 className="type-section-title">
            Ready to Launch a Studio or Request a Custom Tool?
          </h2>
          <p className="type-body">
            Jump directly into our 65+ browser utilities or contact our engineering desk to suggest a new AI Voice preset or converter.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
          <Link
            href="/#explore"
            className="btn-brand-primary px-6 py-3.5 text-sm sm:text-base inline-flex items-center gap-2"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Explore All 65+ Tools</span>
          </Link>
          <Link
            href="/contact"
            className="px-6 py-3.5 rounded-2xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-100 transition-colors inline-flex items-center gap-2"
          >
            <span>Contact Engineering</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
