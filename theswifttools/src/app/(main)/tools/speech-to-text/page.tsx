import type { Metadata } from "next";
import { VoiceStudioToolEmbed } from "@/components/tools/voice-studio-embed";

export const metadata: Metadata = {
  title: "Free AI Speech to Text & Audio Transcriber Online | TheSwiftTools",
  description:
    "Transcribe WAV, MP3, M4A, and video files or live microphone dictation into clean, timed text with automatic filler removal and spoken punctuation.",
  alternates: { canonical: "/tools/speech-to-text" },
};

const FAQS = [
  {
    q: "What audio and video formats can I transcribe?",
    a: "You can upload WAV, MP3, M4A, OGG, FLAC, MP4, or WebM files, or record directly from your microphone using the Start Dictation button.",
  },
  {
    q: "How does automatic filler and stutter removal work?",
    a: "Our deterministic cleanup pipeline strips hesitation sounds ('uh', 'umm') and converts spoken punctuation commands ('comma', 'period', 'question mark') into clean, publication-ready text.",
  },
  {
    q: "Can I send my transcript directly to the AI Voice Cloning tool?",
    a: "Yes. Click 'Send to Clone Script' on any transcription card to open your cleaned transcript directly inside the Voice Cloning Studio.",
  },
];

export default function SpeechToTextPage() {
  return (
    <div className="space-y-12 pb-16">
      <VoiceStudioToolEmbed
        kind="speech-to-text"
        titlePrefix="Audio to Text"
        titleHighlight="(ASR Transcriber)"
        description="Transcribe uploaded WAV, MP3, M4A, or MP4 files and live microphone recordings with automatic filler cleanup and 1-click Voice Clone handoff."
      />

      <section className="mx-auto max-w-5xl px-4 sm:px-6 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              step: "01",
              title: "Upload Audio or Start Dictation",
              desc: "Select your spoken language and either upload an audio/video file or record live speech from your microphone.",
            },
            {
              step: "02",
              title: "Automatic Filler & Punctuation Cleanup",
              desc: "Instantly remove 'uh' / 'umm' hesitations and convert spoken punctuation into clean sentences with timed segment markers.",
            },
            {
              step: "03",
              title: "Export .TXT or Send to Voice Clone",
              desc: "Download a timestamped transcript file or send the cleaned script directly to the AI Voice Cloning Studio.",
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
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
            Frequently Asked Questions — AI Speech to Text
          </h2>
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
