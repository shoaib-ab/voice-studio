import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Mic, Smartphone, Sparkles } from "lucide-react";
import { VoiceStudioToolEmbed } from "@/components/tools/voice-studio-embed";

export const metadata: Metadata = {
  title:
    "Free AI Voice Cloning Studio — Copy & Clone Any Voice Online (WAV, MP3, iPhone M4A) | TheSwiftTools",
  description:
    "How to copy someone's voice with AI or copy your own voice in 3 seconds: upload a WAV, MP3, or iPhone Voice Memo (.m4a) clip or record live across 646 languages.",
  keywords: [
    "copy voice",
    "can you copy my voice",
    "how to copy someone voice using ai",
    "how to copy someone's voice with ai",
    "ai voice cloning",
    "free voice cloner online",
    "zero shot voice cloning",
    "copy iphone voice memos to computer",
    "clone voice from iphone voice memo",
    "custom voice generator",
    "urdu ai voice cloning",
    "babar voice cloning studio",
  ],
  alternates: {
    canonical: "/tools/voice-cloning",
  },
  openGraph: {
    title: "Free AI Voice Cloning Studio — Copy & Clone Any Voice in Seconds",
    description:
      "Can you copy my voice with AI? Upload a 5–15s WAV, MP3, or iPhone Voice Memo (.m4a) to copy and clone any voice across 646 languages.",
    type: "website",
    url: "/tools/voice-cloning",
    siteName: "TheSwiftTools VoiceStudio",
  },
  twitter: {
    card: "summary_large_image",
    title: "Free AI Voice Cloning Studio — Copy Any Voice with AI",
    description:
      "Copy and clone any voice from audio upload, iPhone Voice Memos (.m4a), or microphone in seconds across 646 languages.",
  },
};

const VOICE_CLONING_FAQS = [
  {
    question: "Can you copy my voice or someone's voice using AI?",
    answer:
      "Yes! With zero-shot neural voice cloning, you only need a clean 5 to 15 second audio recording (WAV, MP3, or an iPhone .m4a Voice Memo). Upload the clip or record directly from your microphone, type any script, and the AI copies the speaker's exact timbre, pitch, and cadence in ~2.5 seconds.",
  },
  {
    question: "How to copy someone's voice with AI from an iPhone Voice Memo (.m4a)?",
    answer:
      "First, copy your iPhone Voice Memo (.m4a) to your computer via AirDrop, iCloud Drive, or email—or upload it directly from your phone browser. Click 'Upload Reference Audio' in the studio above, select the .m4a file, and our FFmpeg pipeline automatically converts it to a normalized 24kHz mono reference and clones the voice.",
  },
  {
    question: "How do I copy iPhone Voice Memos to a computer (PC or Mac) for voice cloning?",
    answer:
      "On iPhone, open the Voice Memos app, tap the recording, tap the three dots (...), and select 'Save to Files' (iCloud Drive) or 'Share' via Email/AirDrop to your Windows PC or Mac. You can then drop that .m4a file straight into our Voice Cloning Studio, Audio Transcriber (/tools/speech-to-text), or WAV/MP3 Converter (/tools/wav-to-mp3).",
  },
  {
    question: "Where can I find the dedicated Babar Azam AI Voice Generator?",
    answer:
      "We have a dedicated page exclusively for Babar Azam's pre-loaded 24kHz voice reference at /tools/babar-azam-voice-generator where you can generate Babar Azam voice clips in one click without uploading any files.",
  },
  {
    question: "What languages are supported when copying a voice with AI?",
    answer:
      "Our k2-fsa/OmniVoice zero-shot acoustic cloning engine supports over 646 languages, including English, Urdu (اردو), Hindi, Arabic, Spanish, French, German, Turkish, Chinese, and Japanese—even cross-lingually.",
  },
  {
    question: "Are my copied voice profiles saved permanently?",
    answer:
      "Yes! Every custom voice profile you save and every audio take you generate is automatically persisted to our connected Firebase Cloud Firestore database and accessible anytime under /tools/saved-voices.",
  },
];

