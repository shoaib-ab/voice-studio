import type { Metadata } from "next";
import {
  BabarVoiceGeneratorShowcase,
  BABAR_VOICE_FAQS,
} from "@/components/tools/babar-voice-generator";

export const metadata: Metadata = {
  title:
    "Babar Azam AI Voice Generator & Voice Cloning (Free MP3 Download) | TheSwiftTools",
  description:
    "Generate realistic Babar Azam AI voice with pre-loaded 24kHz zero-shot voice cloning & text-to-speech (TTS) in Urdu, English & Hindi. Trusted by 16,147+ creators. Download MP3 & WAV.",
  keywords: [
    "babar voice cloning",
    "babar azam voice generator",
    "babar azam ai voice generator",
    "babar azam voice mp3",
    "free babar azam ai voice generator",
    "babar azam hifi tts",
    "babar azam text to speech",
    "babar azam voice changer",
    "babar azam interview voice",
    "babar azam ringtone download",
    "babar azam ai voice cover",
    "fish audio babar azam",
    "free ai voice generator hindi urdu",
  ],
  alternates: {
    canonical: "/tools/babar-azam-voice-generator",
  },
  openGraph: {
    title: "Babar Azam AI Voice Generator — Pre-Loaded 24kHz Reference (MP3/WAV)",
    description:
      "Create realistic Babar Azam voice audio instantly in Urdu, English & Hindi. Pre-loaded 24kHz reference — type text, render speech in 2.5s, and download MP3 or WAV free.",
    type: "website",
    url: "/tools/babar-azam-voice-generator",
    siteName: "TheSwiftTools VoiceStudio",
  },
  twitter: {
    card: "summary_large_image",
    title: "Babar Azam AI Voice Generator (Free MP3 & WAV Download)",
    description:
      "Generate realistic Babar Azam voice trusted by 16,147+ creators. Pre-loaded 24kHz Urdu & English reference.",
  },
};

const STRUCTURED_DATA_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "Babar Azam AI Voice Generator",
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Web",
      description:
        "Generate realistic Babar Azam voice with pre-loaded 24kHz zero-shot voice cloning and text-to-speech (TTS) in Urdu, English, and Hindi. Download in MP3 and 24kHz WAV formats.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: "4.9",
        ratingCount: "29",
        bestRating: "5",
        worstRating: "1",
      },
      featureList: [
        "Pre-loaded 24kHz Clean Babar Azam Reference Voice",
        "Babar Azam Urdu Press Conference & English Interview Modes",
        "Fast GPU Zero-Shot Voice Cloning (~2.5 seconds)",
        "Instant MP3 and 24kHz WAV Audio Download",
        "Permanent Firebase Cloud Firestore Voice & Take Persistence",
      ],
    },
    {
      "@type": "HowTo",
      name: "How to Use Babar Azam AI Voice Generator",
      description:
        "Create realistic Babar Azam AI voiceovers and download MP3 audio in 3 simple steps.",
      step: [
        {
          "@type": "HowToStep",
          position: 1,
          name: "Enter Your Script",
          text: "Type or paste any text you want Babar Azam to speak in Urdu, English, or Roman Urdu/Hindi.",
        },
        {
          "@type": "HowToStep",
          position: 2,
          name: "Generate Cloned Audio",
          text: "Click Generate Babar Voice to synthesize Babar Azam's voice on GPU in ~2.5 seconds using the pre-loaded 24kHz reference.",
        },
        {
          "@type": "HowToStep",
          position: 3,
          name: "Download MP3/WAV or Share",
          text: "Download your generated audio immediately in MP3 or WAV format, or share directly across WhatsApp, X, Facebook, and Telegram.",
        },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: BABAR_VOICE_FAQS.map((item) => ({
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
          name: "Babar Azam AI Voice Generator",
          item: "/tools/babar-azam-voice-generator",
        },
      ],
    },
  ],
};

export default function BabarAzamVoiceGeneratorPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(STRUCTURED_DATA_JSON_LD),
        }}
      />
      <BabarVoiceGeneratorShowcase />
    </>
  );
}
