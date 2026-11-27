import type { Metadata } from "next";
import Link from "next/link";
import { VoiceStudioToolEmbed } from "@/components/tools/voice-studio-embed";

export const metadata: Metadata = {
  title:
    "Free AI Speech to Text — Copy Transcript from Voice Memos (.M4A, MP3, WAV) | TheSwiftTools",
  description:
    "How to copy transcript from Voice Memos or audio files: upload iPhone Voice Memos (.m4a), WAV, MP3, or video to transcribe and copy clean text in 1 click.",
  keywords: [
    "how to copy transcript from voice memos",
    "copy transcript from iphone voice memos",
    "speech to text online free",
    "audio to text transcriber",
    "transcribe iphone voice memo m4a",
    "copy iphone voice memos to computer",
    "voice memo to text converter",
  ],
  alternates: { canonical: "/tools/speech-to-text" },
};

const FAQS = [
  {
    q: "How to copy a transcript from Voice Memos on iPhone, PC, or Mac?",
    a: "Upload your iPhone Voice Memo (.m4a) file using the 'Upload Audio / .M4A Memo' button above. Once transcribed, click the green 'Copy Transcript' button on the transcription card to copy the cleaned text to your clipboard, or click 'Export .txt' to save it to your computer.",
  },
  {
    q: "How do I copy Voice Memos from iPhone to computer (Windows PC or Mac) to transcribe them?",
    a: "In the iPhone Voice Memos app, tap your recording, tap the three-dot menu (...), and select 'Share'. On a Mac, choose AirDrop; on a Windows PC, choose 'Save to Files' (iCloud Drive), Email, or Google Drive. Then drag and drop the downloaded .m4a file into the transcriber above.",
  },
  {
    q: "What audio and video formats can I transcribe?",
    a: "You can upload iPhone Voice Memos (.M4A), WAV, MP3, OGG, FLAC, MP4, or WebM files, or record directly from your microphone using the Start Dictation button.",
  },
  {
    q: "How does automatic filler and stutter removal work?",
    a: "Our deterministic cleanup pipeline strips hesitation sounds ('uh', 'umm') and converts spoken punctuation commands ('comma', 'period', 'question mark') into clean, publication-ready text.",
  },
  {
    q: "Can I send my copied transcript directly to the AI Voice Cloning tool?",
    a: "Yes. Click 'Send to Clone Script' on any transcription card to open your cleaned transcript directly inside the Voice Cloning Studio.",
  },
];

const SPEECH_TO_TEXT_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "TheSwiftTools AI Speech to Text & Voice Memo Transcript Extractor",
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Any (Web Browser, Windows PC, Mac, iPhone, Android)",
      url: "https://theswifttools.com/tools/speech-to-text",
      description:
        "Transcribe WAV, MP3, and iPhone Voice Memos (.m4a) into clean, timed text and copy transcripts in one click.",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@type": "HowTo",
      name: "How to Copy Transcript from Voice Memos (iPhone, PC & Mac)",
      step: [
        {
          "@type": "HowToStep",
          position: 1,
          name: "Share or Upload Your Voice Memo (.M4A)",
          text: "Click 'Upload Audio / .M4A Memo' and select your iPhone Voice Memo (.m4a), MP3, or WAV recording.",
        },
        {
          "@type": "HowToStep",
          position: 2,
          name: "Automatic Speech-to-Text & Filler Cleanup",
          text: "Our ASR engine transcribes the recording into timed segments and strips 'uh' / 'umm' fillers automatically.",
        },
        {
          "@type": "HowToStep",
          position: 3,
          name: "Click 'Copy Transcript' or Export .TXT",
          text: "Click the 'Copy Transcript' button to copy the full text to your clipboard or download a timestamped .txt file.",
        },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQS.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    },
  ],
};

export default function SpeechToTextPage() {
  return (
    <div className="space-y-12 pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(SPEECH_TO_TEXT_JSON_LD) }}
      />

      <VoiceStudioToolEmbed
        kind="speech-to-text"
        titlePrefix="Audio to Text &"
        titleHighlight="Voice Memo Transcriber"
        description="Upload iPhone Voice Memos (.m4a), WAV, MP3, or MP4 files and live microphone dictation to extract and copy clean transcripts in 1 click."
      />

      <section className="mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              step: "01",
              title: "Upload .M4A Voice Memo or Dictate",
              desc: "Select your spoken language and upload an iPhone Voice Memo (.m4a), MP3, WAV, or video file—or dictate live from your microphone.",
            },
            {
              step: "02",
              title: "Automatic Filler & Punctuation Cleanup",
              desc: "Instantly remove 'uh' / 'umm' hesitations and convert spoken punctuation into clean sentences with timed segment markers.",
            },
            {
              step: "03",
              title: "1-Click Copy Transcript or Export .TXT",
              desc: "Click 'Copy Transcript' to paste into Word, Notes, or Google Docs, download a .txt file, or send directly to Voice Cloning.",
            },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/60 p-6 shadow-xs"
            >
              <div className="text-xs font-mono font-bold text-red-600 dark:text-red-400 mb-2">
                STEP {item.step}
              </div>
              <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mb-2">
                {item.title}
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/60 p-6 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
              Frequently Asked Questions — Copy Transcript from Voice Memos &amp; ASR
            </h2>
            <Link
              href="/tools/wav-to-mp3"
              className="text-xs font-bold text-red-600 dark:text-red-400 hover:underline"
            >
              Need to convert iPhone .M4A to MP3/WAV on PC? →
            </Link>
          </div>
          <div className="divide-y divide-zinc-200/70 dark:divide-zinc-800">
            {FAQS.map((faq) => (
              <div key={faq.q} className="py-4 first:pt-0 last:pb-0">
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">{faq.q}</h3>
                <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
