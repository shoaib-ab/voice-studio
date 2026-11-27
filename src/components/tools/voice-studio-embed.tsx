"use client";

import * as React from "react";
import {
  Database,
  Sparkles,
  Mic,
  Wand2,
  FileText,
  Film,
  BookOpen,
  Music,
  Scissors,
  ShieldCheck,
  KeyRound,
  Copy,
  Check,
  Lock,
} from "lucide-react";
import { useStudio } from "@/context/StudioContext";
import { CloneWorkspace } from "@/workspaces/CloneWorkspace";
import { DesignWorkspace } from "@/workspaces/DesignWorkspace";
import { GalleryWorkspace, PersonasWorkspace } from "@/workspaces/GalleryWorkspace";
import { TranscriptionsWorkspace } from "@/workspaces/TranscriptionsWorkspace";
import { DubWorkspace } from "@/workspaces/DubWorkspace";
import { StoriesWorkspace } from "@/workspaces/StoriesWorkspace";
import { ToolsWorkspace } from "@/workspaces/SecondaryWorkspaces";
import { NowPlayingDock } from "@/components/AppShell";
import { SuiteHeaderBlock, SuiteNavItem } from "@/components/ui/suite-scroll-nav";
import { isSystemVoiceProfile } from "@/utils/voiceVault";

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
  announcement?: React.ReactNode;
}

export const VOICE_SUITE_NAV_ITEMS: SuiteNavItem[] = [
  {
    id: "babar-azam-voice-generator",
    label: "Babar Azam AI Voice",
    href: "/tools/babar-azam-voice-generator",
    icon: Sparkles,
  },
  { id: "voice-cloning", label: "Voice Cloning", href: "/tools/voice-cloning", icon: Mic },
  { id: "saved-voices", label: "Saved Voices DB", href: "/tools/saved-voices", icon: Database },
  { id: "voice-design", label: "Voice Designer", href: "/tools/voice-design", icon: Wand2 },
  { id: "speech-to-text", label: "Audio to Text (ASR)", href: "/tools/speech-to-text", icon: FileText },
  { id: "video-dubbing", label: "Video Dubbing", href: "/tools/video-dubbing", icon: Film },
  { id: "audiobook-studio", label: "Audiobook Studio", href: "/tools/audiobook-studio", icon: BookOpen },
  { id: "wav-to-mp3", label: "WAV to MP3 & Audio", href: "/tools/wav-to-mp3", icon: Music },
];

