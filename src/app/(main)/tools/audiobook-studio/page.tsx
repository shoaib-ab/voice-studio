import type { Metadata } from "next";
import { VoiceStudioToolEmbed } from "@/components/tools/voice-studio-embed";

export const metadata: Metadata = {
  title: "Multi-Voice AI Audiobook & Podcast Script Studio | TheSwiftTools",
  description:
    "Create multi-character narrated stories, podcasts, and audiobooks with chapter markers, ACX/Spotify loudness mastering, and cloned AI voices.",
  alternates: { canonical: "/tools/audiobook-studio" },
};

const FAQS = [
  {
    q: "Can I assign different AI voices to each character in a story or script?",
    a: "Yes. Each dialogue block in the Multi-Voice Script Editor can be assigned its own cloned or designed speaker profile, speed factor, and emotional direction.",
  },
  {
    q: "Does the Audiobook Studio support ACX and Spotify loudness standards?",
    a: "Yes. You can select ACX (-20 LUFS), Spotify/YouTube (-16 LUFS), or Apple Podcasts loudness presets when rendering your multi-chapter audio production.",
  },
];

export default function AudiobookStudioPage() {
  return (
    <div className="space-y-12 pb-16">
      <VoiceStudioToolEmbed
        kind="audiobook-studio"
        titlePrefix="Multi-Voice Script &"
        titleHighlight="Audiobook Creator"
        description="Create multi-character narrated stories, podcasts, and audiobooks using your cloned voices and custom voice presets."
      />

      <section className="mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/60 p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
            Frequently Asked Questions — Multi-Voice Audiobook &amp; Podcast Studio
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
