import React, { useEffect, useRef, useState } from 'react';
import {
  AudioLinesIcon,
  BlocksIcon,
  BookOpenIcon,
  CheckIcon,
  ChevronRightIcon,
  CodeXmlIcon,
  CopyIcon,
  CpuIcon,
  DownloadIcon,
  FileTextIcon,
  FilmIcon,
  FingerprintIcon,
  FolderIcon,
  GlobeIcon,
  LanguagesIcon,
  LayersIcon,
  LibraryIcon,
  MemoryStickIcon,
  MicIcon,
  PaletteIcon,
  PanelLeftIcon,
  PanelLeftOpenIcon,
  PauseIcon,
  PlayIcon,
  SearchIcon,
  SettingsIcon,
  SparklesIcon,
  StarIcon,
  UsersRoundIcon,
  WandSparklesIcon,
  WorkflowIcon,
  WrenchIcon,
  XIcon,
} from 'lucide-react';
import { useStudio } from '@/context/StudioContext';
import type { WorkspaceRoute } from '@/types/voicestudio';
import {
  formatDuration,
  speakWithBrowserTts,
  stopBrowserSpeech,
  synthesizeSpeechWav,
} from '@/utils/audioSynth';
import { resolveMediaUrl } from '@/lib/api-base';

interface NavDestination {
  to: WorkspaceRoute;
  label: string;
  tone: string;
  motion: string;
  Icon: typeof AudioLinesIcon;
  keywords?: string;
}

const VOICE_DESTINATIONS: NavDestination[] = [
  {
    to: '/pdf-tools',
    label: 'TheSwiftTools PDF Suite',
    tone: 'tools',
    motion: 'lift',
    Icon: FileTextIcon,
    keywords: 'compress pdf to jpg word to pdf merge split rotate images to pdf fastapi',
  },
  {
    to: '/clone',
    label: 'Script to Audio & Clone',
    tone: 'clone',
    motion: 'pulse',
    Icon: FingerprintIcon,
    keywords: 'zero-shot reference wav record synthesize script to audio',
  },
  {
    to: '/design',
    label: 'Voice Designer',
    tone: 'design',
    motion: 'tilt',
    Icon: WandSparklesIcon,
    keywords: 'describe traits pitch accent gender seed',
  },
  {
    to: '/personas',
    label: 'Saved Voices',
    tone: 'personas',
    motion: 'nudge',
    Icon: UsersRoundIcon,
    keywords: 'profiles library ovsvoice bundle',
  },
  {
    to: '/gallery',
    label: 'Voice Library',
    tone: 'gallery',
    motion: 'lift',
    Icon: LibraryIcon,
    keywords: 'archetypes featured catalogue community',
  },
];

const STORY_DESTINATIONS: NavDestination[] = [
  {
    to: '/stories',
    label: 'Multi-Voice Script',
    tone: 'stories',
    motion: 'wave',
    Icon: AudioLinesIcon,
    keywords: 'multi-character dialogue cast lines stems',
  },
  {
    to: '/audiobook',
    label: 'Audiobook Creator',
    tone: 'audiobook',
    motion: 'tilt',
    Icon: BookOpenIcon,
    keywords: 'manuscript chapters m4b acx mastering cue sheet',
  },
];

const DUB_DESTINATIONS: NavDestination[] = [
  {
    to: '/dub',
    label: 'Video Dubbing',
    tone: 'dub',
    motion: 'tilt',
    Icon: FilmIcon,
    keywords: 'translate video srt smart fit prosody mirror',
  },
  {
    to: '/batch',
    label: 'Batch Dubbing',
    tone: 'batch',
    motion: 'lift',
    Icon: LayersIcon,
    keywords: 'queue multi-language watch folders',
  },
];

const LATER_DESTINATIONS: NavDestination[] = [
  {
    to: '/transcriptions',
    label: 'Audio to Text (ASR)',
    tone: 'transcriptions',
    motion: 'nudge',
    Icon: MicIcon,
    keywords: 'dictation whisper parakeet asr live',
  },
  {
    to: '/calls',
    label: 'Voice Agents',
    tone: 'calls',
    motion: 'pulse',
    Icon: WorkflowIcon,
    keywords: 'conversational agent telephony twilio',
  },
  {
    to: '/projects',
    label: 'Projects & History',
    tone: 'projects',
    motion: 'lift',
    Icon: FolderIcon,
    keywords: 'saved projects renders recipe history',
  },
  {
    to: '/tools',
    label: 'Audio Utilities',
    tone: 'tools',
    motion: 'tilt',
    Icon: WrenchIcon,
    keywords: 'voice convert directorial ai speech-rate fit ffprobe',
  },
  {
    to: '/integrations',
    label: 'Web Tools API & MCP',
    tone: 'integrations',
    motion: 'turn',
    Icon: BlocksIcon,
    keywords: 'mcp server claude cursor openai compatible public web tools api',
  },
];

const ALL_DESTINATIONS: NavDestination[] = [
  ...VOICE_DESTINATIONS,
  ...STORY_DESTINATIONS,
  ...DUB_DESTINATIONS,
  ...LATER_DESTINATIONS,
  {
    to: '/settings',
    label: 'Settings & Models',
    tone: 'settings',
    motion: 'turn',
    Icon: SettingsIcon,
    keywords: 'models huggingface gpu vram dictation storage',
  },
];

