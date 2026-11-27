import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Mic, Sparkles } from "lucide-react";
import { VoiceStudioToolEmbed } from "@/components/tools/voice-studio-embed";

export const metadata: Metadata = {
  title:
    "Free AI Voice Cloning Studio — Clone Any Voice Online (WAV/MP3) | TheSwiftTools",
  description:
    "Clone any voice in 3 seconds from an uploaded audio file (WAV, MP3, M4A) or microphone recording across 646 languages. Zero-shot GPU voice cloning & custom text-to-speech with Cloud DB storage.",
  keywords: [
    "ai voice cloning",
    "free voice cloner online",
    "zero shot voice cloning",
    "custom voice generator",
    "clone voice from audio",
    "urdu ai voice cloning",
    "hindi voice cloner free",
    "omnivoice zero shot clone",
    "text to speech custom voice",
    "voice studio online free",
    "babar voice cloning studio",
  ],
  alternates: {
    canonical: "/tools/voice-cloning",
  },
  openGraph: {
    title: "Free AI Voice Cloning Studio — Clone Any Voice in Seconds",
    description:
      "Upload a 5–15 second reference clip or record from your microphone to clone any voice in English, Urdu, Hindi, and 646 languages. Download 24kHz WAV & MP3 free.",
    type: "website",
    url: "/tools/voice-cloning",
    siteName: "TheSwiftTools VoiceStudio",
  },
  twitter: {
    card: "summary_large_image",
    title: "Free AI Voice Cloning Studio — Zero-Shot Voice Cloner",
    description:
      "Clone any voice from audio upload or microphone in seconds across 646 languages with persistent Cloud DB storage.",
  },
};

const VOICE_CLONING_FAQS = [
  {
    question: "How do I clone a custom voice from an audio file?",
    answer:
      "Click 'Upload Reference Audio' (or 'New Profile') in the Voice Cloning Studio above, select a clean 5–15 second WAV, MP3, or M4A recording of the target speaker, enter the script you want synthesized, and click 'Generate Cloned Audio'. Our GPU engine clones the voice in ~2.5 seconds.",
  },
  {
    question: "Where can I find the dedicated Babar Azam AI Voice Generator?",
    answer:
      "We have a dedicated page exclusively for Babar Azam's pre-loaded 24kHz voice reference at /tools/babar-azam-voice-generator where you can generate Babar Azam voice clips in one click without uploading any files.",
  },
  {
    question: "What languages are supported by the AI Voice Cloning Studio?",
    answer:
      "Our k2-fsa/OmniVoice zero-shot acoustic cloning engine supports over 646 languages, including English, Urdu (اردو), Hindi, Arabic, Spanish, French, German, Turkish, Chinese, and Japanese.",
  },
  {
    question: "Are my cloned voice profiles saved permanently?",
    answer:
      "Yes! Every custom voice profile you save and every audio take you generate is automatically persisted to our connected Firebase Cloud Firestore database and accessible anytime under /tools/saved-voices.",
  },
];

const VOICE_CLONING_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "TheSwiftTools AI Voice Cloning Studio",
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Web",
      description:
        "Free online zero-shot AI voice cloning studio. Clone any voice from a 5–15 second audio upload or microphone recording across 646 languages and download 24kHz WAV/MP3.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: "4.9",
        ratingCount: "48",
        bestRating: "5",
        worstRating: "1",
      },
      featureList: [
        "Zero-Shot Voice Cloning from WAV, MP3, M4A, or Microphone",
        "646 Supported Languages (English, Urdu, Hindi, Arabic, and more)",
        "Fast GPU Inference (~2.5 seconds)",
        "Speech Speed, CFG Guidance, and Diffusion Step Controls",
        "Permanent Firebase Cloud Firestore Voice Profile Storage",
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

      {/* Top Callout Banner linking to the dedicated Babar Azam AI Voice Generator page */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-8 pt-6">
        <div className="rounded-2xl border border-indigo-200/80 dark:border-indigo-800/80 bg-gradient-to-r from-indigo-50/90 via-purple-50/80 to-emerald-50/80 dark:from-indigo-950/50 dark:via-purple-950/40 dark:to-emerald-950/40 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-3">
            <span className="h-9 w-9 rounded-full bg-emerald-600 text-white font-extrabold text-xs flex items-center justify-center shrink-0 shadow-xs">
              BA
            </span>
            <div>
              <p className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100">
                Looking for the dedicated Babar Azam AI Voice Generator?
              </p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                Babar Azam&apos;s 24kHz clean studio reference is pre-loaded on its own dedicated
                page for instant 1-click Urdu &amp; English generation.
              </p>
            </div>
          </div>
          <Link
            href="/tools/babar-azam-voice-generator"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-900 hover:bg-indigo-600 dark:bg-white dark:hover:bg-indigo-400 text-white dark:text-zinc-950 text-xs font-extrabold transition-colors shadow-xs"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Open Babar Azam Voice Generator</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <VoiceStudioToolEmbed
        kind="voice-cloning"
        titlePrefix="Custom AI Voice Cloning"
        titleHighlight="Studio"
        description="Clone any voice from a 5–15 second audio file (WAV, MP3, M4A) or microphone recording across 646 languages. Fine-tune cadence, speed, and CFG guidance with permanent Cloud DB storage."
      />

      {/* Dedicated SEO Content & FAQ Section for Custom Voice Cloning Studio */}
      <section className="max-w-7xl w-full mx-auto px-4 sm:px-8 pb-16 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-3 shadow-2xs">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <Mic className="h-4 w-4" />
              <span>Step 01 • Reference Audio</span>
            </div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              Upload WAV/MP3 or Record Mic
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Provide a clean 5 to 15 second voice clip with minimal background noise. Our server
              automatically normalizes and trims the reference to 24kHz mono WAV.
            </p>
          </div>

          <div className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-3 shadow-2xs">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              <Sparkles className="h-4 w-4" />
              <span>Step 02 • Multilingual Script</span>
            </div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              Type Text in 646 Languages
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
              Cloud Firestore so your cloned voices are always ready.
            </p>
          </div>
        </div>

        <div className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-6 sm:p-8 space-y-6">
          <h2 className="text-xl sm:text-2xl font-bold text-zinc-950 dark:text-zinc-50">
            Frequently Asked Questions — AI Voice Cloning Studio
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
