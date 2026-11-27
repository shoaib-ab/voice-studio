import type { Metadata } from "next";
import { VoiceStudioToolEmbed } from "@/components/tools/voice-studio-embed";

export const metadata: Metadata = {
  title: "Saved AI Voices & Cloned Voice Profiles Library | TheSwiftTools",
  description:
    "Browse, audition, favorite, and download your cloned AI voice profiles (including Babar Azam) and generated audio takes.",
  alternates: { canonical: "/tools/saved-voices" },
};

const FAQS = [
  {
    q: "Where are my saved voices and generated audio takes stored?",
    a: "Your cloned voice profiles and generated WAV/MP3 takes are synced automatically to both local browser storage and Firebase Firestore so they persist across sessions.",
  },
  {
    q: "How do I use a saved voice from my collection?",
    a: "Click 'Use Voice' on any profile card in the Saved Voices Library to load that speaker directly into the Voice Cloning, Video Dubbing, or Audiobook workspace.",
  },
];

export default function SavedVoicesPage() {
  return (
    <div className="space-y-12 pb-16">
      <VoiceStudioToolEmbed
        kind="saved-voices"
        titlePrefix="Saved Voices &"
        titleHighlight="Clones Library"
        description="Browse, audition, star, and download all your cloned voice profiles (including Babar Azam) and generated audio takes stored permanently in Firebase Firestore."
      />

      <section className="mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/60 p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
            Frequently Asked Questions — Saved Voices &amp; Collection Library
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
