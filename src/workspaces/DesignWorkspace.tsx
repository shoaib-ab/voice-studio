import React, { useState } from 'react';
import {
  BookmarkPlusIcon,
  CheckIcon,
  PlayIcon,
  RefreshCwIcon,
  SparklesIcon,
  WandSparklesIcon,
} from 'lucide-react';
import { useStudio } from '@/context/StudioContext';
import { SearchableSelect } from '@/components/SearchableSelect';
import {
  CATEGORY_ORDER,
  DEFAULT_VD_STATES,
  PERSONALITY_PRESETS,
  SUPPORTED_LANGUAGES,
  VOICE_DESIGN_OPTIONS,
  buildInstructFromAttributes,
  describeVoiceToAttributes,
} from '@/data/taxonomy';
import type { VoiceDesignAttributes } from '@/types/voicestudio';

export function DesignWorkspace() {
  const {
    designScript,
    setDesignScript,
    designStates,
    setDesignStates,
    designSeed,
    setDesignSeed,
    designLanguage,
    setDesignLanguage,
    addProfile,
    createSynthesisTake,
    playAudio,
    notify,
  } = useStudio();

  const [naturalPrompt, setNaturalPrompt] = useState<string>(
    'A warm middle-aged British woman with a low pitch voice',
  );
  const [matchedInfo, setMatchedInfo] = useState<{
    matched: Record<string, string>;
    unmatched: string[];
  } | null>(null);
  const [profileName, setProfileName] = useState<string>('');
  const [showSaveModal, setShowSaveModal] = useState<boolean>(false);
  const [isSynthesizing, setIsSynthesizing] = useState<boolean>(false);

  const activeInstruct = buildInstructFromAttributes(designStates);
  const demoPresets = PERSONALITY_PRESETS.filter((p) => p.is_demo);

  const handleMapDescription = () => {
    const res = describeVoiceToAttributes(naturalPrompt);
    setDesignStates(res.attrs);
    setMatchedInfo({ matched: res.matched, unmatched: res.unmatched });
    notify(`Extracted taxonomy recipe: ${res.instruct || 'Neutral Auto'}`);
  };

  const handleAttributeChange = (key: keyof VoiceDesignAttributes, val: string) => {
    setMatchedInfo(null);
    setDesignStates((prev) => {
      const next = { ...prev, [key]: val };
      if (key === 'EnglishAccent' && val !== 'Auto') {
        next.ChineseDialect = 'Auto';
      } else if (key === 'ChineseDialect' && val !== 'Auto') {
        next.EnglishAccent = 'Auto';
      }
      return next;
    });
  };

  const handleSaveAsProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const name = profileName.trim();
    if (!name) return;
    addProfile({
      name,
      kind: 'design',
      language: designLanguage,
      ref_text: designScript.trim(),
      instruct: activeInstruct,
      seed: designSeed,
      vd_states: { ...designStates },
      audio_url: '/samples/voice_design/demo_voice_design_audiobook_uk_narrator.wav',
      starred: true,
    });
    setProfileName('');
    setShowSaveModal(false);
  };

  const handleSynthesize = () => {
    if (!designScript.trim()) return;
    setIsSynthesizing(true);
    setTimeout(() => {
      const matchedDemo = demoPresets.find(
        (d) => d.instruct === activeInstruct && d.script === designScript.trim(),
      );
      createSynthesisTake({
        title: `Designed Voice (${activeInstruct || 'Auto'})`,
        text: designScript.trim(),
        voiceId: `design_seed_${designSeed}`,
        voiceName: `Design #${designSeed}`,
        kind: 'design',
        language: designLanguage,
        instruct: activeInstruct,
        seed: designSeed,
        presetAudioUrl: matchedDemo?.preview_url,
      });
      setIsSynthesizing(false);
    }, 380);
  };

  return (
    <div className="mx-auto max-w-7xl w-full space-y-5 sm:space-y-6 p-1 sm:p-3 lg:p-4">
      {/* Top Row: Natural Language Mapper + Taxonomy Trait Sliders (Equal Height 2-Column Studio) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        <div className="flex flex-col gap-4 lg:col-span-6">
          {/* Natural Language Voice Description Mapper */}
          <section className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 shadow-2xs">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <WandSparklesIcon className="size-4 text-red-600 dark:text-red-400 shrink-0" />
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
                  1. Describe Your Voice (Local Deterministic Mapper)
                </h2>
              </div>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Zero network · stdlib rules
              </span>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={naturalPrompt}
                onChange={(e) => setNaturalPrompt(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleMapDescription()}
                placeholder="e.g. a warm elderly British storyteller, whispery low pitch…"
                className="h-9 flex-1 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-red-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleMapDescription}
                className="h-9 shrink-0 rounded-xl bg-red-600 hover:bg-red-700 px-4 text-xs font-bold text-white shadow-2xs transition-colors cursor-pointer"
              >
                Extract Traits
              </button>
            </div>

            {matchedInfo && (
              <div className="mt-3 space-y-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 p-3 text-[11px]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-medium text-zinc-600 dark:text-zinc-400">
                    Mapped categories:
                  </span>
                  {Object.entries(matchedInfo.matched).length > 0 ? (
                    Object.entries(matchedInfo.matched).map(([cat, phrase]) => (
                      <span
                        key={cat}
                        className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-300"
                      >
                        <CheckIcon className="size-3" />
                        <span>
                          {cat}: “{phrase}” → {designStates[cat as keyof VoiceDesignAttributes]}
                        </span>
                      </span>
                    ))
                  ) : (
                    <span className="text-zinc-500">No taxonomy phrases matched (all Auto)</span>
                  )}
                </div>
                {matchedInfo.unmatched.length > 0 && (
                  <div className="text-zinc-500 dark:text-zinc-400">
                    Ignored non-taxonomy terms:{' '}
                    <span className="font-medium text-amber-600 dark:text-amber-400">
                      {matchedInfo.unmatched.join(', ')}
                    </span>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 6 Taxonomy Category Controls */}
          <section className="flex flex-1 flex-col justify-between rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 shadow-2xs">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
                  2. Voice Design Taxonomy Parameters
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setDesignStates({ ...DEFAULT_VD_STATES });
                    setMatchedInfo(null);
                  }}
                  className="text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
                >
                  Reset to Auto
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {CATEGORY_ORDER.map((category) => (
                  <div key={category}>
                    <label className="mb-1 block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
                      {category.replace(/([A-Z])/g, ' $1').trim()}
                    </label>
                    <SearchableSelect
                      value={designStates[category]}
                      onChange={(val) => handleAttributeChange(category, val)}
                      options={VOICE_DESIGN_OPTIONS[category].map((opt) => ({
                        value: opt,
                        label: opt,
                      }))}
                      ariaLabel={category}
                      searchable={VOICE_DESIGN_OPTIONS[category].length > 6}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Identity Seed & Recipe Summary */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/70 p-3.5">
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Compiled Model Instruct
                </div>
                <div className="truncate font-mono text-xs font-semibold text-red-600 dark:text-red-400">
                  {activeInstruct || '(Auto neutral conditioning)'}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="text-right">
                  <div className="text-[10px] text-zinc-500 dark:text-zinc-400">
                    Voice Identity Seed
                  </div>
                  <div className="font-mono text-xs font-bold tabular-nums text-zinc-900 dark:text-zinc-200">
                    #{designSeed}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDesignSeed(Math.floor(Math.random() * 9000) + 100)}
                  className="flex items-center gap-1 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-bold text-zinc-800 dark:text-zinc-200 hover:border-zinc-400 dark:hover:border-zinc-600 cursor-pointer"
                  title="Generate a new voice identity while keeping traits"
                >
                  <RefreshCwIcon className="size-3.5 text-orange-500" />
                  <span>New seed</span>
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Script Editor, Quick Archetype Chips, Save as Voice Profile & Synthesis */}
        <div className="flex flex-col lg:col-span-6">
          <section className="flex flex-1 flex-col justify-between rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 shadow-2xs space-y-4">
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
                  3. Design Audition &amp; Synthesis Script
                </h2>
                <div className="flex items-center gap-2">
                  <SearchableSelect
                    value={designLanguage}
                    onChange={setDesignLanguage}
                    options={SUPPORTED_LANGUAGES.map((l) => ({ value: l, label: l }))}
                    ariaLabel="Design Language"
                    size="sm"
                    className="w-36"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSaveModal((v) => !v)}
                    className="flex items-center gap-1.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-1.5 text-xs font-bold text-zinc-800 dark:text-zinc-200 hover:border-red-400 dark:hover:border-red-500/50 cursor-pointer"
                  >
                    <BookmarkPlusIcon className="size-3.5 text-red-600 dark:text-red-400" />
                    <span>Save as Voice Profile</span>
                  </button>
                </div>
              </div>

              {showSaveModal && (
                <form
                  onSubmit={handleSaveAsProfile}
                  className="flex items-center gap-2 rounded-xl border border-red-200 dark:border-red-500/40 bg-red-50/50 dark:bg-red-950/20 p-3"
                >
                  <input
                    type="text"
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    placeholder="Enter name for designed voice profile…"
                    className="h-9 flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 text-xs text-zinc-900 dark:text-zinc-100 focus:border-red-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-red-600 hover:bg-red-700 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    Save Profile
                  </button>
                </form>
              )}

              {/* Quick Archetype Preset Chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                  Quick Archetypes:
                </span>
                {demoPresets.slice(0, 4).map((demo) => (
                  <button
                    key={demo.id}
                    type="button"
                    onClick={() => {
                      if (demo.attrs) setDesignStates(demo.attrs);
                      if (demo.script) setDesignScript(demo.script);
                      if (demo.language) setDesignLanguage(demo.language);
                    }}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 hover:border-red-400 dark:hover:border-red-500/50 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                  >
                    {demo.name}
                  </button>
                ))}
              </div>

              <textarea
                rows={7}
                value={designScript}
                onChange={(e) => setDesignScript(e.target.value)}
                dir={/[\u0600-\u06FF]/.test(designScript) ? 'auto' : undefined}
                placeholder="Write a script to audition or synthesize with your designed voice…"
                className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 text-sm sm:text-base leading-relaxed text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-red-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/80 dark:border-zinc-800 pt-3.5">
              <div className="text-xs text-zinc-600 dark:text-zinc-400">
                Seed <span className="font-mono font-bold text-zinc-900 dark:text-zinc-200">#{designSeed}</span> stays locked while adjusting traits
              </div>
              <button
                type="button"
                disabled={isSynthesizing || !designScript.trim()}
                onClick={handleSynthesize}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-md transition-transform hover:scale-[1.01] disabled:opacity-50 cursor-pointer"
              >
                <SparklesIcon className="size-4" />
                <span>{isSynthesizing ? 'Synthesizing…' : 'Synthesize Designed Voice'}</span>
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Curated Demo Starting Points */}
      <section className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 shadow-2xs">
        <div className="mb-3.5 flex items-center justify-between">
          <div>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
              Bundled Voice Design Showcases (7 Pre-Rendered Starting Points)
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Click any card to load its taxonomy attributes and script, or click Play to hear its bundled WAV sample.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {demoPresets.map((demo) => {
            const isSelected = activeInstruct === demo.instruct;
            return (
              <div
                key={demo.id}
                onClick={() => {
                  if (demo.attrs) setDesignStates(demo.attrs);
                  if (demo.script) setDesignScript(demo.script);
                  if (demo.language) setDesignLanguage(demo.language);
                }}
                className={`group flex cursor-pointer flex-col justify-between rounded-2xl border p-4 transition-all ${
                  isSelected
                    ? 'border-red-500/60 bg-red-50/50 dark:bg-red-950/25 shadow-md'
                    : 'border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/40 hover:border-zinc-300 dark:hover:border-zinc-700'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100">
                        {demo.name}
                      </div>
                      <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                        {demo.language}
                      </span>
                    </div>
                    {demo.preview_url && (
                      <button
                        type="button"
                        title={`Play ${demo.name} sample`}
                        onClick={(e) => {
                          e.stopPropagation();
                          playAudio({
                            title: `${demo.name} (Voice Design Demo)`,
                            subtitle: demo.instruct,
                            audioUrl: demo.preview_url!,
                            durationSec: 6.5,
                            peaks: [0.35, 0.7, 0.55, 0.9, 0.6, 0.8, 0.45, 0.75, 0.5, 0.3],
                          });
                        }}
                        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-red-500/15 text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white cursor-pointer"
                      >
                        <PlayIcon className="size-3.5 fill-current" />
                      </button>
                    )}
                  </div>
                  <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
                    {demo.description}
                  </p>
                </div>

                <div className="mt-3 border-t border-zinc-200/80 dark:border-zinc-800 pt-2 font-mono text-[10px] text-orange-600 dark:text-orange-400">
                  {demo.instruct}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