const CONTEXT_SIDEBAR_ROUTES = new Set<WorkspaceRoute>(['/clone', '/design', '/personas']);

export type BrandThemeId = 'emerald' | 'cobalt' | 'amber';

const THEME_OPTIONS: { id: BrandThemeId; label: string; dot: string }[] = [
  { id: 'emerald', label: 'Emerald Pulse', dot: 'bg-emerald-400' },
  { id: 'cobalt', label: 'Cobalt Studio', dot: 'bg-indigo-400' },
  { id: 'amber', label: 'Sunset Amber', dot: 'bg-amber-400' },
];

function NavGroup({
  title,
  groupTone,
  Icon,
  items,
  compact,
  currentRoute,
  onNavigate,
}: {
  title: string;
  groupTone: string;
  Icon: typeof AudioLinesIcon;
  items: NavDestination[];
  compact: boolean;
  currentRoute: WorkspaceRoute;
  onNavigate: (to: WorkspaceRoute) => void;
}) {
  const isActive = items.some((i) => i.to === currentRoute);
  const [expanded, setExpanded] = useState(true);

  if (compact) {
    return (
      <div className="space-y-0.5 py-0.5">
        {items.map((item) => {
          const active = item.to === currentRoute;
          return (
            <button
              key={item.to}
              type="button"
              title={item.label}
              aria-label={item.label}
              aria-current={active ? 'page' : undefined}
              onClick={() => onNavigate(item.to)}
              className={`workspace-nav-item flex h-9 w-full items-center justify-center rounded-md transition-colors ${
                active
                  ? 'bg-[var(--surface-active)] text-white ring-1 ring-inset ring-[var(--brand-primary)]/40'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'
              }`}
            >
              <item.Icon
                className="workspace-nav-icon size-4 shrink-0"
                data-tone={item.tone}
                data-motion={item.motion}
              />
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        aria-expanded={expanded}
        data-active={isActive}
        onClick={() => setExpanded((v) => !v)}
        className={`workspace-nav-item group flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-[13px] font-semibold transition-colors ${
          isActive
            ? 'bg-[var(--surface-elevated)] text-slate-100 ring-1 ring-inset ring-white/5'
            : 'text-slate-300 hover:bg-slate-900/80 hover:text-white'
        }`}
      >
        <Icon
          className="workspace-nav-icon size-4 shrink-0 text-slate-400"
          data-tone={groupTone}
          data-motion={groupTone === 'stories-group' ? 'wave' : 'pulse'}
        />
        <span className="truncate">{title}</span>
        <ChevronRightIcon
          className={`ml-auto size-3.5 shrink-0 text-slate-500 transition-transform duration-150 ${
            expanded ? 'rotate-90' : ''
          }`}
        />
      </button>
      {expanded && (
        <div className="ml-4 mt-0.5 space-y-0.5 border-l border-slate-800/80 pl-2">
          {items.map((item) => {
            const active = item.to === currentRoute;
            return (
              <button
                key={item.to}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onNavigate(item.to)}
                className={`workspace-nav-item flex h-7.5 w-full items-center gap-2 rounded-md px-2 text-[12.5px] transition-colors ${
                  active
                    ? 'bg-[var(--surface-active)] font-medium text-white shadow-sm ring-1 ring-inset ring-[var(--brand-primary)]/35'
                    : 'text-slate-400 hover:bg-slate-900/70 hover:text-slate-100'
                }`}
              >
                <item.Icon
                  className="workspace-nav-icon size-3.5 shrink-0 text-slate-400"
                  data-tone={item.tone}
                  data-motion={item.motion}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StatusBar({ compact }: { compact: boolean }) {
  const {
    activeTtsEngine,
    activeAsrEngine,
    activeTranslationEngine,
    performanceTier,
    setPerformanceTier,
    setRoute,
  } = useStudio();
  const [hwOpen, setHwOpen] = useState(false);

  if (compact) {
    return (
      <div className="flex flex-col items-center gap-1.5 border-t border-slate-800/80 py-2">
        <button
          type="button"
          onClick={() => setRoute('/settings')}
          title={`Engines Ready · TTS: ${activeTtsEngine}`}
          className="flex size-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-900 hover:text-slate-100"
        >
          <span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgb(52_211_153/60%)]" />
        </button>
      </div>
    );
  }

  return (
    <div className="relative border-t border-slate-800/70 bg-[var(--surface-canvas)] px-2.5 py-2 text-xs">
      <div className="mb-1.5 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
          <span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_7px_rgb(52_211_153/55%)]" />
          <span>Unlimited Neural Engine</span>
        </div>
        <button
          type="button"
          onClick={() => setHwOpen((o) => !o)}
          className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-slate-400 hover:bg-slate-800/70 hover:text-slate-200"
          title="Inspect hardware & performance profile"
        >
          <CpuIcon className="size-3 text-[var(--brand-primary)]" />
          <span>Ready</span>
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1">
        <button
          type="button"
          onClick={() => setRoute('/settings')}
          className="flex items-center gap-1.5 rounded border border-slate-800/80 bg-slate-900/60 px-1.5 py-1 text-left hover:border-slate-700"
          title="Active TTS Engine"
        >
          <AudioLinesIcon className="size-3 shrink-0 text-[var(--brand-primary)]" />
          <span className="truncate text-[10px] text-slate-300">{activeTtsEngine}</span>
        </button>
        <button
          type="button"
          onClick={() => setRoute('/settings')}
          className="flex items-center gap-1.5 rounded border border-slate-800/80 bg-slate-900/60 px-1.5 py-1 text-left hover:border-slate-700"
          title="Active ASR Engine"
        >
          <MicIcon className="size-3 shrink-0 text-cyan-400" />
          <span className="truncate text-[10px] text-slate-300">{activeAsrEngine}</span>
        </button>
        <button
          type="button"
          onClick={() => setRoute('/settings')}
          className="flex items-center gap-1.5 rounded border border-slate-800/80 bg-slate-900/60 px-1.5 py-1 text-left hover:border-slate-700"
          title="Active Translation Engine"
        >
          <LanguagesIcon className="size-3 shrink-0 text-amber-400" />
          <span className="truncate text-[10px] text-slate-300">{activeTranslationEngine}</span>
        </button>
      </div>

      {hwOpen && (
        <div className="absolute bottom-full left-2 right-2 z-50 mb-1.5 rounded-lg border border-slate-800 bg-[var(--surface-elevated)] p-3 shadow-2xl">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-100">Hardware & Compute</span>
            <button
              type="button"
              onClick={() => setHwOpen(false)}
              className="text-slate-400 hover:text-slate-200"
            >
              <XIcon className="size-3.5" />
            </button>
          </div>
          <div className="space-y-2 text-[11px]">
            <div>
              <div className="flex justify-between text-slate-400">
                <span className="flex items-center gap-1">
                  <CpuIcon className="size-3" /> Neural Inference Cluster
                </span>
                <span className="tabular-nums text-slate-200">ZeroGPU + 8-vCPU Fallback</span>
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-slate-800">
                <div className="h-full w-1/3 rounded-full bg-[var(--brand-primary)]" />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-slate-400">
                <span className="flex items-center gap-1">
                  <MemoryStickIcon className="size-3" /> System Memory
                </span>
                <span className="tabular-nums text-slate-200">6.8 / 32.0 GiB</span>
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-slate-800">
                <div className="h-full w-1/5 rounded-full bg-[var(--brand-secondary)]" />
              </div>
            </div>
            <div className="pt-1">
              <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                Performance Profile
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    ['low_vram', 'Low VRAM'],
                    ['balanced', 'Balanced'],
                    ['high_quality', 'Max Quality'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPerformanceTier(id)}
                    className={`rounded px-1.5 py-1 text-[10px] font-medium transition-colors ${
                      performanceTier === id
                        ? 'bg-[var(--brand-primary)]/20 text-[var(--brand-tint)] ring-1 ring-[var(--brand-primary)]/50'
                        : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function VoicesContextSidebar() {
  const {
    profiles,
    selectedVoiceId,
    setSelectedVoiceId,
    toggleStarProfile,
    takes,
    nowPlaying,
    isPlaying,
    playAudio,
    setRoute,
    setDesignStates,
    setDesignSeed,
    setDesignScript,
  } = useStudio();
  const [tab, setTab] = useState<'voices' | 'takes'>('voices');
  const [filter, setFilter] = useState<'all' | 'clone' | 'design' | 'starred'>('all');
  const [search, setSearch] = useState('');

  const filteredProfiles = profiles.filter((p) => {
    if (filter === 'clone' && p.kind !== 'clone') return false;
    if (filter === 'design' && p.kind !== 'design') return false;
    if (filter === 'starred' && !p.starred) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.instruct.toLowerCase().includes(q) ||
        p.language.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <aside
      aria-label="Saved Voices & Takes"
      className="flex h-full w-64 shrink-0 flex-col border-r border-slate-800/70 bg-[var(--surface-sidebar)]"
    >
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-slate-800/70 px-3">
        <div className="flex items-center gap-1 rounded-md bg-slate-900/90 p-0.5">
          <button
            type="button"
            onClick={() => setTab('voices')}
            className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
              tab === 'voices'
                ? 'bg-[var(--surface-active)] text-white shadow-xs ring-1 ring-[var(--brand-primary)]/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Voices ({profiles.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('takes')}
            className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
              tab === 'takes'
                ? 'bg-[var(--surface-active)] text-white shadow-xs ring-1 ring-[var(--brand-primary)]/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Takes ({takes.length})
          </button>
        </div>
      </div>

      {tab === 'voices' ? (
        <>
          <div className="space-y-2 border-b border-slate-800/60 p-2.5">
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute left-2.5 top-2 size-3.5 text-slate-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search voices…"
                className="h-7 w-full rounded-md border border-slate-800 bg-slate-900/80 pl-8 pr-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-[var(--brand-primary)]/60 focus:outline-none"
              />
            </div>
            <div className="flex gap-1">
              {(
                [
                  ['all', 'All'],
                  ['clone', 'Clone'],
                  ['design', 'Design'],
                  ['starred', 'Starred'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilter(id)}
                  className={`flex-1 rounded py-1 text-[11px] font-medium transition-colors ${
                    filter === id
                      ? 'bg-[var(--brand-primary)]/15 text-[var(--brand-tint)] ring-1 ring-[var(--brand-primary)]/40'
                      : 'bg-slate-900/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 space-y-1 overflow-y-auto p-2">
            {filteredProfiles.map((profile) => {
              const selected = profile.id === selectedVoiceId;
              const profilePlaybackId = `profile-${profile.id}`;
              const isProfPlaying = isPlaying && nowPlaying?.id === profilePlaybackId;
              return (
                <div
                  key={profile.id}
                  onClick={() => {
                    setSelectedVoiceId(profile.id);
                    if (profile.kind === 'design' && profile.vd_states) {
                      setDesignStates(profile.vd_states);
                      if (profile.seed) setDesignSeed(profile.seed);
                      if (profile.ref_text) setDesignScript(profile.ref_text);
                    }
                  }}
                  className={`group flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 transition-all ${
                    selected
                      ? 'border-[var(--brand-primary)]/50 bg-[var(--surface-active)] shadow-sm'
                      : 'border-transparent bg-slate-900/40 hover:border-slate-800 hover:bg-slate-900/80'
                  }`}
                >
                  <button
                    type="button"
                    title={isProfPlaying ? `Pause ${profile.name}` : `Play sample for ${profile.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      playAudio({
                        id: profilePlaybackId,
                        title: profile.name,
                        subtitle: `${profile.kind === 'clone' ? 'Cloned Voice' : 'Designed Voice'} · ${profile.language}`,
                        audioUrl: profile.audio_url,
                        durationSec: 5.4,
                        peaks: [0.3, 0.6, 0.8, 0.5, 0.9, 0.7, 0.4, 0.75, 0.6, 0.35],
                      });
                    }}
                    className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full transition-transform hover:scale-105 ${
                      isProfPlaying
                        ? 'bg-[var(--brand-primary)] text-slate-950'
                        : 'bg-[var(--brand-primary)]/15 text-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-slate-950'
                    }`}
                  >
                    {isProfPlaying ? (
                      <PauseIcon className="size-3.5 fill-current" />
                    ) : (
                      <PlayIcon className="size-3.5 fill-current" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-medium text-slate-100">
                        {profile.name}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-400">
                      <span
                        className={`rounded px-1 py-0.2 font-medium ${
                          profile.kind === 'clone'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-cyan-500/15 text-cyan-300'
                        }`}
                      >
                        {profile.kind === 'clone' ? 'Clone' : 'Design'}
                      </span>
                      <span className="truncate">{profile.instruct || profile.language}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Star profile"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleStarProfile(profile.id);
                    }}
                    className={`mt-0.5 rounded p-1 transition-colors ${
                      profile.starred
                        ? 'text-amber-400'
                        : 'text-slate-600 opacity-0 group-hover:opacity-100 hover:text-slate-300'
                    }`}
                  >
                    <StarIcon className={`size-3.5 ${profile.starred ? 'fill-current' : ''}`} />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="border-t border-slate-800/70 p-2">
            <button
              type="button"
              onClick={() => setRoute('/gallery')}
              className="flex w-full items-center justify-center gap-1.5 rounded-md border border-slate-800 bg-slate-900/80 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white"
            >
              <SparklesIcon className="size-3.5 text-[var(--brand-secondary)]" />
              <span>Browse Voice Library</span>
            </button>
          </div>
        </>
      ) : (
        <div className="flex-1 space-y-1.5 overflow-y-auto p-2">
          {takes.map((take) => {
            const takePlaybackId = `take-${take.id}`;
            const isTakePlaying = isPlaying && nowPlaying?.id === takePlaybackId;
            return (
              <div
                key={take.id}
                onClick={() =>
                  playAudio({
                    id: takePlaybackId,
                    title: take.title,
                    subtitle: `${take.voiceName} · ${take.language}`,
                    audioUrl: take.audioUrl,
                    durationSec: take.durationSec,
                    peaks: take.peaks,
                  })
                }
                className={`group flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 ${
                  isTakePlaying
                    ? 'border-[var(--brand-primary)]/50 bg-[var(--brand-primary)]/10'
                    : 'border-slate-800/60 bg-slate-900/40 hover:border-slate-700 hover:bg-slate-900/90'
                }`}
              >
                <div
                  className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full ${
                    isTakePlaying
                      ? 'bg-[var(--brand-primary)] text-slate-950'
                      : 'bg-[var(--brand-primary)]/15 text-[var(--brand-primary)]'
                  }`}
                >
                  {isTakePlaying ? (
                    <PauseIcon className="size-3.5 fill-current" />
                  ) : (
                    <PlayIcon className="size-3.5 fill-current" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium text-slate-100">{take.title}</div>
                  <div className="mt-0.5 line-clamp-1 text-[11px] text-slate-400">{take.text}</div>
                  <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-500">
                    <span>{take.voiceName}</span>
                    <span>·</span>
                    <span>{formatDuration(take.durationSec)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
}

export function NowPlayingDock() {
  const {
    nowPlaying,
    isPlaying,
    currentTime,
    duration,
    playbackRate,
    togglePlayPause,
    seekAudio,
    cyclePlaybackRate,
    closeNowPlaying,
  } = useStudio();

  if (!nowPlaying) return null;

  const progressRatio = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  return (
    <div
      role="region"
      aria-label="Now Playing Audio Player"
      className="flex flex-wrap sm:flex-nowrap min-h-14 shrink-0 items-center justify-between gap-2.5 sm:gap-4 border-t border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 px-3 sm:px-4 py-2 sm:py-0 backdrop-blur-xl text-zinc-900 dark:text-zinc-100"
    >
      <button
        type="button"
        onClick={togglePlayPause}
        aria-label={isPlaying ? 'Pause' : 'Play'}
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[var(--brand-primary)] to-[var(--brand-secondary)] text-white shadow-md transition-transform hover:scale-105 cursor-pointer"
      >
        {isPlaying ? (
          <PauseIcon className="size-4 fill-current" />
        ) : (
          <PlayIcon className="size-4 fill-current" />
        )}
      </button>

      <div className="min-w-0 flex-1 sm:w-48 md:w-52 sm:flex-none">
        <div className="truncate text-xs font-bold text-zinc-900 dark:text-zinc-100">
          {nowPlaying.title}
        </div>
        <div className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
          {nowPlaying.subtitle}
        </div>
      </div>

      <div className="flex min-w-0 w-full sm:w-auto sm:flex-1 items-center gap-2 sm:gap-3 order-3 sm:order-none">
        <span className="w-9 text-right text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
          {formatDuration(currentTime)}
        </span>
        <div
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            seekAudio(ratio * duration);
          }}
          className="relative flex h-8 flex-1 cursor-pointer items-center gap-[2px] overflow-hidden rounded px-1"
        >
          {nowPlaying.peaks.map((peak, i) => {
            const barRatio = i / nowPlaying.peaks.length;
            const active = barRatio <= progressRatio;
            return (
              <div
                key={i}
                style={{ height: `${Math.max(18, Math.round(peak * 100))}%` }}
                className={`flex-1 rounded-full transition-colors ${
                  active
                    ? 'bg-red-600 dark:bg-red-500'
                    : 'bg-zinc-300 dark:bg-zinc-700/70 hover:bg-zinc-400 dark:hover:bg-zinc-600'
                }`}
              />
            );
          })}
        </div>
        <span className="w-9 text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
          {formatDuration(duration)}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={cyclePlaybackRate}
          className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1 text-[11px] font-bold tabular-nums text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
          title="Playback speed"
        >
          {playbackRate}x
        </button>
        <a
          href={resolveMediaUrl(nowPlaying.audioUrl)}
          download={`${nowPlaying.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.wav`}
          className="flex size-7 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-900 dark:hover:text-white"
          title="Download WAV"
        >
          <DownloadIcon className="size-3.5" />
        </a>
        <button
          type="button"
          onClick={closeNowPlaying}
          aria-label="Close player"
          className="flex size-7 items-center justify-center rounded-lg text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
        >
          <XIcon className="size-3.5" />
        </button>
      </div>
    </div>
  );
}

function CommandPaletteModal() {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    setRoute,
    profiles,
    setSelectedVoiceId,
  } = useStudio();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (commandPaletteOpen) {
      setQuery('');
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [commandPaletteOpen]);

  if (!commandPaletteOpen) return null;

  const q = query.trim().toLowerCase();
  const matchedRoutes = ALL_DESTINATIONS.filter(
    (d) =>
      !q ||
      d.label.toLowerCase().includes(q) ||
      d.to.toLowerCase().includes(q) ||
      (d.keywords && d.keywords.toLowerCase().includes(q)),
  );
  const matchedProfiles = profiles.filter(
    (p) => !q || p.name.toLowerCase().includes(q) || p.instruct.toLowerCase().includes(q),
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 pt-20 backdrop-blur-xs"
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command Palette"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-xl border border-slate-800 bg-[var(--surface-elevated)] shadow-2xl ring-1 ring-white/10"
      >
        <div className="flex items-center gap-2.5 border-b border-slate-800 px-3.5 py-2.5">
          <SearchIcon className="size-4 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to workspace, tool, or voice profile…"
            className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          <kbd className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-400">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {matchedRoutes.length > 0 && (
            <div className="mb-2">
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Workspaces & Public Tools
              </div>
              {matchedRoutes.map((item) => (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => {
                    setRoute(item.to);
                    setCommandPaletteOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-slate-200 hover:bg-[var(--surface-active)] hover:text-white"
                >
                  <span className="flex items-center gap-2.5">
                    <item.Icon className="size-4 text-[var(--brand-primary)]" />
                    <span className="font-medium">{item.label}</span>
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">{item.to}</span>
                </button>
              ))}
            </div>
          )}

          {matchedProfiles.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Saved Voice Profiles
              </div>
              {matchedProfiles.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelectedVoiceId(p.id);
                    setRoute('/clone');
                    setCommandPaletteOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-slate-200 hover:bg-[var(--surface-active)] hover:text-white"
                >
                  <span className="flex items-center gap-2">
                    <UsersRoundIcon className="size-3.5 text-[var(--brand-secondary)]" />
                    <span className="font-medium">{p.name}</span>
                  </span>
                  <span className="text-[11px] text-slate-400">{p.language}</span>
                </button>
              ))}
            </div>
          )}

          {matchedRoutes.length === 0 && matchedProfiles.length === 0 && (
            <div className="py-8 text-center text-xs text-slate-500">
              No matching workspaces or voices found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PublicToolsEmbedModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { notify } = useStudio();
  if (!open) return null;

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://your-tools-site.com';
  const iframeSnippet = `<iframe
  src="${origin}/?tool=script-to-audio&embed=1"
  width="100%"
  height="680"
  style="border:1px solid rgba(148,163,184,0.2);border-radius:16px;background:#070B11;"
  allow="microphone; autoplay; clipboard-write"
></iframe>`;

  const apiSnippet = `// Free Public Script-to-Audio REST Endpoint
const res = await fetch("${origin}/api/clone-speech", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    text: "Enter any script in Urdu, English, or 646 languages...",
    language: "Urdu",
    speed: 1.0
  })
});
const { audioUrl, durationSec } = await res.json();`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Public Tools Site Integration"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-800 bg-[var(--surface-panel)] shadow-2xl ring-1 ring-white/10"
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-[var(--brand-primary)]/15 text-[var(--brand-primary)]">
              <GlobeIcon className="size-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                Public Web Tools Integration (Script-to-Audio & Voice Cloning)
              </h3>
              <p className="text-xs text-slate-400">
                Drop-in embed & REST API ready for your free public tools website.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <XIcon className="size-4" />
          </button>
        </div>

        <div className="space-y-4 p-5 text-xs">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-800/90 bg-slate-950/60 p-3">
              <div className="font-semibold text-[var(--brand-primary)]">Free Audience Ready</div>
              <p className="mt-1 text-[11px] text-slate-400">
                ZeroGPU + automatic 8-vCPU fallback supports unlimited public generations without API keys.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800/90 bg-slate-950/60 p-3">
              <div className="font-semibold text-cyan-400">4 Core Public Tools</div>
              <p className="mt-1 text-[11px] text-slate-400">
                Script-to-Audio, Zero-Shot Voice Cloning, Multi-Speaker Dialogue, and Audio-to-Text ASR.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800/90 bg-slate-950/60 p-3">
              <div className="font-semibold text-amber-400">White-Label Theming</div>
              <p className="mt-1 text-[11px] text-slate-400">
                Switch between Emerald Pulse, Cobalt Studio, and Sunset Amber via CSS variables.
              </p>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="font-semibold text-slate-200">
                1. Embeddable Widget Snippet (`&lt;iframe&gt;`)
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(iframeSnippet);
                  notify('Copied iframe embed code for your tools site');
                }}
                className="flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 hover:border-[var(--brand-primary)]"
              >
                <CopyIcon className="size-3" />
                <span>Copy Embed</span>
              </button>
            </div>
            <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] text-slate-300">
              {iframeSnippet}
            </pre>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="font-semibold text-slate-200">
                2. Direct Script-to-Audio JSON Endpoint (`/api/clone-speech`)
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(apiSnippet);
                  notify('Copied Script-to-Audio API snippet');
                }}
                className="flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 hover:border-[var(--brand-primary)]"
              >
                <CopyIcon className="size-3" />
                <span>Copy Fetch API</span>
              </button>
            </div>
            <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] text-slate-300">
              {apiSnippet}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    route,
    setRoute,
    sidebarCompact: sidebarCollapsed,
    setSidebarCompact: setSidebarCollapsed,
    contextSidebarOpen,
    setContextSidebarOpen,
    setCommandPaletteOpen,
    toastMessage: notification,
    notify,
  } = useStudio();

  const [theme, setTheme] = useState<BrandThemeId>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('voxwave_theme') as BrandThemeId | null;
      if (saved === 'emerald' || saved === 'cobalt' || saved === 'amber') return saved;
    }
    return 'emerald';
  });
  const [publicToolMode, setPublicToolMode] = useState<boolean>(false);
  const [embedModalOpen, setEmbedModalOpen] = useState<boolean>(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem('voxwave_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const hasContextSidebar = CONTEXT_SIDEBAR_ROUTES.has(route) && !publicToolMode;
  const currentDest = ALL_DESTINATIONS.find((d) => d.to === route) || VOICE_DESTINATIONS[0];

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [setCommandPaletteOpen]);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--surface-canvas)] text-slate-100 select-none">
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Primary Navigation Rail (Hidden in clean Public Tool Embed Mode) */}
        {!publicToolMode && (
          <nav
            aria-label="Workspace Navigation"
            className={`flex h-full shrink-0 flex-col border-r border-slate-800/80 bg-[var(--surface-sidebar)] transition-all duration-150 ${
              sidebarCollapsed ? 'w-14' : 'w-60'
            }`}
          >
            {/* Brand Header */}
            <div className="flex h-13 shrink-0 items-center justify-between border-b border-slate-800/70 px-3">
              {!sidebarCollapsed && (
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[var(--brand-primary)] to-[var(--brand-secondary)] text-slate-950 shadow-sm">
                    <AudioLinesIcon className="size-4 stroke-[2.4]" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-bold tracking-tight text-white">
                        VoxWave
                      </span>
                      <span className="rounded bg-[var(--brand-primary)]/15 px-1.5 py-0.2 font-mono text-[9px] font-semibold uppercase tracking-wider text-[var(--brand-tint)] ring-1 ring-[var(--brand-primary)]/30">
                        Tools
                      </span>
                    </div>
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                aria-label={sidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'}
                title={sidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'}
                className="flex size-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-900 hover:text-slate-100"
              >
                {sidebarCollapsed ? (
                  <PanelLeftOpenIcon className="size-4" />
                ) : (
                  <PanelLeftIcon className="size-4" />
                )}
              </button>
            </div>

            {/* Quick Command Search Button */}
            {!sidebarCollapsed && (
              <div className="px-2.5 pt-2.5">
                <button
                  type="button"
                  onClick={() => setCommandPaletteOpen(true)}
                  className="flex h-8 w-full items-center justify-between rounded-md border border-slate-800/90 bg-slate-900/70 px-2.5 text-xs text-slate-400 hover:border-slate-700 hover:text-slate-200"
                >
                  <span className="flex items-center gap-2">
                    <SearchIcon className="size-3.5" />
                    <span>Quick Jump…</span>
                  </span>
                  <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                    ⌘K
                  </kbd>
                </button>
              </div>
            )}

            {/* Scrollable Nav Destinations */}
            <div className="flex-1 space-y-2 overflow-y-auto px-2 py-2.5">
              <NavGroup
                title="Voice & Script Tools"
                groupTone="voices-group"
                Icon={FingerprintIcon}
                items={VOICE_DESTINATIONS}
                compact={sidebarCollapsed}
                currentRoute={route}
                onNavigate={setRoute}
              />
              <NavGroup
                title="Stories & Books"
                groupTone="stories-group"
                Icon={AudioLinesIcon}
                items={STORY_DESTINATIONS}
                compact={sidebarCollapsed}
                currentRoute={route}
                onNavigate={setRoute}
              />
              <NavGroup
                title="Video Dubbing"
                groupTone="dub-group"
                Icon={FilmIcon}
                items={DUB_DESTINATIONS}
                compact={sidebarCollapsed}
                currentRoute={route}
                onNavigate={setRoute}
              />

              <div className="my-1.5 border-t border-slate-800/70" />

              {!sidebarCollapsed && (
                <div className="px-2 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Utilities & API
                </div>
              )}
              <div className="space-y-0.5">
                {LATER_DESTINATIONS.map((item) => {
                  const active = item.to === route;
                  return (
                    <button
                      key={item.to}
                      type="button"
                      title={sidebarCollapsed ? item.label : undefined}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => setRoute(item.to)}
                      className={`workspace-nav-item flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-[12.5px] transition-colors ${
                        sidebarCollapsed ? 'justify-center px-0' : ''
                      } ${
                        active
                          ? 'bg-[var(--surface-active)] font-medium text-white ring-1 ring-inset ring-[var(--brand-primary)]/35'
                          : 'text-slate-400 hover:bg-slate-900/80 hover:text-slate-100'
                      }`}
                    >
                      <item.Icon
                        className="workspace-nav-icon size-4 shrink-0 text-slate-400"
                        data-tone={item.tone}
                        data-motion={item.motion}
                      />
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </button>
                  );
                })}
              </div>

              <div className="my-1.5 border-t border-slate-800/70" />

              <button
                type="button"
                onClick={() => setRoute('/settings')}
                aria-current={route === '/settings' ? 'page' : undefined}
                title={sidebarCollapsed ? 'Settings & Models' : undefined}
                className={`workspace-nav-item flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-[12.5px] transition-colors ${
                  sidebarCollapsed ? 'justify-center px-0' : ''
                } ${
                  route === '/settings'
                    ? 'bg-[var(--surface-active)] font-medium text-white ring-1 ring-inset ring-[var(--brand-primary)]/35'
                    : 'text-slate-400 hover:bg-slate-900/80 hover:text-slate-100'
                }`}
              >
                <SettingsIcon
                  className="workspace-nav-icon size-4 shrink-0 text-slate-400"
                  data-tone="settings"
                  data-motion="turn"
                />
                {!sidebarCollapsed && <span className="truncate">Settings & Models</span>}
              </button>
            </div>

            {/* Bottom Engine & Hardware Status Bar */}
            <StatusBar compact={sidebarCollapsed} />
          </nav>
        )}

        {/* Secondary Voices Context Sidebar (Clone / Design / Personas) */}
        {hasContextSidebar && contextSidebarOpen && <VoicesContextSidebar />}

        {/* Main Workspace Content Area */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[var(--surface-canvas)]">
          {/* Top Workspace Header */}
          <header className="flex h-13 shrink-0 items-center justify-between border-b border-slate-800/70 bg-[var(--surface-sidebar)]/80 px-5 backdrop-blur-md">
            <div className="flex items-center gap-3 min-w-0">
              {publicToolMode && (
                <div className="flex items-center gap-2 pr-2 border-r border-slate-800">
                  <div className="flex size-6 items-center justify-center rounded-md bg-gradient-to-br from-[var(--brand-primary)] to-[var(--brand-secondary)] text-slate-950">
                    <AudioLinesIcon className="size-3.5 stroke-[2.5]" />
                  </div>
                  <span className="text-xs font-bold tracking-tight text-white">VoxWave Tools</span>
                </div>
              )}
              {!publicToolMode && CONTEXT_SIDEBAR_ROUTES.has(route) && (
                <button
                  type="button"
                  onClick={() => setContextSidebarOpen(!contextSidebarOpen)}
                  aria-label="Toggle Voices Sidebar"
                  title="Toggle Voices & Takes Sidebar"
                  className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium transition-colors ${
                    contextSidebarOpen
                      ? 'border-[var(--brand-primary)]/40 bg-[var(--brand-primary)]/15 text-[var(--brand-tint)]'
                      : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <UsersRoundIcon className="size-3.5" />
                  <span>Voices</span>
                </button>
              )}
              <div className="flex items-center gap-2 min-w-0">
                <currentDest.Icon
                  className="workspace-nav-icon size-4 shrink-0 text-[var(--brand-primary)]"
                  data-tone={currentDest.tone}
                />
                <h1 className="truncate text-sm font-bold tracking-tight text-white">
                  {currentDest.label}
                </h1>
              </div>

              {/* Public Tools Quick-Switch Pills when in Public Web Tool Mode */}
              {publicToolMode && (
                <div className="hidden md:flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/90 p-0.5 ml-2">
                  {(
                    [
                      ['/pdf-tools', 'PDF Tools Suite'],
                      ['/clone', 'Script to Audio & Clone'],
                      ['/design', 'Voice Designer'],
                      ['/stories', 'Multi-Voice Script'],
                      ['/transcriptions', 'Audio to Text'],
                    ] as const
                  ).map(([to, label]) => (
                    <button
                      key={to}
                      type="button"
                      onClick={() => setRoute(to)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        route === to
                          ? 'bg-[var(--surface-active)] text-white ring-1 ring-[var(--brand-primary)]/40'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {notification && (
                <div
                  role="status"
                  className="animate-fade-in hidden lg:flex items-center gap-1.5 rounded-md border border-[var(--brand-primary)]/40 bg-[var(--surface-accent-subtle)] px-3 py-1 text-xs font-medium text-[var(--brand-tint)] shadow-sm"
                >
                  <SparklesIcon className="size-3.5 text-[var(--brand-primary)]" />
                  <span className="max-w-xs truncate">{notification}</span>
                </div>
              )}

              {/* Live Brand Theme Switcher */}
              <div
                className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/90 p-1"
                role="group"
                aria-label="Brand Theme Switcher"
              >
                <PaletteIcon className="ml-1.5 mr-0.5 size-3.5 text-slate-400" />
                {THEME_OPTIONS.map((t) => {
                  const active = theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setTheme(t.id);
                        notify(`Switched brand theme to ${t.label}`);
                      }}
                      title={`Switch theme to ${t.label}`}
                      className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium transition-all ${
                        active
                          ? 'bg-[var(--surface-active)] text-white shadow-xs ring-1 ring-[var(--brand-primary)]/40'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span className={`size-2 rounded-full ${t.dot}`} />
                      <span className="hidden sm:inline">{t.label.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>

              {/* Public Web Tool View Toggle */}
              <button
                type="button"
                onClick={() => {
                  setPublicToolMode((v) => !v);
                  notify(
                    !publicToolMode
                      ? 'Switched to standalone Public Web Tool layout'
                      : 'Restored full Studio workspace navigation',
                  );
                }}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  publicToolMode
                    ? 'border-[var(--brand-primary)]/50 bg-[var(--brand-primary)]/15 text-[var(--brand-tint)]'
                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
                title="Preview clean standalone layout for your public web tools site"
              >
                <GlobeIcon className="size-3.5 text-[var(--brand-primary)]" />
                <span className="hidden md:inline">
                  {publicToolMode ? 'Exit Web Tool View' : 'Public Tool View'}
                </span>
              </button>

              {/* Embed & Public API Modal Trigger */}
              <button
                type="button"
                onClick={() => setEmbedModalOpen(true)}
                className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-[var(--brand-primary)]/50 hover:text-white"
                title="Get iframe embed & REST API snippet for your tools website"
              >
                <CodeXmlIcon className="size-3.5 text-[var(--brand-secondary)]" />
                <span className="hidden sm:inline">Embed / API</span>
              </button>
            </div>
          </header>

          {/* Active Workspace Body */}
          <main className="min-h-0 flex-1 overflow-y-auto select-text">{children}</main>
        </div>
      </div>

      {/* Persistent Bottom Audio Player Dock */}
      <NowPlayingDock />

      {/* Global Command Palette Modal */}
      <CommandPaletteModal />

      {/* Public Tools Embed & API Modal */}
      <PublicToolsEmbedModal open={embedModalOpen} onClose={() => setEmbedModalOpen(false)} />
    </div>
  );
}
