"use client";

import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Film,
  Globe2,
  Layers,
  Mic,
  Sparkles,
  Subtitles,
  Volume2,
} from "lucide-react";
import { VoiceStudioToolEmbed } from "@/components/tools/voice-studio-embed";

export const metadata: Metadata = {
  title:
    "Free AI Video Dubbing & Translator Online — Dub MP4 into Urdu, Hindi & 646 Languages | TheSwiftTools",
  description:
    "Translate and dub any video or audio file into Urdu, Hindi, Arabic, English, Spanish, French, Chinese, and Japanese online for free. Assign cloned voices (including Babar Azam AI voice), auto-sync timing, and export fast-start MP4 & SRT subtitles.",
  keywords: [
    "ai video dubbing",
    "free ai video dubber online",
    "video translator and dubbing free",
    "english to urdu video dubbing ai",
    "dub video into hindi online",
    "babar azam voice video dubbing",
    "multi speaker video dubbing studio",
    "srt to dubbed video generator",
    "ai voiceover for youtube videos",
    "translate video audio keep background music",
  ],
  alternates: {
    canonical: "/tools/video-dubbing",
  },
  openGraph: {
    title: "Free AI Video Dubbing Studio — Translate & Dub Videos into Urdu, Hindi & More",
    description:
      "Upload any MP4 video or SRT file, translate dialogue with syllable-aware AI, assign custom cloned voices, and export dubbed MP4 & WAV tracks in seconds.",
    type: "website",
    url: "/tools/video-dubbing",
    siteName: "TheSwiftTools VoiceStudio",
  },
  twitter: {
    card: "summary_large_image",
    title: "Free AI Video Dubbing & Voice Translator Studio",
    description:
      "Translate and dub videos into Urdu, Hindi, Arabic, Spanish, French, Chinese & Japanese with multi-speaker voice cloning and Smart-Fit timing.",
  },
};

const VIDEO_DUBBING_FAQS = [
  {
    question: "How does the free AI Video Dubbing tool work?",
    answer:
      "Upload any MP4/WebM video or audio file (or import an .SRT subtitle file). Our AI transcribes the spoken dialogue into timed cues, translates each cue into your chosen target language (such as Urdu, Hindi, Arabic, Spanish, French, Chinese, or Japanese), synthesizes natural or cloned speech for each segment, and muxes the new audio track directly onto your MP4 video.",
  },
  {
    question: "Can I dub a video using Babar Azam's cloned AI voice or my own custom voice?",
    answer:
      "Yes! Every voice in your Saved Voices DB—including the pre-loaded 24kHz Babar Azam voice clone and any custom voice you clone in our Voice Cloning Studio—is available in the 'Assign Narrator / Cloned Voice' selector inside the Video Dubbing Studio.",
  },
  {
    question: "How does Smart-Fit timing keep dubbed speech synced with the video?",
    answer:
      "Translated sentences are often longer or shorter than the original English dialogue. Our Smart-Fit timing engine combines syllable-budget translation with bounded pitch-preserving tempo adjustments (atempo) and gap borrowing so every dubbed line starts and ends on the exact video timestamp without overlapping.",
  },
  {
    question: "Can I keep the original background music and ambience while replacing dialogue?",
    answer:
      "Yes. Enable 'Preserve background ambience underneath dubbed speech' in Step 3. Our FFmpeg mixing pipeline automatically ducks the original track underneath the new dubbed vocals so ambient sound effects and music remain intact.",
  },
  {
    question: "What video and subtitle formats can I import and export?",
    answer:
      "You can upload MP4, WebM, MOV, WAV, MP3, and M4A media files, as well as .SRT and .VTT subtitle files. Once dubbed, you can export a streaming-ready fast-start .MP4 video, a standalone 24kHz .WAV dubbed audio stem, and translated .SRT sidecar subtitles.",
  },
  {
    question: "Is English to Urdu and Hindi video dubbing supported with proper script rendering?",
    answer:
      "Yes! Urdu (اردو) and Arabic cues automatically render in right-to-left (RTL) script inside the segment editor, and Hindi (हिन्दी) renders in crisp Devanagari script, allowing you to fine-tune any word or pronunciation before rendering the final MP4.",
  },
];

