"use client";

import Link from "next/link";
import { BrandLogo } from "@/components/ui/brand-logo";
import {
  Shield,
  Sparkles,
  Lock,
  Cpu,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <div className="relative z-40 w-full">
      {/* Top Value / Trust Highlights Strip (Zero lines, clean grid above footer) */}
      <div className="page-container pt-4 pb-10 sm:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 grid-gap">
          {/* Card 1: Privacy */}
          <div className="group relative card-pad rounded-2xl sm:rounded-3xl bg-gradient-to-b from-white via-white to-zinc-50/80 dark:from-zinc-900/95 dark:via-zinc-900/90 dark:to-zinc-950/95 border border-zinc-200/80 dark:border-zinc-800/80 shadow-lg shadow-zinc-200/40 dark:shadow-black/50 hover:border-red-500/30 dark:hover:border-red-500/30 hover:shadow-2xl hover:shadow-zinc-300/50 dark:hover:shadow-black/70 hover:-translate-y-1 transition-all duration-300">
            <div className="h-11 w-11 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-center shrink-0 text-zinc-800 dark:text-zinc-200 group-hover:bg-red-50 dark:group-hover:bg-red-950/40 group-hover:text-red-600 dark:group-hover:text-red-400 group-hover:border-red-200/80 dark:group-hover:border-red-900/60 transition-all duration-200 mb-4">
              <Shield className="h-5 w-5" />
            </div>
            <h4 className="text-base font-bold text-zinc-950 dark:text-zinc-50 tracking-tight mb-2 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
              100% In-Browser Privacy
            </h4>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed font-normal">
              Zero files uploaded to any server. All processing runs entirely inside local device RAM.
            </p>
          </div>

          {/* Card 2: Client Execution */}
          <div className="group relative card-pad rounded-2xl sm:rounded-3xl bg-gradient-to-b from-white via-white to-zinc-50/80 dark:from-zinc-900/95 dark:via-zinc-900/90 dark:to-zinc-950/95 border border-zinc-200/80 dark:border-zinc-800/80 shadow-lg shadow-zinc-200/40 dark:shadow-black/50 hover:border-red-500/30 dark:hover:border-red-500/30 hover:shadow-2xl hover:shadow-zinc-300/50 dark:hover:shadow-black/70 hover:-translate-y-1 transition-all duration-300">
            <div className="h-11 w-11 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-center shrink-0 text-zinc-800 dark:text-zinc-200 group-hover:bg-red-50 dark:group-hover:bg-red-950/40 group-hover:text-red-600 dark:group-hover:text-red-400 group-hover:border-red-200/80 dark:group-hover:border-red-900/60 transition-all duration-200 mb-4">
              <Cpu className="h-5 w-5" />
            </div>
            <h4 className="text-base font-bold text-zinc-950 dark:text-zinc-50 tracking-tight mb-2 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
              Instant Client Execution
            </h4>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed font-normal">
              Wasm &amp; HTML5 Canvas engine eliminates file upload waits and server queues.
            </p>
          </div>

          {/* Card 3: Free & Unrestricted */}
          <div className="group relative card-pad rounded-2xl sm:rounded-3xl bg-gradient-to-b from-white via-white to-zinc-50/80 dark:from-zinc-900/95 dark:via-zinc-900/90 dark:to-zinc-950/95 border border-zinc-200/80 dark:border-zinc-800/80 shadow-lg shadow-zinc-200/40 dark:shadow-black/50 hover:border-red-500/30 dark:hover:border-red-500/30 hover:shadow-2xl hover:shadow-zinc-300/50 dark:hover:shadow-black/70 hover:-translate-y-1 transition-all duration-300">
            <div className="h-11 w-11 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-center shrink-0 text-zinc-800 dark:text-zinc-200 group-hover:bg-red-50 dark:group-hover:bg-red-950/40 group-hover:text-red-600 dark:group-hover:text-red-400 group-hover:border-red-200/80 dark:group-hover:border-red-900/60 transition-all duration-200 mb-4">
              <Sparkles className="h-5 w-5" />
            </div>
            <h4 className="text-base font-bold text-zinc-950 dark:text-zinc-50 tracking-tight mb-2 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
              Free &amp; Unrestricted
            </h4>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed font-normal">
              No subscriptions, registration walls, watermarks, or artificial restrictions.
            </p>
          </div>

          {/* Card 4: Zero Tracking */}
          <div className="group relative card-pad rounded-2xl sm:rounded-3xl bg-gradient-to-b from-white via-white to-zinc-50/80 dark:from-zinc-900/95 dark:via-zinc-900/90 dark:to-zinc-950/95 border border-zinc-200/80 dark:border-zinc-800/80 shadow-lg shadow-zinc-200/40 dark:shadow-black/50 hover:border-red-500/30 dark:hover:border-red-500/30 hover:shadow-2xl hover:shadow-zinc-300/50 dark:hover:shadow-black/70 hover:-translate-y-1 transition-all duration-300">
            <div className="h-11 w-11 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-center shrink-0 text-zinc-800 dark:text-zinc-200 group-hover:bg-red-50 dark:group-hover:bg-red-950/40 group-hover:text-red-600 dark:group-hover:text-red-400 group-hover:border-red-200/80 dark:group-hover:border-red-900/60 transition-all duration-200 mb-4">
              <Lock className="h-5 w-5" />
            </div>
            <h4 className="text-base font-bold text-zinc-950 dark:text-zinc-50 tracking-tight mb-2 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
              Zero Data Tracking
            </h4>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed font-normal">
              Compliant with strict corporate privacy. No analytics cookies or ad telemetry.
            </p>
          </div>
        </div>
      </div>

      {/* Floating Island Footer Section (Max-width, White/Red gradient, Box shadow, Bottom spacing) */}
      <footer className="page-container pb-10 sm:pb-16 text-zinc-600 dark:text-zinc-400">
        <div className="rounded-3xl sm:rounded-[2rem] border border-red-100/90 dark:border-zinc-800 bg-gradient-to-b from-white via-white to-red-50/35 dark:from-zinc-900/95 dark:via-zinc-900/95 dark:to-red-950/20 shadow-xl shadow-zinc-200/50 dark:shadow-black/50 p-6 sm:p-12 lg:p-14">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-10 sm:gap-12">
            {/* Brand & Security Column */}
            <div className="lg:col-span-2 space-y-5">
              <Link
                href="/"
                className="flex items-center gap-2.5 text-zinc-950 dark:text-zinc-50 group w-fit"
              >
                <BrandLogo size={36} />
                <span className="font-extrabold text-xl tracking-tight text-zinc-950 dark:text-zinc-50 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                  TheSwiftTools
                </span>
              </Link>

              <p className="text-base text-zinc-600 dark:text-zinc-400 max-w-md leading-relaxed font-normal">
                High-performance in-browser utility suite engineered for developers, designers, and students. Every tool runs 100% locally in your browser memory for peak speed and privacy.
              </p>

              {/* Live Operational Status (Clean, subtle, non-AI styling) */}
              <div className="flex items-center gap-2.5 pt-1">
                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold bg-zinc-100 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 border border-zinc-200/80 dark:border-zinc-700/80">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  60+ Tools Operational &bull; 100% Client-Side
                </span>
              </div>
            </div>

            {/* Footer Section Links: 2 Columns on smaller screens, 3 Columns on tablet & desktop */}
            <div className="lg:col-span-3 grid grid-cols-2 sm:grid-cols-3 gap-8 sm:gap-10">
              {/* GIF & Video Studio */}
              <div className="space-y-4">
                <h3 className="font-bold text-zinc-950 dark:text-zinc-100 text-sm uppercase tracking-wider">
                  GIF &amp; Video Tools
                </h3>
                <ul className="space-y-2.5 text-sm sm:text-[15px]">
                  {[
                    { name: "MP4 Video to GIF", href: "/tools/video-to-gif" },
                    { name: "Animated GIF Maker", href: "/tools/gif-maker" },
                    { name: "GIF to MP4 Converter", href: "/tools/gif-to-mp4" },
                    { name: "Optimize & Compress GIF", href: "/tools/compress-gif" },
                    { name: "Resize Animated GIF", href: "/tools/gif-resizer" },
                    { name: "Split GIF to Frames", href: "/tools/gif-splitter" },
                    { name: "WebP to GIF Converter", href: "/tools/webp-to-gif" },
                    { name: "AI Video Dubbing", href: "/tools/video-dubbing" },
                  ].map((tool) => (
                    <li key={tool.href}>
                      <Link
                        href={tool.href}
                        className="font-medium text-zinc-600 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                      >
                        {tool.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* PDF & Image Studio */}
              <div className="space-y-4">
                <h3 className="font-bold text-zinc-950 dark:text-zinc-100 text-sm uppercase tracking-wider">
                  PDF &amp; Image Studio
                </h3>
                <ul className="space-y-2.5 text-sm sm:text-[15px]">
                  {[
                    { name: "Merge PDF", href: "/tools/merge-pdf" },
                    { name: "Split PDF", href: "/tools/split-pdf" },
                    { name: "Compress PDF", href: "/tools/compress-pdf" },
                    { name: "Word to PDF", href: "/tools/word-to-pdf" },
                    { name: "Compress Image", href: "/tools/compress-image" },
                    { name: "Passport Photo Maker", href: "/tools/passport-photo-maker" },
                    { name: "Image Resizer", href: "/tools/image-resizer" },
                    { name: "Color Picker", href: "/tools/color-picker" },
                  ].map((tool) => (
                    <li key={tool.href}>
                      <Link
                        href={tool.href}
                        className="font-medium text-zinc-600 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                      >
                        {tool.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Voice AI, Calculators & Trust */}
              <div className="col-span-2 sm:col-span-1 space-y-4">
                <h3 className="font-bold text-zinc-950 dark:text-zinc-100 text-sm uppercase tracking-wider">
                  AI Voice &amp; Calculators
                </h3>
                <ul className="grid grid-cols-2 sm:grid-cols-1 gap-x-6 gap-y-2.5 sm:space-y-2.5 sm:gap-y-0 text-sm sm:text-[15px]">
                  {[
                    { name: "Babar Azam AI Voice", href: "/tools/babar-azam-voice-generator" },
                    { name: "Voice Cloning Studio", href: "/tools/voice-cloning" },
                    { name: "Salary Tax (FBR)", href: "/tools/salary-tax-calculator" },
                    { name: "EMI Loan Calculator", href: "/tools/emi-calculator" },
                    { name: "QR Code Generator", href: "/tools/qr-code-generator" },
                    { name: "About Us & Video Tour", href: "/about" },
                    { name: "Contact & Support", href: "/contact" },
                    { name: "Zero-Storage Policy", href: "/privacy" },
                  ].map((tool) => (
                    <li key={tool.href}>
                      <Link
                        href={tool.href}
                        className="font-medium text-zinc-600 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                      >
                        {tool.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="mt-12 sm:mt-16 pt-8 border-t border-red-100/80 dark:border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-zinc-500 dark:text-zinc-400 text-center sm:text-left">
            <div>
              &copy; {currentYear} TheSwiftTools. Client-side local execution without tracking cookies.
            </div>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 sm:gap-6 font-medium">
              <Link
                href="/about"
                className="hover:text-red-600 dark:hover:text-red-400 transition-colors"
              >
                About Us
              </Link>
              <Link
                href="/contact"
                className="hover:text-red-600 dark:hover:text-red-400 transition-colors"
              >
                Contact Support
              </Link>
              <Link
                href="/privacy"
                className="hover:text-red-600 dark:hover:text-red-400 transition-colors"
              >
                Privacy Policy
              </Link>
              <Link
                href="/terms"
                className="hover:text-red-600 dark:hover:text-red-400 transition-colors"
              >
                Terms of Use
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