export function VoiceVaultOwnershipBanner() {
  const {
    vaultKey,
    ownerBadge,
    restoreVaultKey,
    profiles,
    canModifyProfile,
    notify,
  } = useStudio();
  const [copiedKey, setCopiedKey] = React.useState(false);
  const [showRestoreInput, setShowRestoreInput] = React.useState(false);
  const [inputKey, setInputKey] = React.useState("");

  const myVoicesCount = profiles.filter((p) => canModifyProfile(p)).length;
  const builtInCount = profiles.filter((p) => isSystemVoiceProfile(p)).length;

  const handleCopyKey = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(vaultKey).catch(() => {});
    }
    setCopiedKey(true);
    notify("Copied your Browser Vault Key to clipboard");
    setTimeout(() => setCopiedKey(false), 2000);
  };

  const handleRestoreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputKey.trim()) return;
    const ok = restoreVaultKey(inputKey.trim());
    if (ok) {
      setShowRestoreInput(false);
      setInputKey("");
    }
  };

  return (
    <div className="mb-4 rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-slate-50/90 dark:bg-zinc-900/70 px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div className="flex items-start sm:items-center gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
          <ShieldCheck className="size-4.5" />
        </div>
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-zinc-100">
              Zero-Login Voice Ownership Protection
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
              <Lock className="size-3" />
              {ownerBadge}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-zinc-400">
            Built-in studio voices ({builtInCount}) are locked &amp; permanent. Your custom voices ({myVoicesCount}) are tied to your browser&apos;s private <strong>Vault Key</strong> — only you can edit or delete them.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {!showRestoreInput ? (
          <>
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-1.5 text-xs font-mono font-semibold text-slate-800 dark:text-zinc-200">
              <KeyRound className="size-3.5 text-amber-500 shrink-0" />
              <span>{vaultKey}</span>
            </div>
            <button
              type="button"
              onClick={handleCopyKey}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:border-red-500/50 transition-colors cursor-pointer"
              title="Copy your Vault Key to access or manage your voices on another browser"
            >
              {copiedKey ? (
                <>
                  <Check className="size-3.5 text-emerald-500" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="size-3.5" />
                  <span>Copy Key</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowRestoreInput(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white hover:border-red-500/50 transition-colors cursor-pointer"
            >
              <span>Restore Key</span>
            </button>
          </>
        ) : (
          <form onSubmit={handleRestoreSubmit} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={inputKey}
              onChange={(e) => setInputKey(e.target.value)}
              placeholder="VST-XXXX-XXXX-XXXX"
              className="h-8 w-44 rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 text-xs font-mono text-slate-900 dark:text-zinc-100"
            />
            <button
              type="submit"
              className="rounded-xl bg-red-600 hover:bg-red-500 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
            >
              Unlock Vault
            </button>
            <button
              type="button"
              onClick={() => {
                setShowRestoreInput(false);
                setInputKey("");
              }}
              className="rounded-xl border border-slate-200 dark:border-zinc-700 px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-zinc-400 cursor-pointer"
            >
              Cancel
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function VoiceStudioToolEmbed({
  kind,
  titlePrefix,
  titleHighlight,
  description,
  announcement,
}: VoiceStudioToolEmbedProps) {
  const { profiles, takes, toastMessage } = useStudio();
  const [voicesSubTab, setVoicesSubTab] = React.useState<"saved" | "gallery">("saved");

  return (
    <div className="page-shell flex-1">
      <SuiteHeaderBlock
        ariaLabel="Voice & Audio Studio Tools Navigation"
        items={VOICE_SUITE_NAV_ITEMS}
        activeId={kind}
        extraLinks={[
          { label: "Trim Video", href: "/tools/trim-video", icon: Scissors, tone: "amber" },
          { label: "Video to GIF", href: "/tools/video-to-gif", icon: Film, tone: "red" },
        ]}
        suiteLabel="Voice & Audio AI Studio"
        engineLabel="24kHz Neural Speech & Zero-Shot Cloning Engine"
        title={
          <>
            {titlePrefix} <span className="heading-highlight">{titleHighlight}</span>
          </>
        }
        subtitle={description}
        announcement={announcement}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-24 right-4 sm:right-6 z-50 px-4 py-3 rounded-xl bg-zinc-900 dark:bg-zinc-800 text-white border border-red-500/40 shadow-xl text-sm font-bold flex items-center gap-2 max-w-[calc(100vw-2rem)]">
          <Sparkles className="h-4 w-4 text-red-500 shrink-0" />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}

      {/* Embedded Studio Workspace */}
      <section className="voice-studio-shell rounded-2xl sm:rounded-3xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 p-3 sm:p-5 lg:p-6 shadow-xl overflow-hidden transition-colors">
        {(kind === "voice-cloning" || kind === "saved-voices" || kind === "voice-design") && (
          <VoiceVaultOwnershipBanner />
        )}
        {kind === "voice-cloning" && <CloneWorkspace />}
        {kind === "voice-design" && <DesignWorkspace />}
        {kind === "saved-voices" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 px-2 sm:px-5 pt-2">
              <button
                type="button"
                onClick={() => setVoicesSubTab("saved")}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  voicesSubTab === "saved"
                    ? "bg-red-600 text-white shadow-xs"
                    : "bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 border border-zinc-200/80 dark:border-zinc-800"
                }`}
              >
                Saved Voice Profiles &amp; Clones ({profiles.length})
              </button>
              <button
                type="button"
                onClick={() => setVoicesSubTab("gallery")}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  voicesSubTab === "gallery"
                    ? "bg-red-600 text-white shadow-xs"
                    : "bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 border border-zinc-200/80 dark:border-zinc-800"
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
