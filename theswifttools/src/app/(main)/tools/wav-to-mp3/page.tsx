import type { Metadata } from "next";
import { VoiceStudioToolEmbed } from "@/components/tools/voice-studio-embed";

export const metadata: Metadata = {
  title: "Free Online WAV to MP3 Converter & Audio Loudness Normalizer | TheSwiftTools",
  description:
    "Convert WAV to MP3 (128kbps, 192kbps, 320kbps), M4A, or OGG online. Normalize audio loudness to -16 LUFS / -1 dBFS true peak and strip leading/trailing silence.",
  alternates: { canonical: "/tools/wav-to-mp3" },
};

const FAQS = [
  {
    q: "How do I convert a WAV file to a 320kbps MP3 online?",
    a: "Upload your WAV file in the converter above, select MP3 as the target format, choose 320k bitrate, and click Convert. Your high-bitrate MP3 is encoded via FFmpeg and ready to download in seconds.",
  },
  {
    q: "What does the -16 LUFS / -1.0 dBFS loudness normalizer do?",
    a: "It applies EBU R128 broadcast loudness normalization so quiet voice recordings are boosted cleanly without clipping, matching the standard loudness target used by YouTube, Spotify, and Apple Podcasts.",
  },
  {
    q: "How should I prepare a reference clip for zero-shot AI voice cloning?",
    a: "Choose WAV format, 24kHz sample rate, Mono channel, and enable both Loudness Normalization and Strip Leading & Trailing Silence. This produces a clean 24kHz mono reference file ready for voice cloning.",
  },
];

export default function WavToMp3Page() {
  return (
    <div className="space-y-12 pb-16">
      <VoiceStudioToolEmbed
        kind="wav-to-mp3"
        titlePrefix="WAV to MP3 &"
        titleHighlight="Audio Utility Studio"
        description="Convert audio formats (MP3, WAV, M4A, OGG), normalize loudness (-16 LUFS / -1 dBFS), strip leading/trailing silence, and prepare 24kHz mono voice cloning clips."
      />

      <section className="mx-auto max-w-5xl px-4 sm:px-6 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              step: "01",
              title: "Upload WAV, MP3, M4A or Video",
              desc: "Drop any uncompressed WAV recording, podcast track, or video file up to 150 MB—or test immediately with the built-in studio sample.",
            },
            {
              step: "02",
              title: "Choose Format, Bitrate & Mastering",
              desc: "Select MP3 (up to 320kbps), WAV (24kHz/44.1kHz/48kHz), M4A, or OGG, and toggle -16 LUFS normalization and silence removal.",
            },
            {
              step: "03",
              title: "Preview & Download Instantly",
              desc: "Audition your transcoded and loudness-normalized audio in the studio player and download the finished file with one click.",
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
            Frequently Asked Questions — WAV to MP3 &amp; Audio Mastering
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
