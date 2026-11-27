"use client";

import * as React from "react";
import Link from "next/link";
import { Database, Sparkles } from "lucide-react";
import { useStudio } from "@/context/StudioContext";
import { CloneWorkspace } from "@/workspaces/CloneWorkspace";
import { DesignWorkspace } from "@/workspaces/DesignWorkspace";
import { GalleryWorkspace, PersonasWorkspace } from "@/workspaces/GalleryWorkspace";
import { TranscriptionsWorkspace } from "@/workspaces/TranscriptionsWorkspace";
import { DubWorkspace } from "@/workspaces/DubWorkspace";
import { StoriesWorkspace } from "@/workspaces/StoriesWorkspace";
import { ToolsWorkspace } from "@/workspaces/SecondaryWorkspaces";
import { NowPlayingDock } from "@/components/AppShell";

export type VoiceToolKind =
  | "voice-cloning"
  | "voice-design"
  | "saved-voices"
  | "speech-to-text"
  | "video-dubbing"
  | "audiobook-studio"
  | "wav-to-mp3";

interface VoiceStudioToolEmbedProps {
  kind: VoiceToolKind;
  titlePrefix: string;
  titleHighlight: string;
  description: string;
}

const VOICE_TOOL_TABS: Array<{ id: string; label: string; href: string }> = [
  {
    id: "babar-azam-voice-generator",
    label: "Babar Azam AI Voice",
    href: "/tools/babar-azam-voice-generator",
  },
  { id: "voice-cloning", label: "Custom Voice Cloning Studio", href: "/tools/voice-cloning" },
  { id: "saved-voices", label: "Saved Voices DB", href: "/tools/saved-voices" },
  { id: "voice-design", label: "Voice Designer", href: "/tools/voice-design" },
  { id: "speech-to-text", label: "Audio to Text (ASR)", href: "/tools/speech-to-text" },
  { id: "video-dubbing", label: "Video Dubbing", href: "/tools/video-dubbing" },
  { id: "audiobook-studio", label: "Audiobook Creator", href: "/tools/audiobook-studio" },
  { id: "wav-to-mp3", label: "WAV to MP3 & Audio", href: "/tools/wav-to-mp3" },
];

export function VoiceStudioToolEmbed({
  kind,
  titlePrefix,
  titleHighlight,
  description,
}: VoiceStudioToolEmbedProps) {
  const { profiles, takes, toastMessage } = useStudio();
  const [voicesSubTab, setVoicesSubTab] = React.useState<"saved" | "gallery">("saved");

  return (
    <div className="flex-1 px-4 py-8 sm:px-8 max-w-7xl w-full mx-auto space-y-8">
      {/* Header & Breadcrumbs matching TheSwiftTools exact layout */}
      <nav
        aria-label="Breadcrumb"
        className="space-y-3 border-b border-zinc-200 pb-6 dark:border-zinc-800"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ol className="flex items-center gap-2 text-sm font-semibold text-zinc-500 dark:text-zinc-400">
            <li>
              <Link
                href="/"
                className="hover:text-red-600 dark:hover:text-red-400 transition-colors"
              >
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href="/?cat=audio"
                className="hover:text-red-600 dark:hover:text-red-400 transition-colors"
              >
                Voice &amp; Audio AI
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li
              className="text-zinc-900 dark:text-zinc-100 font-bold"
              aria-current="page"
            >
              {titlePrefix}
            </li>
          </ol>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-300">
            <Database className="h-3.5 w-3.5 text-emerald-600" />
            <span>
              Firebase Cloud DB Connected ({profiles.length} Voices • {takes.length} Takes)
            </span>
          </div>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-zinc-950 dark:text-zinc-50">
          {titlePrefix} <span className="heading-highlight">{titleHighlight}</span>
        </h1>
        <p className="text-lg sm:text-xl text-zinc-700 dark:text-zinc-300 max-w-3xl leading-relaxed font-normal">
          {description}
        </p>

        {/* Quick Switch Bar between Voice & Audio Tools */}
        <div className="flex flex-wrap items-center gap-2 pt-2">
          {VOICE_TOOL_TABS.map((tab) => {
            const active = tab.id === kind;
            return (
              <Link
                key={tab.id}
                href={tab.href}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  active
                    ? "bg-red-600 text-white shadow-xs"
                    : "bg-zinc-100 dark:bg-zinc-800/90 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-24 right-6 z-50 px-4 py-3 rounded-xl bg-zinc-900 text-white border border-red-500/40 shadow-xl text-sm font-bold flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-red-500" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Embedded Studio Workspace */}
      <section className="rounded-3xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-950 text-zinc-100 p-4 sm:p-6 shadow-xl overflow-hidden">
        {kind === "voice-cloning" && <CloneWorkspace />}
        {kind === "voice-design" && <DesignWorkspace />}
        {kind === "saved-voices" && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 px-6 pt-2">
              <button
                type="button"
                onClick={() => setVoicesSubTab("saved")}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
                  voicesSubTab === "saved"
                    ? "bg-red-600 text-white"
                    : "bg-zinc-900 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Saved Voice Profiles &amp; Clones ({profiles.length})
              </button>
              <button
                type="button"
                onClick={() => setVoicesSubTab("gallery")}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
                  voicesSubTab === "gallery"
                    ? "bg-red-600 text-white"
                    : "bg-zinc-900 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Voice Archetype Library
              </button>
            </div>
            {voicesSubTab === "saved" ? <PersonasWorkspace /> : <GalleryWorkspace />}
          </div>
        )}
        {kind === "speech-to-text" && <TranscriptionsWorkspace />}
        {kind === "video-dubbing" && <DubWorkspace />}
        {kind === "audiobook-studio" && <StoriesWorkspace mode="audiobook" />}
        {kind === "wav-to-mp3" && <ToolsWorkspace />}
      </section>

      <div className="rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-lg">
        <NowPlayingDock />
      </div>
    </div>
  );
}
