import type { Metadata } from "next";
import { VoiceStudioToolEmbed } from "@/components/tools/voice-studio-embed";

export const metadata: Metadata = {
  title: "AI Voice Designer & Custom Synthetic Voice Generator | TheSwiftTools",
  description:
    "Design custom AI voice personas from scratch without a reference recording. Tune gender, age group, pitch register, regional accent, and speaking style.",
  alternates: { canonical: "/tools/voice-design" },
};

const FAQS = [
  {
    q: "How is AI Voice Design different from Voice Cloning?",
    a: "Voice Cloning replicates an existing speaker from a reference audio sample, while AI Voice Design creates a brand-new synthetic voice persona from attribute tags (gender, age, pitch, accent, and delivery style) with no reference clip needed.",
  },
  {
    q: "Can I save my designed voice persona for audiobooks and video dubbing?",
    a: "Yes. Once you audition a designed voice you like, save it to your Voice Library so it appears in the Voice Cloning, Video Dubbing, and Audiobook studios.",
  },
];

export default function VoiceDesignPage() {
  return (
    <div className="space-y-12 pb-16">
      <VoiceStudioToolEmbed
        kind="voice-design"
        titlePrefix="AI Voice Designer &"
        titleHighlight="Synthetic Presets"
        description="Design custom voice personas from scratch by tuning age, pitch, timbre, accent, and expressive archetypes."
      />

      <section className="mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              step: "01",
              title: "Choose Archetype or Describe a Voice",
              desc: "Pick a studio preset (Documentary Narrator, Esports Caster, Late-Night Host) or describe the voice in plain English.",
            },
            {
              step: "02",
              title: "Fine-Tune Pitch, Age & Accent",
              desc: "Adjust vocal register, cadence speed, and regional accent tags to craft a distinctive character voice.",
            },
            {
              step: "03",
              title: "Audition & Save to Voice Library",
              desc: "Generate a live preview take in seconds and save the persona to reuse across dubbing and audiobook projects.",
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
            Frequently Asked Questions — AI Voice Designer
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