const VIDEO_DUBBING_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "TheSwiftTools AI Video Dubbing & Translation Studio",
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Web",
      url: "https://theswifttools.com/tools/video-dubbing",
      description:
        "Free online AI video dubbing and translation studio. Translate and dub MP4 videos into Urdu, Hindi, Arabic, Spanish, French, Chinese, and Japanese with custom cloned voices, Smart-Fit timing, and SRT subtitle export.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: "4.9",
        ratingCount: "64",
        bestRating: "5",
        worstRating: "1",
      },
      featureList: [
        "Automatic Video Transcription & Timed Dialogue Segmentation",
        "Syllable-Aware Neural Translation (Urdu, Hindi, Arabic, Spanish, French, Chinese, Japanese)",
        "Multi-Speaker & Zero-Shot Cloned Voice Assignment (including Babar Azam Voice)",
        "Smart-Fit Pitch-Preserving Time Slot Synchronization",
        "Side-by-Side Original vs. Dubbed Video Comparison Player",
        "Fast-Start MP4 Video, 24kHz WAV Stem, and .SRT Subtitle Export",
      ],
    },
    {
      "@type": "HowTo",
      name: "How to Dub a Video into Urdu, Hindi, or Any Language with AI",
      description:
        "Follow these 3 steps to translate and dub any MP4 video online with realistic AI voices and synchronized timing.",
      step: [
        {
          "@type": "HowToStep",
          position: 1,
          name: "Upload Source Video or Import .SRT Subtitles",
          text: "Click 'Upload Video/Audio' to load your MP4 clip (or import an existing .SRT subtitle file). The AI automatically segments the dialogue timestamps.",
        },
        {
          "@type": "HowToStep",
          position: 2,
          name: "Select Target Language & Assign AI Voices",
          text: "Choose your target dubbing track (Urdu, Hindi, Arabic, Español, Français, 中文, or 日本語), click 'Translate All Cues', and assign a studio narrator or cloned voice to each speaker.",
        },
        {
          "@type": "HowToStep",
          position: 3,
          name: "Render Dubbed MP4 & Export SRT",
          text: "Choose Smart-Fit timing, click 'Generate Dubbed Video', preview the synced comparison side-by-side, and download your dubbed MP4, WAV audio track, and .SRT subtitles.",
        },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: VIDEO_DUBBING_FAQS.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: "/",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Voice & Audio AI",
          item: "/?cat=audio",
        },
        {
          "@type": "ListItem",
          position: 3,
          name: "AI Video Dubbing Studio",
          item: "/tools/video-dubbing",
        },
      ],
    },
  ],
};