const VOICE_CLONING_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "TheSwiftTools AI Voice Cloning & Copy Voice Studio",
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Web, Windows PC, macOS, iOS, Android",
      description:
        "Free online zero-shot AI voice cloning studio. Copy your voice or clone any voice from a 5–15 second WAV, MP3, or iPhone .M4A Voice Memo across 646 languages.",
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
        "Copy & Clone Any Voice from WAV, MP3, iPhone Voice Memos (.M4A), or Microphone",
        "646 Supported Languages (English, Urdu, Hindi, Arabic, and more)",
        "Fast GPU Inference (~2.5 seconds)",
        "Speech Speed, CFG Guidance, and Diffusion Step Controls",
        "Permanent Firebase Cloud Firestore Voice Profile Storage",
      ],
    },
    {
      "@type": "HowTo",
      name: "How to Copy Someone's Voice Using AI Online",
      description:
        "Step-by-step guide to copying your voice or cloning a voice from an iPhone Voice Memo (.m4a), MP3, or WAV file using AI.",
      step: [
        {
          "@type": "HowToStep",
          position: 1,
          name: "Upload Audio or iPhone Voice Memo (.m4a)",
          text: "Upload a clean 5–15 second WAV, MP3, or iPhone Voice Memo (.m4a) clip, or record directly using your microphone.",
        },
        {
          "@type": "HowToStep",
          position: 2,
          name: "Enter Script & Choose Language",
          text: "Type the text you want spoken in any of 646 languages and optionally adjust speed and guidance.",
        },
        {
          "@type": "HowToStep",
          position: 3,
          name: "Generate & Download Cloned Audio",
          text: "Click Synthesize to generate realistic speech in the copied voice and download 24kHz WAV or MP3.",
        },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: VOICE_CLONING_FAQS.map((item) => ({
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
          name: "AI Voice Cloning Studio",
          item: "/tools/voice-cloning",
        },
      ],
    },
  ],
};

