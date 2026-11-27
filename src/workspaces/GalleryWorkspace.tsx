import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DatabaseIcon,
  DownloadIcon,
  LibraryIcon,
  PauseIcon,
  PlayIcon,
  SearchIcon,
  SparklesIcon,
  StarIcon,
  Trash2Icon,
  UploadIcon,
  UsersRoundIcon,
  XIcon,
} from 'lucide-react';
import { useStudio } from '@/context/StudioContext';
import { SearchableSelect } from '@/components/SearchableSelect';
import { ARCHETYPE_CATALOG, USE_CASE_CATEGORIES, VOICE_DESIGN_OPTIONS } from '@/data/taxonomy';
import { synthesizeSpeechWav } from '@/utils/audioSynth';
import type { ArchetypeItem } from '@/types/voicestudio';

export function GalleryWorkspace() {
  const {
    nowPlaying,
    isPlaying,
    playAudio,
    setDesignStates,
    setDesignLanguage,
    setRoute,
    addProfile,
    notify,
  } = useStudio();

  const [tier, setTier] = useState<'featured' | 'all' | 'favorites'>('featured');
  const [useCase, setUseCase] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [genderFilter, setGenderFilter] = useState<string>('all');
  const [ageFilter, setAgeFilter] = useState<string>('all');
  const [pitchFilter, setPitchFilter] = useState<string>('all');
  const [langFilter, setLangFilter] = useState<string>('all');
  const [favorites, setFavorites] = useState<Set<string>>(
    () => new Set(['feat_00_the_librarian', 'feat_08_captain_crusty', 'feat_13_the_podcaster']),
  );
  const [page, setPage] = useState<number>(1);
  const [perPage, setPerPage] = useState<number>(12);

  const filteredArchetypes = useMemo(() => {
    return ARCHETYPE_CATALOG.filter((item) => {
      if (tier === 'featured' && !item.is_featured) return false;
      if (tier === 'favorites' && !favorites.has(item.id)) return false;
      if (useCase !== 'all' && item.use_case !== useCase) return false;
      if (genderFilter !== 'all' && item.facets.gender !== genderFilter) return false;
      if (ageFilter !== 'all' && item.facets.age !== ageFilter) return false;
      if (pitchFilter !== 'all' && item.facets.pitch !== pitchFilter) return false;
      if (langFilter !== 'all' && item.language !== langFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.instruct.toLowerCase().includes(q) ||
          item.language.toLowerCase().includes(q) ||
          item.sample_script.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tier, useCase, genderFilter, ageFilter, pitchFilter, langFilter, search, favorites]);

  const totalPages = Math.max(1, Math.ceil(filteredArchetypes.length / perPage));
  const safePage = Math.min(page, totalPages);
  const paginatedArchetypes = useMemo(() => {
    const start = (safePage - 1) * perPage;
    return filteredArchetypes.slice(start, start + perPage);
  }, [filteredArchetypes, safePage, perPage]);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handlePreviewArchetype = (item: ArchetypeItem) => {
    const archetypePlaybackId = `archetype-${item.id}`;
    if (item.preview_url) {
      playAudio({
        id: archetypePlaybackId,
        title: `${item.name} (${item.language})`,
        subtitle: item.instruct,
        audioUrl: item.preview_url,
        durationSec: 6.2,
        peaks: [0.35, 0.75, 0.55, 0.9, 0.65, 0.85, 0.4, 0.7, 0.5, 0.3],
      });
    } else {
      const synth = synthesizeSpeechWav({
        text: item.sample_script,
        instruct: item.instruct,
        seed: 42,
      });
      playAudio({
        id: archetypePlaybackId,
        title: `${item.name} (${item.language})`,
        subtitle: item.instruct,
        audioUrl: synth.audioUrl,
        durationSec: synth.durationSec,
        peaks: synth.peaks,
      });
    }
  };

  const handleUseVoice = (item: ArchetypeItem) => {
    addProfile({
      name: item.name,
      kind: 'design',
      language: item.language,
      ref_text: item.sample_script,
      instruct: item.instruct,
      seed: 42,
      vd_states: { ...item.attrs },
      audio_url:
        item.preview_url ||
        '/samples/voice_design/demo_voice_design_audiobook_uk_narrator.wav',
      starred: true,
    });
    setDesignStates({ ...item.attrs });
    setDesignLanguage(item.language);
    setRoute('/design');
    notify(`Loaded "${item.name}" into Voice Design & saved to Voice Storage`);
  };

  const availableLanguages = useMemo(
    () => ['all', ...Array.from(new Set(ARCHETYPE_CATALOG.map((a) => a.language)))],
    [],
  );

  return (
    <div className="mx-auto max-w-7xl w-full space-y-5 p-1 sm:p-3 lg:p-4">
      {/* Header & Tier Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-red-600/10 dark:bg-red-500/15 text-red-600 dark:text-red-400">
            <LibraryIcon className="size-5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-zinc-900 dark:text-zinc-100">
              Voice Archetype Library ({filteredArchetypes.length} of {ARCHETYPE_CATALOG.length} Voices)
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Designed voices built from the validated voice-design taxonomy — ready for immediate synthesis.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-950 p-1">
          {(
            [
              ['featured', 'Featured (51)'],
              ['all', `Browse All (${ARCHETYPE_CATALOG.length})`],
              ['favorites', `Favorites (${favorites.size})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTier(id);
                setPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                tier === id
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-2xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Use-Case Category Filter Tabs */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => {
            setUseCase('all');
            setPage(1);
          }}
          className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
            useCase === 'all'
              ? 'border-red-500/50 bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-300'
              : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-900 dark:hover:text-zinc-200'
          }`}
        >
          All Categories
        </button>
        {USE_CASE_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              setUseCase(cat.id);
              setPage(1);
            }}
            className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              useCase === cat.id
                ? 'border-red-500/50 bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-300'
                : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Facet Filter Bar */}
      <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-3.5 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <SearchIcon className="pointer-events-none absolute left-3 top-2.5 size-3.5 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search voice name, accent, instruct…"
            className="h-9 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 pl-8 pr-7 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-red-500 focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setPage(1);
              }}
              className="absolute right-2.5 top-2.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
            >
              <XIcon className="size-3.5" />
            </button>
          )}
        </div>
        <SearchableSelect
          value={genderFilter}
          onChange={(v) => {
            setGenderFilter(v);
            setPage(1);
          }}
          options={[
            { value: 'all', label: 'All Genders' },
            { value: 'female', label: 'Female' },
            { value: 'male', label: 'Male' },
          ]}
          ariaLabel="Filter by Gender"
          searchable={false}
        />
        <SearchableSelect
          value={ageFilter}
          onChange={(v) => {
            setAgeFilter(v);
            setPage(1);
          }}
          options={[
            { value: 'all', label: 'All Ages' },
            ...VOICE_DESIGN_OPTIONS.Age.filter((a) => a !== 'Auto').map((a) => ({
              value: a,
              label: a,
            })),
          ]}
          ariaLabel="Filter by Age"
          searchable={false}
        />
        <SearchableSelect
          value={pitchFilter}
          onChange={(v) => {
            setPitchFilter(v);
            setPage(1);
          }}
          options={[
            { value: 'all', label: 'All Pitches' },
            ...VOICE_DESIGN_OPTIONS.Pitch.filter((p) => p !== 'Auto').map((p) => ({
              value: p,
              label: p,
            })),
          ]}
          ariaLabel="Filter by Pitch"
          searchable={false}
        />
        <SearchableSelect
          value={langFilter}
          onChange={(v) => {
            setLangFilter(v);
            setPage(1);
          }}
          options={availableLanguages.map((l) => ({
            value: l,
            label: l === 'all' ? 'All Languages' : l,
          }))}
          ariaLabel="Filter by Language"
        />
      </div>

      {/* Archetype Cards Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {paginatedArchetypes.map((item) => {
          const isFav = favorites.has(item.id);
          const isItemPlaying = isPlaying && nowPlaying?.id === `archetype-${item.id}`;
          return (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-2xs transition-all hover:border-zinc-300 dark:hover:border-zinc-700"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                        {item.name}
                      </span>
                      {item.is_featured && (
                        <span className="text-[11px] font-semibold text-red-600 dark:text-red-400">
                          · Featured
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                      <span>{item.language}</span>
                      <span>·</span>
                      <span className="capitalize">{item.use_case}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Star archetype"
                    onClick={() => toggleFavorite(item.id)}
                    className={`rounded-lg p-1 cursor-pointer ${
                      isFav
                        ? 'text-amber-500 dark:text-amber-400'
                        : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
                    }`}
                  >
                    <StarIcon className={`size-4 ${isFav ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <p className="mt-2.5 line-clamp-2 text-xs italic text-zinc-600 dark:text-zinc-400">
                  “{item.sample_script}”
                </p>

                <div className="mt-2.5 font-mono text-[10px] text-orange-600 dark:text-orange-400">
                  {item.instruct}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-zinc-200/80 dark:border-zinc-800 pt-3">
                <button
                  type="button"
                  onClick={() => handlePreviewArchetype(item)}
                  className="flex items-center gap-1.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-1.5 text-xs font-bold text-zinc-800 dark:text-zinc-200 hover:border-red-400 dark:hover:border-red-500/50 cursor-pointer"
                >
                  {isItemPlaying ? (
                    <PauseIcon className="size-3.5 fill-current text-red-600 dark:text-red-400" />
                  ) : (
                    <PlayIcon className="size-3.5 fill-current text-red-600 dark:text-red-400" />
                  )}
                  <span>{isItemPlaying ? 'Pause' : 'Preview'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleUseVoice(item)}
                  className="flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs transition-colors cursor-pointer"
                >
                  <span>Use Voice</span>
                  <ArrowRightIcon className="size-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Numbered Pagination Footer */}
      {filteredArchetypes.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="text-zinc-600 dark:text-zinc-400 tabular-nums">
              Showing {(safePage - 1) * perPage + 1}–
              {Math.min(safePage * perPage, filteredArchetypes.length)} of{' '}
              {filteredArchetypes.length} voices
            </span>
            <SearchableSelect
              value={String(perPage)}
              onChange={(val) => {
                setPerPage(Number(val) || 12);
                setPage(1);
              }}
              options={[
                { value: '12', label: '12 / page' },
                { value: '24', label: '24 / page' },
                { value: '48', label: '48 / page' },
              ]}
              ariaLabel="Archetypes per page"
              size="sm"
              searchable={false}
              className="w-28"
            />
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeftIcon className="size-3.5" />
              <span>Previous</span>
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
              .map((p, idx, arr) => {
                const prev = arr[idx - 1];
                return (
                  <React.Fragment key={p}>
                    {prev !== undefined && p - prev > 1 && (
                      <span className="px-1 text-zinc-400">…</span>
                    )}
                    <button
                      type="button"
                      onClick={() => setPage(p)}
                      className={`h-8 min-w-8 rounded-lg px-2 text-xs font-bold tabular-nums cursor-pointer ${
                        safePage === p
                          ? 'bg-red-600 text-white shadow-2xs'
                          : 'border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800'
                      }`}
                    >
                      {p}
                    </button>
                  </React.Fragment>
                );
              })}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRightIcon className="size-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function PersonasWorkspace() {
  const {
    profiles,
    selectedVoiceId,
    setSelectedVoiceId,
    addProfile,
    updateProfile,
    deleteProfile,
    toggleStarProfile,
    canModifyProfile,
    toggleProfileVisibility,
    nowPlaying,
    isPlaying,
    playAudio,
    setRoute,
    notify,
  } = useStudio();

  const importInputRef = useRef<HTMLInputElement>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState<string>('');
  const [editInstruct, setEditInstruct] = useState<string>('');

  // Search, Filter, Sort & Pagination State for Saved Voices Storage
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [kindFilter, setKindFilter] = useState<
    'all' | 'mine' | 'builtin' | 'clone' | 'design' | 'starred'
  >('all');
  const [langFilter, setLangFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'starred' | 'newest' | 'name' | 'language'>('starred');
  const [page, setPage] = useState<number>(1);
  const [perPage, setPerPage] = useState<number>(6);

  const availableLanguages = useMemo(() => {
    const langs = Array.from(new Set(profiles.map((p) => p.language).filter(Boolean)));
    return ['all', ...langs];
  }, [profiles]);

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = profiles.filter((p) => {
      const isSys =
        p.locked === true ||
        p.visibility === 'system' ||
        p.id === 'clone_babar_azam' ||
        p.id === 'demo_clone' ||
        p.id.startsWith('feat_');
      if (kindFilter === 'mine' && !canModifyProfile(p)) return false;
      if (kindFilter === 'builtin' && !isSys) return false;
      if (kindFilter === 'clone' && p.kind !== 'clone') return false;
      if (kindFilter === 'design' && p.kind !== 'design') return false;
      if (kindFilter === 'starred' && !p.starred) return false;
      if (langFilter !== 'all' && p.language !== langFilter) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.language.toLowerCase().includes(q) ||
          (p.instruct || '').toLowerCase().includes(q) ||
          (p.ref_text || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'starred') {
        if (Boolean(b.starred) !== Boolean(a.starred)) {
          return b.starred ? 1 : -1;
        }
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      if (sortBy === 'newest') {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      if (sortBy === 'name') {
        return a.name.localeCompare(b.name);
      }
      return a.language.localeCompare(b.language);
    });
  }, [profiles, searchQuery, kindFilter, langFilter, sortBy, canModifyProfile]);

  const totalPages = Math.max(1, Math.ceil(filteredProfiles.length / perPage));
  const safePage = Math.min(page, totalPages);
  const paginatedProfiles = useMemo(() => {
    const start = (safePage - 1) * perPage;
    return filteredProfiles.slice(start, start + perPage);
  }, [filteredProfiles, safePage, perPage]);

  const handleExportPersonaBundle = (p: (typeof profiles)[0]) => {
    const bundle = {
      format: 'ovsvoice/1.0',
      exported_at: new Date().toISOString(),
      profile: p,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${p.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.ovsvoice.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Exported portable .ovsvoice bundle for "${p.name}"`);
  };

  const handleExportAllVoices = () => {
    const bundle = {
      format: 'ovsvoice-collection/1.0',
      exported_at: new Date().toISOString(),
      count: profiles.length,
      profiles,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `voicestudio_saved_voices_backup_${profiles.length}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Exported backup of all ${profiles.length} saved voice profiles`);
  };

  const handleImportBundle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed.profiles)) {
          for (const prof of parsed.profiles) {
            if (prof?.name) {
              addProfile({
                name: `${prof.name}`,
                kind: prof.kind === 'design' ? 'design' : 'clone',
                language: prof.language || 'English',
                ref_text: prof.ref_text || '',
                instruct: prof.instruct || '',
                seed: prof.seed || 42,
                vd_states: prof.vd_states,
                audio_url: prof.audio_url || '/samples/demo_voice.wav',
                starred: Boolean(prof.starred),
                visibility: 'private',
              });
            }
          }
          notify(`Imported ${parsed.profiles.length} voice profiles into your Private Vault`);
          return;
        }
        const prof = parsed.profile || parsed;
        if (prof && prof.name) {
          addProfile({
            name: `${prof.name} (Imported)`,
            kind: prof.kind === 'design' ? 'design' : 'clone',
            language: prof.language || 'English',
            ref_text: prof.ref_text || '',
            instruct: prof.instruct || '',
            seed: prof.seed || 42,
            vd_states: prof.vd_states,
            audio_url: prof.audio_url || '/samples/demo_voice.wav',
            starred: true,
            visibility: 'private',
          });
        }
      } catch {
        notify('Invalid .ovsvoice persona bundle file');
      }
    };
    reader.readAsText(file);
  };

  const myVaultCount = profiles.filter((p) => canModifyProfile(p)).length;
  const builtInCount = profiles.filter(
    (p) =>
      p.locked === true ||
      p.visibility === 'system' ||
      p.id === 'clone_babar_azam' ||
      p.id === 'demo_clone' ||
      p.id.startsWith('feat_'),
  ).length;
  const cloneCount = profiles.filter((p) => p.kind === 'clone').length;
  const designCount = profiles.filter((p) => p.kind === 'design').length;
  const starredCount = profiles.filter((p) => p.starred).length;

  return (
    <div className="mx-auto max-w-7xl w-full space-y-5 p-1 sm:p-3 lg:p-4">
      {/* Header & Storage Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-red-600/10 dark:bg-red-500/15 text-red-600 dark:text-red-400">
            <UsersRoundIcon className="size-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-zinc-100">
                Saved Voice Profiles &amp; Cloud Storage ({filteredProfiles.length} of {profiles.length})
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <DatabaseIcon className="size-3.5" />
                <span>Vault Protected</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
              Built-in voices ({builtInCount}) are locked &amp; permanent. Your custom voices ({myVaultCount}) can only be edited or deleted by your Browser Vault Key.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={importInputRef}
            type="file"
            accept=".json,.ovsvoice"
            onChange={handleImportBundle}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="flex items-center gap-1.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs font-bold text-zinc-800 dark:text-zinc-200 hover:border-zinc-400 dark:hover:border-zinc-600 cursor-pointer"
          >
            <UploadIcon className="size-3.5 text-orange-500" />
            <span>Import .ovsvoice</span>
          </button>
          <button
            type="button"
            onClick={handleExportAllVoices}
            className="flex items-center gap-1.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs font-bold text-zinc-800 dark:text-zinc-200 hover:border-zinc-400 dark:hover:border-zinc-600 cursor-pointer"
          >
            <DownloadIcon className="size-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Backup All ({profiles.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setRoute('/design')}
            className="flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-bold text-white shadow-2xs cursor-pointer"
          >
            <SparklesIcon className="size-3.5" />
            <span>Design New Voice</span>
          </button>
        </div>
      </div>

      {/* Search, Filter & Sort Toolbar */}
      <div className="space-y-3 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-6">
            <SearchIcon className="pointer-events-none absolute left-3 top-2.5 size-4 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search voice name, language, transcript, or traits…"
              aria-label="Search saved voice profiles"
              className="h-9 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 pl-9 pr-8 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-red-500 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setPage(1);
                }}
                className="absolute right-2.5 top-2.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <XIcon className="size-4" />
              </button>
            )}
          </div>

          <div className="lg:col-span-3">
            <SearchableSelect
              value={langFilter}
              onChange={(val) => {
                setLangFilter(val);
                setPage(1);
              }}
              options={availableLanguages.map((l) => ({
                value: l,
                label: l === 'all' ? 'All Languages' : l,
              }))}
              ariaLabel="Filter voices by language"
              searchable={false}
            />
          </div>

          <div className="lg:col-span-3">
            <SearchableSelect
              value={sortBy}
              onChange={(val) => setSortBy(val as typeof sortBy)}
              options={[
                { value: 'starred', label: 'Sort: Starred First' },
                { value: 'newest', label: 'Sort: Newest First' },
                { value: 'name', label: 'Sort: Name (A–Z)' },
                { value: 'language', label: 'Sort: Language' },
              ]}
              ariaLabel="Sort saved voices"
              searchable={false}
            />
          </div>
        </div>

        {/* Ownership & Kind Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['all', `All Voices (${profiles.length})`],
              ['mine', `My Vault Voices (${myVaultCount})`],
              ['builtin', `Built-in Protected (${builtInCount})`],
              ['clone', `Cloned (${cloneCount})`],
              ['design', `Designed (${designCount})`],
              ['starred', `★ Starred (${starredCount})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setKindFilter(id);
                setPage(1);
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                kindFilter === id
                  ? 'bg-red-600 text-white shadow-2xs'
                  : 'border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-red-500/40'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Paginated Voice Cards Grid */}
      {paginatedProfiles.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/40 p-8 text-center space-y-2">
          <p className="text-sm sm:text-base font-bold text-zinc-800 dark:text-zinc-200">
            No saved voices match your search or filter
          </p>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
            Clear your active filters or clone a new voice profile to add it to your Browser Vault.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setKindFilter('all');
              setLangFilter('all');
              setPage(1);
            }}
            className="mt-1 inline-flex items-center gap-1 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {paginatedProfiles.map((p) => {
            const isEditing = editingId === p.id;
            const profilePlaybackId = `profile-${p.id}`;
            const isProfPlaying = isPlaying && nowPlaying?.id === profilePlaybackId;
            const isOwner = canModifyProfile(p);
            const isSys =
              p.locked === true ||
              p.visibility === 'system' ||
              p.id === 'clone_babar_azam' ||
              p.id === 'demo_clone' ||
              p.id.startsWith('feat_');

            return (
              <div
                key={p.id}
                className={`rounded-2xl border p-4 sm:p-5 transition-colors ${
                  selectedVoiceId === p.id
                    ? 'border-red-500/60 bg-red-50/50 dark:bg-red-950/20 shadow-xs'
                    : 'border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      aria-label={isProfPlaying ? `Pause ${p.name}` : `Play ${p.name}`}
                      onClick={() =>
                        playAudio({
                          id: profilePlaybackId,
                          title: p.name,
                          subtitle: `${p.kind} · ${p.language}`,
                          audioUrl:
                            p.id === 'clone_babar_azam'
                              ? '/api/reference/babar-clean.wav'
                              : p.audio_url,
                          durationSec: 5.8,
                          peaks: [0.4, 0.7, 0.55, 0.85, 0.6, 0.9, 0.5, 0.75],
                        })
                      }
                      className={`flex size-10 shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer ${
                        isProfPlaying
                          ? 'bg-red-600 text-white shadow-md'
                          : 'bg-red-500/15 text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white'
                      }`}
                    >
                      {isProfPlaying ? (
                        <PauseIcon className="size-4 fill-current" />
                      ) : (
                        <PlayIcon className="size-4 fill-current" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-100">
                          {p.name}
                        </span>
                        <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                          · {p.kind === 'clone' ? 'Cloned' : 'Designed'} · {p.language}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        {isSys ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-zinc-800 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-700">
                            🔒 Built-in · Protected
                          </span>
                        ) : isOwner ? (
                          <button
                            type="button"
                            onClick={() => toggleProfileVisibility(p.id)}
                            title="Click to switch between Private (Only Your Browser) and Public Community (Read-Only for others)"
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold border transition-colors cursor-pointer ${
                              p.visibility === 'public'
                                ? 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25 hover:bg-blue-500/20'
                                : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25 hover:bg-emerald-500/20'
                            }`}
                          >
                            {p.visibility === 'public'
                              ? '🌐 My Voice · Public (Click to Make Private)'
                              : '🔒 My Vault · Private (Click to Share)'}
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300 border border-amber-500/25">
                            🌐 Community Shared · Read-Only ({p.ownerBadge || 'Creator'})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleStarProfile(p.id)}
                      className={`rounded-lg p-1.5 cursor-pointer ${
                        p.starred
                          ? 'text-amber-500 dark:text-amber-400'
                          : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
                      }`}
                    >
                      <StarIcon className={`size-4 ${p.starred ? 'fill-current' : ''}`} />
                    </button>
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => deleteProfile(p.id)}
                        title="Delete your custom voice profile"
                        className="rounded-lg p-1.5 text-zinc-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                      >
                        <Trash2Icon className="size-4" />
                      </button>
                    )}
                  </div>
                </div>

                <p
                  dir={/[\u0600-\u06FF]/.test(p.ref_text || '') ? 'auto' : undefined}
                  className="mt-3 line-clamp-2 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400"
                >
                  “{p.ref_text}”
                </p>

                {isEditing && isOwner ? (
                  <div className="mt-3 space-y-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="h-9 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100"
                    />
                    <input
                      type="text"
                      value={editInstruct}
                      onChange={(e) => setEditInstruct(e.target.value)}
                      className="h-9 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 font-mono text-xs text-zinc-900 dark:text-zinc-200"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateProfile(p.id, {
                            name: editName.trim() || p.name,
                            instruct: editInstruct.trim(),
                          });
                          setEditingId(null);
                          notify('Updated voice profile');
                        }}
                        className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/80 dark:border-zinc-800 pt-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedVoiceId(p.id);
                          setRoute('/clone');
                          if (
                            typeof window !== 'undefined' &&
                            window.location.pathname !== '/tools/voice-cloning'
                          ) {
                            window.history.pushState({}, '', '/tools/voice-cloning');
                            window.dispatchEvent(new PopStateEvent('popstate'));
                          }
                        }}
                        className="rounded-lg bg-red-600 hover:bg-red-700 px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        Open in Clone
                      </button>
                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(p.id);
                            setEditName(p.name);
                            setEditInstruct(p.instruct);
                          }}
                          className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                        >
                          Edit
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleExportPersonaBundle(p)}
                      className="flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                    >
                      <DownloadIcon className="size-3.5" />
                      <span>Export .ovsvoice</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Numbered Pagination Bar for Saved Voices */}
      {filteredProfiles.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="text-zinc-600 dark:text-zinc-400 tabular-nums">
              Showing {(safePage - 1) * perPage + 1}–
              {Math.min(safePage * perPage, filteredProfiles.length)} of{' '}
              {filteredProfiles.length} saved voices
            </span>
            <SearchableSelect
              value={String(perPage)}
              onChange={(val) => {
                setPerPage(Number(val) || 6);
                setPage(1);
              }}
              options={[
                { value: '6', label: '6 / page' },
                { value: '12', label: '12 / page' },
                { value: '24', label: '24 / page' },
              ]}
              ariaLabel="Saved voices per page"
              size="sm"
              searchable={false}
              className="w-28"
            />
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeftIcon className="size-3.5" />
              <span>Previous</span>
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
              .map((p, idx, arr) => {
                const prev = arr[idx - 1];
                return (
                  <React.Fragment key={p}>
                    {prev !== undefined && p - prev > 1 && (
                      <span className="px-1 text-zinc-400">…</span>
                    )}
                    <button
                      type="button"
                      onClick={() => setPage(p)}
                      className={`h-8 min-w-8 rounded-lg px-2 text-xs font-bold tabular-nums cursor-pointer ${
                        safePage === p
                          ? 'bg-red-600 text-white shadow-2xs'
                          : 'border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800'
                      }`}
                    >
                      {p}
                    </button>
                  </React.Fragment>
                );
              })}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRightIcon className="size-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