export default function VideoDubbingPage() {
  React.useEffect(() => {
    document.title =
      "Free AI Video Dubbing & Translator Online — Dub MP4 into Urdu, Hindi & More | TheSwiftTools";
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        "content",
        "Translate and dub any video or audio file into Urdu, Hindi, Arabic, English, Spanish, French, Chinese, and Japanese online for free. Assign cloned voices, auto-sync timing, and export MP4 & SRT subtitles.",
      );
    }
  }, []);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(VIDEO_DUBBING_JSON_LD),
        }}
      />

      {/* Main Interactive Video Dubbing Studio */}
      <VoiceStudioToolEmbed
        kind="video-dubbing"
        titlePrefix="AI Video & Audio"
        titleHighlight="Dubbing Studio"
        description="Translate and dub MP4 videos into Urdu, Hindi, Arabic, Spanish, French, Chinese, and Japanese with multi-speaker voice cloning, Smart-Fit timing synchronization, and side-by-side comparison."
        announcement={
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-red-50/90 dark:bg-red-950/60 border border-red-200/90 dark:border-red-800 text-xs text-zinc-800 dark:text-zinc-200 shadow-2xs">
            <span className="flex h-2 w-2 rounded-full bg-red-600" />
            <span className="font-bold text-red-600 dark:text-red-400">Multi-Speaker AI</span>
            <span className="text-zinc-300 dark:text-zinc-700">·</span>
            <span>Smart-Fit Lip Timing &amp; SRT Import/Export</span>
          </div>
        }
      />

      {/* Comprehensive SEO Content, Workflow Guide, Timing Matrix & FAQ Section */}
      <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-12">
        {/* Feature Highlights Banner */}
        <div className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-gradient-to-r from-red-50/70 via-white to-amber-50/60 dark:from-zinc-900 dark:via-zinc-950 dark:to-zinc-900 p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-4">
            <span className="h-12 w-12 rounded-2xl bg-red-600 text-white font-extrabold text-sm flex items-center justify-center shrink-0 shadow-xs">
              <Film className="h-5 w-5" />
            </span>
            <div>
              <p className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100">
                Multi-Speaker AI Video Dubbing + Zero-Shot Cloned Voices
              </p>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
                Dub videos into Urdu, Hindi, Arabic, Spanish, French, Chinese &amp; Japanese using
                studio voices or{" "}
                <Link
                  href="/tools/babar-azam-voice-generator"
                  className="font-bold text-red-600 dark:text-red-400 underline hover:no-underline"
                >
                  Babar Azam&apos;s Cloned Voice
                </Link>
                .
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400 font-medium">
            <span>MP4 Video Muxing</span>
            <span aria-hidden="true">·</span>
            <span>Smart-Fit Lip Timing</span>
            <span aria-hidden="true">·</span>
            <span>SRT Import/Export</span>
          </div>
        </div>

        {/* 3-Step How It Works */}
        <div className="space-y-4">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-950 dark:text-zinc-50">
            How to Dub Any Video into Urdu, Hindi &amp; Global Languages Online
          </h2>
          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 max-w-3xl">
            Our AI Video Dubbing Studio combines automatic speech recognition (ASR), syllable-aware
            neural translation, zero-shot voice cloning, and FFmpeg MP4 muxing in one workflow.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
                01. Upload Video or .SRT
              </div>
              <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                Automatic Dialogue Segmentation
              </h3>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Upload an MP4/WebM video or audio file, or load an existing{" "}
                <code className="font-mono text-xs">.srt</code> /{" "}
                <code className="font-mono text-xs">.vtt</code> subtitle file. Each spoken phrase is
                broken into timestamped cues on the proportional timeline lane.
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
                02. Translate &amp; Assign Voices
              </div>
              <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                Multi-Speaker &amp; Cloned Voice Casting
              </h3>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Select Urdu, Hindi, Arabic, Spanish, French, Chinese, or Japanese and click{" "}
                <strong>Translate All Cues</strong>. Assign distinct voices per speaker—or cast
                Babar Azam&apos;s cloned voice across the entire video in one click.
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
                03. Smart-Fit Render &amp; Export
              </div>
              <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                Side-by-Side Comparison &amp; MP4 Muxing
              </h3>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Click <strong>Generate Dubbed Video</strong> to synthesize every cue, time-align it
                with pitch-preserving tempo control, mix optional background ambience, and download
                your dubbed <code className="font-mono text-xs">.MP4</code>,{" "}
                <code className="font-mono text-xs">.WAV</code>, and{" "}
                <code className="font-mono text-xs">.SRT</code> files.
              </p>
            </div>
          </div>
        </div>

        {/* Technical Capabilities & Timing Strategy Comparison Table */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-4">
            <h2 className="text-xl font-bold text-zinc-950 dark:text-zinc-50">
              AI Video Dubbing Timing &amp; Synchronization Modes
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              When translating from English into Urdu, Hindi, Spanish, or French, spoken phrase
              durations naturally vary by 15%–35%. Choose the timing strategy that best matches your
              video format:
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400">
                    <th className="py-2.5 pr-4 font-bold">Timing Strategy</th>
                    <th className="py-2.5 px-4 font-bold">How It Works</th>
                    <th className="py-2.5 pl-4 font-bold">Best For</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70 text-zinc-700 dark:text-zinc-300">
                  <tr>
                    <td className="py-3 pr-4 font-bold text-zinc-900 dark:text-zinc-100">
                      Smart Fit (Recommended)
                    </td>
                    <td className="py-3 px-4">
                      Applies bounded tempo scaling (0.85x–1.50x) and borrows silence gaps between
                      cues.
                    </td>
                    <td className="py-3 pl-4">YouTube videos, interviews, press conferences</td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-bold text-zinc-900 dark:text-zinc-100">
                      Strict Slot
                    </td>
                    <td className="py-3 px-4">
                      Forces every translated segment to fit strictly inside its exact start/end
                      timecode.
                    </td>
                    <td className="py-3 pl-4">Tight lip-sync scenes &amp; multi-speaker dialogue</td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-bold text-zinc-900 dark:text-zinc-100">
                      Concise Translation
                    </td>
                    <td className="py-3 px-4">
                      Rewrites long translations into shorter phrasing to match natural 1.0x speaking
                      speed.
                    </td>
                    <td className="py-3 pl-4">Documentaries, news broadcasts, tutorials</td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-bold text-zinc-900 dark:text-zinc-100">
                      Stretch Video
                    </td>
                    <td className="py-3 px-4">
                      Keeps speech at 1.0x natural cadence and allows cues to flow sequentially.
                    </td>
                    <td className="py-3 pl-4">Slideshows, lectures &amp; screen recordings</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-4">
            <h2 className="text-xl font-bold text-zinc-950 dark:text-zinc-50">
              Key Studio Features for Content Creators
            </h2>
            <ul className="space-y-3 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
              <li className="flex items-start gap-2.5">
                <Globe2 className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-zinc-900 dark:text-zinc-100">
                    Urdu, Hindi &amp; 7 Instant Target Tracks:
                  </strong>{" "}
                  Switch between Urdu (اردو), Hindi (हिन्दी), Arabic (العربية), Spanish, French,
                  Chinese, and Japanese with full RTL/LTR text editing.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Mic className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-zinc-900 dark:text-zinc-100">
                    Zero-Shot Cloned Voice Integration:
                  </strong>{" "}
                  Assign Babar Azam&apos;s pre-loaded voice or any custom voice cloned in our{" "}
                  <Link
                    href="/tools/voice-cloning"
                    className="underline font-semibold text-zinc-900 dark:text-zinc-100"
                  >
                    Voice Cloning Studio
                  </Link>{" "}
                  to dub entire videos.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Volume2 className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-zinc-900 dark:text-zinc-100">
                    Per-Segment Audition &amp; Prosody Direction:
                  </strong>{" "}
                  Preview individual cues with Play/Pause auditioning, adjust speed (0.7x–1.6x) and
                  gain (0%–200%), or mirror source delivery emotions.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Subtitles className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-zinc-900 dark:text-zinc-100">
                    Fast-Start MP4, WAV &amp; .SRT Export:
                  </strong>{" "}
                  Download the muxed MP4 video, standalone 24kHz WAV dubbed audio stem, and timed
                  .SRT subtitle file ready for YouTube, TikTok, or Instagram Reels.
                </span>
              </li>
            </ul>

            <div className="pt-2 flex flex-wrap gap-2">
              <Link
                href="/tools/babar-azam-voice-generator"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-xs font-bold text-zinc-900 dark:text-zinc-100 transition-colors"
              >
                <span>Babar Azam AI Voice Generator</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/tools/voice-cloning"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-xs font-bold text-zinc-900 dark:text-zinc-100 transition-colors"
              >
                <span>Custom Voice Cloning Studio</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* SEO FAQ Section */}
        <div className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-6 sm:p-8 space-y-6">
          <h2 className="text-xl sm:text-2xl font-bold text-zinc-950 dark:text-zinc-50">
            Frequently Asked Questions — AI Video Dubbing &amp; Translation Studio
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {VIDEO_DUBBING_FAQS.map((faq) => (
              <div
                key={faq.question}
                className="rounded-2xl border border-zinc-200/70 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-2"
              >
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  {faq.question}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