export default function VoiceCloningPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(VOICE_CLONING_JSON_LD),
        }}
      />

      <VoiceStudioToolEmbed
        kind="voice-cloning"
        titlePrefix="Custom AI Voice Cloning"
        titleHighlight="& Copy Voice Studio"
        description="Copy your voice or clone any voice from a 5–15 second audio file (WAV, MP3, or iPhone .M4A Voice Memo) or live microphone recording across 646 languages."
        announcement={
          <Link
            href="/tools/babar-azam-voice-generator"
            className="group inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-50/90 dark:bg-emerald-950/60 border border-emerald-200/90 dark:border-emerald-800 hover:border-emerald-500 text-xs text-zinc-800 dark:text-zinc-200 transition-all shadow-2xs cursor-pointer"
          >
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-bold text-emerald-700 dark:text-emerald-400">Featured Preset</span>
            <span className="text-zinc-300 dark:text-zinc-700">·</span>
            <span>Looking for Babar Azam AI Voice?</span>
            <span className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
              Open Generator <ArrowRight className="h-3 w-3 inline" />
            </span>
          </Link>
        }
      />

      {/* Dedicated SEO Content & FAQ Section for Custom Voice Cloning & Copy Voice */}
      <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-12">
        {/* Dedicated Babar Azam Model Showcase Callout */}
        <div className="rounded-3xl border border-indigo-200/80 dark:border-indigo-800/80 bg-gradient-to-r from-indigo-50/90 via-purple-50/80 to-emerald-50/80 dark:from-indigo-950/50 dark:via-purple-950/40 dark:to-emerald-950/40 p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-4">
            <span className="h-12 w-12 rounded-2xl bg-emerald-600 text-white font-extrabold text-sm flex items-center justify-center shrink-0 shadow-xs">
              BA
            </span>
            <div>
              <p className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100">
                Looking for the dedicated Babar Azam AI Voice Generator?
              </p>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
                Babar Azam&apos;s 24kHz clean studio reference is pre-loaded on its own dedicated
                page for instant 1-click Urdu &amp; English generation.
              </p>
            </div>
          </div>
          <Link
            href="/tools/babar-azam-voice-generator"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 hover:bg-indigo-600 dark:bg-white dark:hover:bg-indigo-400 text-white dark:text-zinc-950 text-xs sm:text-sm font-extrabold transition-colors shadow-xs"
          >
            <Sparkles className="h-4 w-4" />
            <span>Open Babar Azam Voice Generator</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-3 shadow-2xs">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <Mic className="h-4 w-4" />
              <span>Step 01 • Reference Audio</span>
            </div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              Upload WAV, MP3, or iPhone Voice Memo (.M4A)
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Provide a clean 5 to 15 second voice clip with minimal background noise. Our server
              automatically normalizes and trims iPhone .M4A Voice Memos to 24kHz mono WAV.
            </p>
          </div>

          <div className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-3 shadow-2xs">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              <Sparkles className="h-4 w-4" />
              <span>Step 02 • Multilingual Script</span>
            </div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              Copy Voice Cadence Across 646 Languages
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Synthesize speech in English, Urdu (اردو), Hindi, Arabic, Spanish, French, or cross-lingually
              keep the speaker&apos;s timbre while speaking a new language.
            </p>
          </div>

          <div className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-3 shadow-2xs">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-purple-600 dark:text-purple-400">
              <Check className="h-4 w-4" />
              <span>Step 03 • Cloud Persistence</span>
            </div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              Export 24kHz WAV &amp; Save to DB
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              All generated takes and custom voice profiles are saved automatically to Firebase
              Cloud Firestore so your copied voices are always ready.
            </p>
          </div>
        </div>

        {/* Dedicated Guide: How to Copy Someone's Voice with AI & Use iPhone Voice Memos */}
        <div className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-red-600 dark:text-red-400">
                <Smartphone className="h-4 w-4" />
                iPhone Voice Memos (.M4A) &amp; PC / Mac Workflow
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-zinc-950 dark:text-zinc-50">
                How to Copy Voice Memos from iPhone to Computer &amp; Clone Voices with AI
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/tools/speech-to-text"
                className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-bold text-zinc-800 dark:text-zinc-200 hover:border-red-500 transition-colors"
              >
                Copy Transcript from Voice Memos →
              </Link>
              <Link
                href="/tools/wav-to-mp3"
                className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-bold text-zinc-800 dark:text-zinc-200 hover:border-red-500 transition-colors"
              >
                Convert iPhone .M4A to MP3/WAV →
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm text-zinc-600 dark:text-zinc-400">
            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/60 dark:border-zinc-800 space-y-1.5">
              <h3 className="font-bold text-zinc-900 dark:text-zinc-100">
                1. Copy iPhone Voice Memos to PC or Mac
              </h3>
              <p className="text-xs leading-relaxed">
                Open the iPhone Voice Memos app, tap your recording, tap <strong>Share (...)</strong>, and choose <strong>Save to Files (iCloud Drive)</strong>, <strong>AirDrop</strong> (to Mac), or <strong>Mail / Google Drive</strong> (to Windows PC). Your recording saves as a high-quality <code>.m4a</code> file.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/60 dark:border-zinc-800 space-y-1.5">
              <h3 className="font-bold text-zinc-900 dark:text-zinc-100">
                2. Copy Voice with AI (Zero-Shot Clone)
              </h3>
              <p className="text-xs leading-relaxed">
                Upload your <code>.m4a</code> memo directly into the Voice Cloning Studio above. Our acoustic encoder extracts the speaker&apos;s vocal print so you can synthesize new sentences in that exact voice.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/60 dark:border-zinc-800 space-y-1.5">
              <h3 className="font-bold text-zinc-900 dark:text-zinc-100">
                3. Copy Transcript or Convert to MP3
              </h3>
              <p className="text-xs leading-relaxed">
                Need the written text or a standard MP3? Use our <Link href="/tools/speech-to-text" className="text-red-600 dark:text-red-400 underline font-semibold">Audio to Text Transcriber</Link> to copy the transcript in one click, or <Link href="/tools/wav-to-mp3" className="text-red-600 dark:text-red-400 underline font-semibold">WAV/MP3 Audio Studio</Link> to convert <code>.m4a</code> to 320kbps MP3.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-6 sm:p-8 space-y-6">
          <h2 className="text-xl sm:text-2xl font-bold text-zinc-950 dark:text-zinc-50">
            Frequently Asked Questions — Copy Voice with AI &amp; Voice Cloning Studio
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {VOICE_CLONING_FAQS.map((faq) => (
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
