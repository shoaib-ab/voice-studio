import React, { useMemo, useRef, useState } from 'react';
import {
  AudioLinesIcon,
  CheckCircle2Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DatabaseIcon,
  DownloadIcon,
  FilterIcon,
  GlobeIcon,
  MicIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  RefreshCwIcon,
  SearchIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
  SquareIcon,
  StarIcon,
  Trash2Icon,
  UploadIcon,
  Volume2Icon,
  XIcon,
  ZapIcon,
} from 'lucide-react';
import { useStudio } from '@/context/StudioContext';
import { SearchableSelect, VoiceSelector } from '@/components/SearchableSelect';
import { PERSONALITY_PRESETS, SUPPORTED_LANGUAGES } from '@/data/taxonomy';
import { analyzeReferenceClip, formatDuration } from '@/utils/audioSynth';
import { isSystemVoiceProfile, isSystemVoiceTake } from '@/utils/voiceVault';

const BABAR_SCRIPT_PRESETS = [
  {
    id: 'babar_urdu',
    label: 'Babar Azam · Urdu (اردو)',
    language: 'Urdu',
    text: 'الحمد للہ، لڑکوں نے آج بہت اچھی کرکٹ کھیلی۔ کرکٹ میں اتار چڑھاؤ آتا رہتا ہے، لیکن ہم اپنی غلطیوں سے سیکھ کر اگلے میچ میں ان شاء اللہ مضبوط کم بیک کریں گے۔',
  },
  {
    id: 'babar_bilingual',
    label: 'Babar Azam · Post-Match Mix',
    language: 'Urdu',
    text: 'Definitely, boys played really well tonight. مڈل آرڈر نے جس طرح پارٹنرشپ بلڈ کی، اس کا کریڈٹ پوری ٹیم کو جاتا ہے۔',
  },
  {
    id: 'babar_en',
    label: 'Babar Azam · English Interview',
    language: 'English',
    text: 'Definitely, credit goes to the boys. The way our bowlers executed their plans in the middle overs gave us momentum, and we will carry this confidence into the next game.',
  },
];

export function CloneWorkspace() {
  const {
    profiles,
    selectedVoiceId,
    setSelectedVoiceId,
    addProfile,
    updateProfile,
    deleteProfile,
    toggleStarProfile,
    cloneScript,
    setCloneScript,
    takes,
    createSynthesisTake,
    toggleStarTake,
    deleteTake,
    canModifyProfile,
    canModifyTake,
    toggleProfileVisibility,
    toggleTakeVisibility,
    nowPlaying,
    isPlaying,
    playAudio,
    activeTtsEngine,
    notify,
  } = useStudio();

  const activeProfile = profiles.find((p) => p.id === selectedVoiceId) || profiles[0];

  const [language, setLanguage] = useState<string>(activeProfile?.language || 'Urdu');
  const [selectedPersonality, setSelectedPersonality] = useState<string>('casual');
  const [customInstruct, setCustomInstruct] = useState<string>(
    activeProfile?.instruct ||
      'male, young adult, moderate pitch, calm pakistani urdu-english press conference cadence',
  );
  const [speed, setSpeed] = useState<number>(1.0);
  const [steps, setSteps] = useState<number>(32);
  const [guidance, setGuidance] = useState<number>(2.5);
  const [seed, setSeed] = useState<number>(42);
  const [watermarked, setWatermarked] = useState<boolean>(true);
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [isSynthesizing, setIsSynthesizing] = useState<boolean>(false);
  const [isAnalyzingRef, setIsAnalyzingRef] = useState<boolean>(false);

  // Voice Storage Browser (Search, Filter, Pagination)
  const [showVoiceBrowser, setShowVoiceBrowser] = useState<boolean>(false);
  const [voiceSearch, setVoiceSearch] = useState<string>('');
  const [voiceKindFilter, setVoiceKindFilter] = useState<'all' | 'clone' | 'design' | 'starred'>('all');
  const [voiceLangFilter, setVoiceLangFilter] = useState<string>('all');
  const [voicePage, setVoicePage] = useState<number>(1);
  const voicesPerPage = 3;

  // Generated Takes Storage (Search, Filter, Sort, Pagination)
  const [takeSearch, setTakeSearch] = useState<string>('');
  const [takeFilter, setTakeFilter] = useState<'all' | 'starred' | 'clone' | 'design'>('all');
  const [takeVoiceFilter, setTakeVoiceFilter] = useState<string>('all');
  const [takeLangFilter, setTakeLangFilter] = useState<string>('all');
  const [takeSort, setTakeSort] = useState<'newest' | 'oldest' | 'duration' | 'title'>('newest');
  const [takePage, setTakePage] = useState<number>(1);
  const [takesPerPage, setTakesPerPage] = useState<number>(6);

  // New Clone Reference Modal / Drawer state
  const [creatingClone, setCreatingClone] = useState<boolean>(false);
  const [newCloneName, setNewCloneName] = useState<string>('Babar Azam (Custom Interview Clip)');
  const [newCloneTranscript, setNewCloneTranscript] = useState<string>(
    'آپ کو اچھی پارٹنرشپ کرنی پڑتی ہے، اچھی پارٹنرشپ میں بولنگ کرنی پڑتی ہے، اس پارٹنرشپ کو جو ہے وہ لانگ لے کے جانا پڑتا ہے۔',
  );
  const [newCloneAudioUrl, setNewCloneAudioUrl] = useState<string>(
    '/api/reference/babar-clean.wav',
  );
  const [newCloneFileName, setNewCloneFileName] = useState<string>('babar-voice-sample.m4a');
  const [newCloneVisibility, setNewCloneVisibility] = useState<'private' | 'public'>('private');
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const quickReplaceInputRef = useRef<HTMLInputElement>(null);

  const quickPersonalities = PERSONALITY_PRESETS.filter((p) => !p.is_demo);

  // Available languages across stored voice profiles
  const availableProfileLanguages = useMemo(() => {
    const langs = Array.from(new Set(profiles.map((p) => p.language).filter(Boolean)));
    return ['all', ...langs];
  }, [profiles]);

  // Filtered & Paginated Voice Profiles
  const filteredProfiles = useMemo(() => {
    const q = voiceSearch.trim().toLowerCase();
    return profiles.filter((p) => {
      if (voiceKindFilter === 'clone' && p.kind !== 'clone') return false;
      if (voiceKindFilter === 'design' && p.kind !== 'design') return false;
      if (voiceKindFilter === 'starred' && !p.starred) return false;
      if (voiceLangFilter !== 'all' && p.language !== voiceLangFilter) return false;
      if (q) {
        const matchName = p.name.toLowerCase().includes(q);
        const matchLang = p.language.toLowerCase().includes(q);
        const matchInstruct = (p.instruct || '').toLowerCase().includes(q);
        const matchRef = (p.ref_text || '').toLowerCase().includes(q);
        return matchName || matchLang || matchInstruct || matchRef;
      }
      return true;
    });
  }, [profiles, voiceSearch, voiceKindFilter, voiceLangFilter]);

  const totalVoicePages = Math.max(1, Math.ceil(filteredProfiles.length / voicesPerPage));
  const safeVoicePage = Math.min(voicePage, totalVoicePages);
  const paginatedProfiles = useMemo(() => {
    const start = (safeVoicePage - 1) * voicesPerPage;
    return filteredProfiles.slice(start, start + voicesPerPage);
  }, [filteredProfiles, safeVoicePage]);

  // Available languages & voices across generated takes
  const availableTakeLanguages = useMemo(() => {
    const langs = Array.from(new Set(takes.map((t) => t.language).filter(Boolean)));
    return ['all', ...langs];
  }, [takes]);

  const availableTakeVoices = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of takes) {
      if (t.voiceId && t.voiceName) {
        map.set(t.voiceId, t.voiceName);
      }
    }
    return [{ value: 'all', label: 'All Voices' }, ...Array.from(map.entries()).map(([value, label]) => ({ value, label }))];
  }, [takes]);

  // Filtered, Sorted & Paginated Audio Takes
  const filteredTakes = useMemo(() => {
    const q = takeSearch.trim().toLowerCase();
    const list = takes.filter((t) => {
      if (takeFilter === 'starred' && !t.starred) return false;
      if (takeFilter === 'clone' && t.kind !== 'clone') return false;
      if (takeFilter === 'design' && t.kind !== 'design') return false;
      if (takeVoiceFilter !== 'all' && t.voiceId !== takeVoiceFilter) return false;
      if (takeLangFilter !== 'all' && t.language !== takeLangFilter) return false;
      if (q) {
        const matchTitle = t.title.toLowerCase().includes(q);
        const matchText = t.text.toLowerCase().includes(q);
        const matchVoice = t.voiceName.toLowerCase().includes(q);
        const matchLang = t.language.toLowerCase().includes(q);
        return matchTitle || matchText || matchVoice || matchLang;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (takeSort === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (takeSort === 'duration') {
        return b.durationSec - a.durationSec;
      }
      if (takeSort === 'title') {
        return a.title.localeCompare(b.title);
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [takes, takeSearch, takeFilter, takeVoiceFilter, takeLangFilter, takeSort]);

  const totalTakePages = Math.max(1, Math.ceil(filteredTakes.length / takesPerPage));
  const safeTakePage = Math.min(takePage, totalTakePages);
  const paginatedTakes = useMemo(() => {
    const start = (safeTakePage - 1) * takesPerPage;
    return filteredTakes.slice(start, start + takesPerPage);
  }, [filteredTakes, safeTakePage, takesPerPage]);

  const selectVoiceProfile = (id: string) => {
    setSelectedVoiceId(id);
    const found = profiles.find((p) => p.id === id);
    if (found?.instruct) setCustomInstruct(found.instruct);
    if (found?.language) setLanguage(found.language);
    if (found?.ref_text) setCloneScript(found.ref_text);
  };

  const blobToDataUrl = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result || ''));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

  const handleStartRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const dataUrl = await blobToDataUrl(blob);
        setNewCloneAudioUrl(dataUrl);
        setNewCloneFileName(`mic_reference_${Date.now().toString().slice(-4)}.webm`);
        stream.getTracks().forEach((t) => t.stop());
        setIsAnalyzingRef(true);
        notify('Analyzing & transcribing reference voice…');
        const analysis = await analyzeReferenceClip(blob, newCloneName);
        if (analysis) {
          setNewCloneTranscript(analysis.transcript);
          setCustomInstruct(analysis.instruct);
          if (analysis.detectedLanguage) setLanguage(analysis.detectedLanguage);
          notify('Reference voice transcribed & acoustic traits extracted');
        } else {
          notify('Reference audio captured');
        }
        setIsAnalyzingRef(false);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setNewCloneAudioUrl('/assets/aistudio/babar-ref-12s.wav');
      setNewCloneFileName('babar-voice-sample.m4a');
      notify('Loaded Babar Azam studio reference capture clip');
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await blobToDataUrl(file);
    setNewCloneAudioUrl(dataUrl);
    setNewCloneFileName(file.name);
    if (!newCloneName.trim()) {
      setNewCloneName(file.name.replace(/\.[^.]+$/, ''));
    }
    setIsAnalyzingRef(true);
    notify(`Analyzing reference clip "${file.name}"…`);
    const analysis = await analyzeReferenceClip(file, newCloneName || file.name);
    if (analysis) {
      setNewCloneTranscript(analysis.transcript);
      setCustomInstruct(analysis.instruct);
      if (analysis.detectedLanguage) setLanguage(analysis.detectedLanguage);
      if (activeProfile && !creatingClone) {
        updateProfile(activeProfile.id, {
          audio_url: dataUrl,
          ref_text: analysis.transcript,
          instruct: analysis.instruct,
          language: analysis.detectedLanguage || activeProfile.language,
        });
      }
      notify(`Loaded & transcribed reference audio "${file.name}"`);
    } else {
      if (activeProfile && !creatingClone) {
        updateProfile(activeProfile.id, {
          audio_url: dataUrl,
        });
      }
      notify(`Loaded reference file "${file.name}"`);
    }
    setIsAnalyzingRef(false);
  };

  const handleSaveCloneProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newCloneName.trim();
    if (!name) return;
    addProfile({
      name,
      kind: 'clone',
      language,
      ref_text: newCloneTranscript.trim(),
      instruct: customInstruct,
      personality: selectedPersonality,
      audio_url: newCloneAudioUrl,
      starred: true,
      visibility: newCloneVisibility,
    });
    setCreatingClone(false);
    setVoicePage(1);
  };

  const handleSynthesize = async () => {
    if (!cloneScript.trim() || !activeProfile || isSynthesizing) return;
    setIsSynthesizing(true);
    notify('Generating neural audio from reference voice (8–15s)…');
    try {
      await createSynthesisTake({
        title: `${activeProfile.name} — ${cloneScript.trim().slice(0, 34)}…`,
        text: cloneScript.trim(),
        voiceId: activeProfile.id,
        voiceName: activeProfile.name,
        kind: 'clone',
        language,
        instruct: customInstruct || activeProfile.instruct,
        speed,
        steps,
        guidance,
        seed,
        watermarked,
      });
      setTakePage(1);
    } finally {
      setIsSynthesizing(false);
    }
  };

  const wordCount = cloneScript.trim() ? cloneScript.trim().split(/\s+/).length : 0;
  const estSeconds = Math.max(1, Math.round((wordCount * 0.36) / speed));

  const activeLeftTab: 'active' | 'library' | 'create' = creatingClone
    ? 'create'
    : showVoiceBrowser
      ? 'library'
      : 'active';

  return (
    <div className="mx-auto max-w-7xl w-full space-y-6 p-1 sm:p-3 lg:p-4">
      {/* Top Studio Header Banner — Compatible with Light & Dark Theme */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-gradient-to-r from-zinc-50 via-red-50/40 to-orange-50/30 dark:from-zinc-900 dark:via-zinc-900/90 dark:to-zinc-900 px-4 py-3.5 shadow-2xs">
        <div className="flex items-center gap-3.5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-red-600/10 dark:bg-red-500/15 text-red-600 dark:text-red-400 ring-1 ring-red-600/20 dark:ring-red-500/30">
            <ZapIcon className="size-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100">
                Script-to-Audio &amp; Zero-Shot Voice Cloning Studio
              </span>
              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                · Unlimited Free Runner
              </span>
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Instant zero-shot voice cloning &amp; multilingual script-to-audio generation across 646 languages with Cloud DB storage.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-zinc-600 dark:text-zinc-300">
          <span className="inline-flex items-center gap-1.5">
            <DatabaseIcon className="size-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className="tabular-nums">{profiles.length} Voices</span>
            <span>·</span>
            <span className="tabular-nums">{takes.length} Takes</span>
          </span>
          <span className="hidden sm:inline text-zinc-300 dark:text-zinc-700">|</span>
          <span className="inline-flex items-center gap-1.5">
            <GlobeIcon className="size-3.5 text-orange-500" />
            <span>24kHz WAV · Zero API Key</span>
          </span>
        </div>
      </div>

      {/* Main Balanced Two-Column Studio Grid (Equal Height on Desktop) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Left Column: 1. Voice Profile, Reference Conditioning & Compact Vault Switcher */}
        <div className="flex flex-col lg:col-span-5">
          <section className="flex flex-1 flex-col justify-between rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 shadow-xs space-y-4">
            <div className="space-y-4">
              {/* Header + 3-Mode Sub-View Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MicIcon className="size-4 text-red-600 dark:text-red-400" />
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
                    1. Voice Profile &amp; Reference
                  </h2>
                </div>

                {/* Clean 3-Tab Switcher so Voice Library & New Clone don't bloat vertical height */}
                <div className="inline-flex items-center gap-1 rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-100/90 dark:bg-zinc-950 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setShowVoiceBrowser(false);
                      setCreatingClone(false);
                    }}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                      activeLeftTab === 'active'
                        ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-2xs'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    Active Ref
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCreatingClone(false);
                      setShowVoiceBrowser((v) => !v);
                    }}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                      activeLeftTab === 'library'
                        ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-2xs'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    <FilterIcon className="size-3" />
                    <span>Library ({profiles.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowVoiceBrowser(false);
                      setCreatingClone((v) => !v);
                    }}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                      activeLeftTab === 'create'
                        ? 'bg-red-600 text-white shadow-2xs'
                        : 'text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-500/15'
                    }`}
                  >
                    <PlusIcon className="size-3" />
                    <span>New Profile</span>
                  </button>
                </div>
              </div>

              {/* Always-Visible Searchable Voice Selector */}
              <VoiceSelector
                profiles={profiles}
                value={activeProfile?.id || ''}
                onChange={selectVoiceProfile}
                ariaLabel="Active Voice Profile"
              />

              {/* TAB 1: ACTIVE REFERENCE & UPLOAD VIEW (Default) */}
              {activeLeftTab === 'active' && (
                <div className="space-y-3.5">
                  {/* Direct Reference Audio Upload & Mic Capture Bar */}
                  <div className="rounded-xl border border-dashed border-red-300 dark:border-red-500/40 bg-red-50/50 dark:bg-red-950/20 p-3.5">
                    <input
                      ref={quickReplaceInputRef}
                      type="file"
                      accept="audio/*,video/*,.m4a,.wav,.mp3,.mp4,.webm"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                          Reference Audio Sample (Zero-Shot Input)
                        </div>
                        <div className="truncate text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                          {isAnalyzingRef
                            ? 'Transcribing & extracting voice traits…'
                            : activeProfile?.id === 'clone_babar_azam'
                              ? 'Loaded: babar-voice-sample.wav (54.4s WAV · Auto-sliced 6.6s prompt)'
                              : `Active: ${newCloneFileName}`}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => quickReplaceInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 px-3 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer"
                        >
                          <UploadIcon className="size-3.5" />
                          <span>Upload Audio</span>
                        </button>
                        {!isRecording ? (
                          <button
                            type="button"
                            onClick={handleStartRecording}
                            title="Record a 3–15 second voice sample from your microphone"
                            className="inline-flex items-center gap-1 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:border-red-400 cursor-pointer"
                          >
                            <MicIcon className="size-3.5 text-red-600 dark:text-red-400" />
                            <span>Mic</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleStopRecording}
                            className="inline-flex animate-pulse items-center gap-1 rounded-xl bg-zinc-900 dark:bg-white px-2.5 py-2 text-xs font-bold text-white dark:text-zinc-900 cursor-pointer"
                          >
                            <SquareIcon className="size-3.5 fill-current text-red-500" />
                            <span>Stop</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Active Voice Profile Conditioning Details */}
                  {activeProfile && (
                    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/60 p-3.5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                            <span className="truncate">{activeProfile.name}</span>
                            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                              · {activeProfile.kind === 'clone' ? 'Zero-Shot Clone' : 'Designed Voice'}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                            100% Acoustic Reference Prompt Conditioning (Denoised · Word-Exact)
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {activeProfile.id === 'clone_babar_azam' && (
                            <button
                              type="button"
                              onClick={() =>
                                playAudio({
                                  id: `clone-prompt-${activeProfile.id}`,
                                  title: 'Babar Azam (Clean 6.6s Prompt Slice)',
                                  subtitle: '24kHz Mono · 00:25.2–00:31.8 Reference Prompt',
                                  audioUrl: '/api/reference/babar-clean.wav',
                                  durationSec: 6.6,
                                  peaks: [0.35, 0.65, 0.85, 0.6, 0.9, 0.7, 0.5, 0.8, 0.6, 0.4],
                                })
                              }
                              className="flex items-center gap-1 rounded-lg border border-red-200 dark:border-red-500/40 bg-red-50 dark:bg-red-500/10 px-2.5 py-1.5 text-xs font-bold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-500/20 cursor-pointer"
                            >
                              {isPlaying && nowPlaying?.id === `clone-prompt-${activeProfile.id}` ? (
                                <PauseIcon className="size-3.5 fill-current text-red-600 dark:text-red-400" />
                              ) : (
                                <PlayIcon className="size-3.5 fill-current text-red-600 dark:text-red-400" />
                              )}
                              <span>
                                {isPlaying && nowPlaying?.id === `clone-prompt-${activeProfile.id}`
                                  ? 'Pause Prompt'
                                  : '6.6s Prompt'}
                              </span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              playAudio({
                                id: `clone-full-ref-${activeProfile.id}`,
                                title: `${activeProfile.name} (Full Reference Audio)`,
                                subtitle: `${activeProfile.language} · Reference WAV`,
                                audioUrl:
                                  activeProfile.id === 'clone_babar_azam'
                                    ? '/assets/aistudio/babar-voice-sample_1de63eeb.m4a'
                                    : activeProfile.audio_url,
                                durationSec: activeProfile.id === 'clone_babar_azam' ? 54.4 : 12.0,
                                peaks: [0.3, 0.5, 0.85, 0.6, 0.9, 0.65, 0.4, 0.8, 0.55, 0.3],
                              })
                            }
                            className="flex items-center gap-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2.5 py-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-100 hover:border-red-400 dark:hover:border-red-500/50 cursor-pointer"
                          >
                            {isPlaying && nowPlaying?.id === `clone-full-ref-${activeProfile.id}` ? (
                              <PauseIcon className="size-3.5 fill-current text-red-600 dark:text-red-400" />
                            ) : (
                              <PlayIcon className="size-3.5 fill-current text-red-600 dark:text-red-400" />
                            )}
                            <span>
                              {isPlaying && nowPlaying?.id === `clone-full-ref-${activeProfile.id}`
                                ? 'Pause Ref'
                                : 'Full Ref'}
                            </span>
                          </button>
                        </div>
                      </div>

                      {activeProfile.ref_text && (
                        <div
                          dir={/[\u0600-\u06FF]/.test(activeProfile.ref_text) ? 'auto' : undefined}
                          className="border-t border-zinc-200/80 dark:border-zinc-800 pt-2 text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2"
                          title={activeProfile.ref_text}
                        >
                          <span className="font-bold text-zinc-800 dark:text-zinc-200">
                            Reference boundary transcript:{' '}
                          </span>
                          “{activeProfile.ref_text}”
                        </div>
                      )}
                    </div>
                  )}

                  {/* Quick-Switch Voice Strip (Compact Preview of Stored Voices) */}
                  <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800/90 bg-zinc-50/50 dark:bg-zinc-950/40 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        Quick Switch Voice ({profiles.length} Stored)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCreatingClone(false);
                          setShowVoiceBrowser(true);
                        }}
                        className="text-[11px] font-bold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                      >
                        Search &amp; Manage All ({profiles.length}) →
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {profiles.slice(0, 4).map((prof) => {
                        const isSelected = activeProfile?.id === prof.id;
                        return (
                          <button
                            key={prof.id}
                            type="button"
                            onClick={() => selectVoiceProfile(prof.id)}
                            className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition-all cursor-pointer ${
                              isSelected
                                ? 'border-red-500/60 bg-red-50/80 dark:bg-red-950/30 text-zinc-900 dark:text-white shadow-2xs'
                                : 'border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-xs font-bold">
                                {prof.name}
                              </div>
                              <div className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                                {prof.language} · {prof.kind === 'clone' ? 'Clone' : 'Design'}
                              </div>
                            </div>
                            {isSelected && (
                              <span className="shrink-0 rounded-md bg-red-600/10 dark:bg-red-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-red-600 dark:text-red-300">
                                Active
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: CREATE NEW CLONE PROFILE FORM */}
              {activeLeftTab === 'create' && (
                <form
                  onSubmit={handleSaveCloneProfile}
                  className="space-y-3 rounded-xl border border-red-200 dark:border-red-500/30 bg-zinc-50 dark:bg-zinc-950/80 p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      Create Zero-Shot Clone Profile
                    </span>
                    <button
                      type="button"
                      onClick={() => setCreatingClone(false)}
                      className="text-[11px] font-semibold text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                    >
                      Back to Active Ref
                    </button>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                      Profile Name
                    </label>
                    <input
                      type="text"
                      required
                      value={newCloneName}
                      onChange={(e) => setNewCloneName(e.target.value)}
                      placeholder="e.g., Studio Narrator (Clean Mic)"
                      className="h-9 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-red-500 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="audio/*,video/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:border-zinc-400 dark:hover:border-zinc-600 cursor-pointer"
                    >
                      <UploadIcon className="size-3.5 text-orange-500" />
                      <span>Upload Audio/Video</span>
                    </button>

                    {!isRecording ? (
                      <button
                        type="button"
                        onClick={handleStartRecording}
                        className="flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-500/40 bg-red-50 dark:bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-700 dark:text-red-200 hover:bg-red-100 dark:hover:bg-red-500/20 cursor-pointer"
                      >
                        <MicIcon className="size-3.5 text-red-600 dark:text-red-400" />
                        <span>Record Reference (3–15s)</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleStopRecording}
                        className="flex animate-pulse items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        <SquareIcon className="size-3.5 fill-current" />
                        <span>Stop Recording</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-[11px] text-zinc-700 dark:text-zinc-300">
                    <span className="truncate">Active clip: {newCloneFileName}</span>
                    <button
                      type="button"
                      onClick={() =>
                        playAudio({
                          id: 'clone-new-preview',
                          title: newCloneFileName,
                          subtitle: 'Reference Recording Preview',
                          audioUrl: newCloneAudioUrl,
                          durationSec: 5.0,
                          peaks: [0.4, 0.7, 0.6, 0.9, 0.5, 0.8, 0.4],
                        })
                      }
                      className="font-bold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                    >
                      {isPlaying && nowPlaying?.id === 'clone-new-preview' ? 'Pause' : 'Listen'}
                    </button>
                  </div>

                  <div>
                    <label className="mb-1 flex items-center justify-between text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                      <span>Reference Transcript (ASR boundary)</span>
                      {isAnalyzingRef && (
                        <span className="animate-pulse text-red-600 dark:text-red-400">
                          Transcribing &amp; extracting voice traits…
                        </span>
                      )}
                    </label>
                    <textarea
                      rows={2}
                      value={newCloneTranscript}
                      onChange={(e) => setNewCloneTranscript(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-2.5 text-xs text-zinc-900 dark:text-zinc-100 focus:border-red-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      Storage Visibility &amp; Deletion Protection
                    </label>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => setNewCloneVisibility('private')}
                        className={`rounded-lg border px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                          newCloneVisibility === 'private'
                            ? 'border-emerald-500/60 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 font-bold'
                            : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400'
                        }`}
                      >
                        🔒 Private (My Browser Vault Only)
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewCloneVisibility('public')}
                        className={`rounded-lg border px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                          newCloneVisibility === 'public'
                            ? 'border-sky-500/60 bg-sky-50 dark:bg-sky-950/30 text-sky-800 dark:text-sky-200 font-bold'
                            : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400'
                        }`}
                      >
                        🌐 Public (Read-Only for Others)
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setCreatingClone(false)}
                      className="rounded-lg px-3 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-lg bg-red-600 hover:bg-red-700 px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                    >
                      Save Voice Profile
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 3: STORED VOICE LIBRARY BROWSER (Search, Filter & Paginated List) */}
              {activeLeftTab === 'library' && (
                <div className="space-y-3 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-950/40 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      Stored Voice Library ({filteredProfiles.length} of {profiles.length})
                    </span>
                    <div className="flex items-center gap-2">
                      {voiceSearch || voiceKindFilter !== 'all' || voiceLangFilter !== 'all' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setVoiceSearch('');
                            setVoiceKindFilter('all');
                            setVoiceLangFilter('all');
                            setVoicePage(1);
                          }}
                          className="text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                        >
                          Reset filters
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => setShowVoiceBrowser(false)}
                        className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                      >
                        Done
                      </button>
                    </div>
                  </div>

                  {/* Search + Language Filter Row */}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                    <div className="relative sm:col-span-7">
                      <SearchIcon className="pointer-events-none absolute left-2.5 top-2.5 size-3.5 text-zinc-400" />
                      <input
                        type="text"
                        value={voiceSearch}
                        onChange={(e) => {
                          setVoiceSearch(e.target.value);
                          setVoicePage(1);
                        }}
                        placeholder="Search stored voices…"
                        aria-label="Search stored voices"
                        className="h-8 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 pl-8 pr-7 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-red-500 focus:outline-none"
                      />
                      {voiceSearch && (
                        <button
                          type="button"
                          aria-label="Clear voice search"
                          onClick={() => {
                            setVoiceSearch('');
                            setVoicePage(1);
                          }}
                          className="absolute right-2 top-2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                        >
                          <XIcon className="size-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="sm:col-span-5">
                      <SearchableSelect
                        value={voiceLangFilter}
                        onChange={(val) => {
                          setVoiceLangFilter(val);
                          setVoicePage(1);
                        }}
                        options={availableProfileLanguages.map((l) => ({
                          value: l,
                          label: l === 'all' ? 'All Languages' : l,
                        }))}
                        ariaLabel="Filter voices by language"
                        size="sm"
                        searchable={false}
                      />
                    </div>
                  </div>

                  {/* Segmented Filter Tabs */}
                  <div className="flex flex-wrap items-center gap-1 rounded-xl bg-zinc-100 dark:bg-zinc-950 p-1 border border-zinc-200/70 dark:border-zinc-800">
                    {(
                      [
                        ['all', 'All'],
                        ['clone', 'Cloned'],
                        ['design', 'Designed'],
                        ['starred', 'Starred ★'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setVoiceKindFilter(id);
                          setVoicePage(1);
                        }}
                        className={`flex-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                          voiceKindFilter === id
                            ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-2xs'
                            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Paginated Stored Voice Cards */}
                  {paginatedProfiles.length === 0 ? (
                    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/50 px-3 py-5 text-center text-xs text-zinc-500">
                      No stored voices match your search or filter.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {paginatedProfiles.map((prof) => {
                        const isSelected = activeProfile?.id === prof.id;
                        const profPlayId = `stored-voice-${prof.id}`;
                        const isProfPlaying = isPlaying && nowPlaying?.id === profPlayId;
                        return (
                          <div
                            key={prof.id}
                            onClick={() => selectVoiceProfile(prof.id)}
                            className={`flex items-center justify-between gap-2.5 rounded-xl border p-2.5 transition-all cursor-pointer ${
                              isSelected
                                ? 'border-red-500/60 bg-red-50/70 dark:bg-red-950/25 shadow-2xs'
                                : 'border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-zinc-300 dark:hover:border-zinc-700'
                            }`}
                          >
                            <div className="flex min-w-0 flex-1 items-center gap-2.5">
                              <button
                                type="button"
                                aria-label={isProfPlaying ? `Pause ${prof.name}` : `Audition ${prof.name}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  playAudio({
                                    id: profPlayId,
                                    title: prof.name,
                                    subtitle: `${prof.language} · ${prof.kind}`,
                                    audioUrl:
                                      prof.id === 'clone_babar_azam'
                                        ? '/api/reference/babar-clean.wav'
                                        : prof.audio_url,
                                    durationSec: 6.2,
                                    peaks: [0.35, 0.7, 0.55, 0.9, 0.6, 0.8, 0.45],
                                  });
                                }}
                                className={`flex size-8 shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer ${
                                  isProfPlaying
                                    ? 'bg-red-600 text-white'
                                    : 'bg-red-500/15 text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white'
                                }`}
                              >
                                {isProfPlaying ? (
                                  <PauseIcon className="size-3.5 fill-current" />
                                ) : (
                                  <PlayIcon className="size-3.5 fill-current" />
                                )}
                              </button>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="truncate text-xs font-bold text-zinc-900 dark:text-zinc-100">
                                    {prof.name}
                                  </span>
                                  {isSelected && (
                                    <span className="text-xs font-bold text-red-600 dark:text-red-400">
                                      · Active
                                    </span>
                                  )}
                                </div>
                                <div className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                                  {prof.language} · {prof.kind === 'clone' ? 'Clone' : 'Design'} ·{' '}
                                  {isSystemVoiceProfile(prof)
                                    ? '🔒 Built-in'
                                    : canModifyProfile(prof)
                                      ? prof.visibility === 'public'
                                        ? '🌐 My Public'
                                        : '🔒 My Vault'
                                      : '🌐 Read-Only'}
                                </div>
                              </div>
                            </div>

                            <div
                              className="flex shrink-0 items-center gap-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {canModifyProfile(prof) && !isSystemVoiceProfile(prof) && (
                                <button
                                  type="button"
                                  title={
                                    prof.visibility === 'public'
                                      ? 'Switch to Private Browser Vault'
                                      : 'Share Read-Only to Public Community'
                                  }
                                  onClick={() => toggleProfileVisibility(prof.id)}
                                  className="rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 cursor-pointer"
                                >
                                  {prof.visibility === 'public' ? '🌐' : '🔒'}
                                </button>
                              )}
                              <button
                                type="button"
                                aria-label="Star voice profile"
                                onClick={() => toggleStarProfile(prof.id)}
                                className={`rounded-md p-1 ${
                                  prof.starred
                                    ? 'text-amber-500 dark:text-amber-400'
                                    : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
                                }`}
                              >
                                <StarIcon className={`size-3.5 ${prof.starred ? 'fill-current' : ''}`} />
                              </button>
                              {canModifyProfile(prof) && (
                                <button
                                  type="button"
                                  aria-label="Delete voice profile"
                                  onClick={() => deleteProfile(prof.id)}
                                  className="rounded-md p-1 text-zinc-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                                >
                                  <Trash2Icon className="size-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Voice Storage Pagination Controls */}
                  {totalVoicePages > 1 && (
                    <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                      <span className="text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                        Page {safeVoicePage} of {totalVoicePages}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={safeVoicePage <= 1}
                          onClick={() => setVoicePage((p) => Math.max(1, p - 1))}
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronLeftIcon className="size-3.5" />
                          <span>Prev</span>
                        </button>
                        <button
                          type="button"
                          disabled={safeVoicePage >= totalVoicePages}
                          onClick={() => setVoicePage((p) => Math.min(totalVoicePages, p + 1))}
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
                        >
                          <span>Next</span>
                          <ChevronRightIcon className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Left Column Footer Status Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/80 dark:border-zinc-800 pt-3 text-[11px] text-zinc-500 dark:text-zinc-400">
              <span>
                Active Profile:{' '}
                <strong className="text-zinc-800 dark:text-zinc-200">
                  {activeProfile?.name || 'None'}
                </strong>
              </span>
              <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                24kHz Acoustic Lock Ready
              </span>
            </div>
          </section>
        </div>

        {/* Right Column: 2. Script-to-Audio Editor + Integrated Delivery Tone & Cadence Studio */}
        <div className="flex flex-col lg:col-span-7">
          <section className="flex flex-1 flex-col justify-between rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 shadow-xs space-y-4">
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AudioLinesIcon className="size-4 text-orange-500" />
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
                    2. Script-to-Audio &amp; Delivery Studio
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Output Language:
                  </span>
                  <SearchableSelect
                    value={language}
                    onChange={setLanguage}
                    options={SUPPORTED_LANGUAGES.map((l) => ({ value: l, label: l }))}
                    ariaLabel="Output Language"
                    size="sm"
                    className="w-40"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                  Quick Scripts:
                </span>
                {BABAR_SCRIPT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setCloneScript(preset.text);
                      setLanguage(preset.language);
                    }}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 transition-colors hover:border-red-400 dark:hover:border-red-500/50 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <textarea
                rows={5}
                value={cloneScript}
                onChange={(e) => setCloneScript(e.target.value)}
                dir={/[\u0600-\u06FF]/.test(cloneScript) ? 'auto' : undefined}
                placeholder="Enter text in Urdu (اردو), English, or any of 646 supported languages to synthesize with your selected voice…"
                className="w-full resize-y rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-3.5 text-sm sm:text-base leading-relaxed text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-red-500 focus:outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
                  <span>{wordCount} words</span>
                  <span>·</span>
                  <span>{cloneScript.length} chars</span>
                  <span>·</span>
                  <span>Est. ~{estSeconds}s audio</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAdvanced((v) => !v)}
                  className="flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                >
                  <SlidersHorizontalIcon className="size-3.5 text-red-600 dark:text-red-400" />
                  <span>
                    Production Overrides ({steps} steps · {speed}x)
                  </span>
                </button>
              </div>

              {/* Integrated Delivery Tone & Cadence Conditioning Box */}
              <div className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                    Delivery Tone &amp; Cadence Presets
                  </span>
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Validated acoustic tokens
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {quickPersonalities.map((preset) => {
                    const active = selectedPersonality === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        title={preset.description}
                        onClick={() => {
                          setSelectedPersonality(preset.id);
                          setCustomInstruct(preset.instruct);
                        }}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? 'border-red-500/60 bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-300'
                            : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-900 dark:hover:text-white'
                        }`}
                      >
                        {preset.name}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-12 sm:items-center">
                  <label className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 sm:col-span-4">
                    Taxonomy Instruct:
                  </label>
                  <div className="sm:col-span-8">
                    <input
                      type="text"
                      value={customInstruct}
                      onChange={(e) => setCustomInstruct(e.target.value)}
                      placeholder="e.g. middle-aged, low pitch, british accent"
                      className="h-8 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 font-mono text-xs text-zinc-900 dark:text-zinc-200 focus:border-red-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {showAdvanced && (
                <div className="grid grid-cols-1 gap-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/60 p-4 sm:grid-cols-2">
                  <div>
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-zinc-600 dark:text-zinc-400">Speech Speed</span>
                      <span className="font-mono tabular-nums text-zinc-900 dark:text-zinc-200">
                        {speed.toFixed(2)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={2.0}
                      step={0.05}
                      value={speed}
                      onChange={(e) => setSpeed(Number(e.target.value))}
                      className="mt-2 w-full accent-red-600"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-zinc-600 dark:text-zinc-400">Inference Steps</span>
                      <span className="font-mono tabular-nums text-zinc-900 dark:text-zinc-200">
                        {steps}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={4}
                      max={64}
                      step={2}
                      value={steps}
                      onChange={(e) => setSteps(Number(e.target.value))}
                      className="mt-2 w-full accent-red-600"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-zinc-600 dark:text-zinc-400">CFG Guidance Scale</span>
                      <span className="font-mono tabular-nums text-zinc-900 dark:text-zinc-200">
                        {guidance.toFixed(1)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={5.0}
                      step={0.1}
                      value={guidance}
                      onChange={(e) => setGuidance(Number(e.target.value))}
                      className="mt-2 w-full accent-red-600"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex-1">
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                        Deterministic Seed
                      </label>
                      <input
                        type="number"
                        value={seed}
                        onChange={(e) => setSeed(Number(e.target.value) || 42)}
                        className="mt-1 h-8 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 font-mono text-xs text-zinc-900 dark:text-zinc-200"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setSeed(Math.floor(Math.random() * 99999))}
                      title="Randomize seed"
                      className="mt-5 flex h-8 items-center gap-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                    >
                      <RefreshCwIcon className="size-3" />
                      <span>New</span>
                    </button>
                  </div>
                  <div className="col-span-full flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 dark:border-zinc-800 pt-3 text-xs">
                    <label className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
                      <input
                        type="checkbox"
                        checked={watermarked}
                        onChange={(e) => setWatermarked(e.target.checked)}
                        className="accent-red-600"
                      />
                      <ShieldCheckIcon className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Embed imperceptible AI synthesis watermark (`mark_synthetic`)</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setSpeed(1.0);
                        setSteps(16);
                        setGuidance(2.0);
                        setSeed(42);
                      }}
                      className="text-[11px] font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
                    >
                      Reset defaults
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 dark:border-zinc-800 pt-3.5">
              <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                <CheckCircle2Icon className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>
                  Engine: <strong className="text-zinc-900 dark:text-zinc-100">{activeTtsEngine}</strong> (Zero-Shot GPU Ready · ~2.5s)
                </span>
              </div>
              <button
                type="button"
                disabled={isSynthesizing || !cloneScript.trim()}
                onClick={handleSynthesize}
                className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 px-6 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-md transition-transform hover:scale-[1.01] disabled:opacity-50 cursor-pointer"
              >
                <SparklesIcon className={`size-4 shrink-0 ${isSynthesizing ? 'animate-spin' : ''}`} />
                <span>
                  {isSynthesizing ? 'Cloning Voice on GPU (2–4s)…' : 'Generate Cloned Audio'}
                </span>
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Bottom Section: Generated Audio Takes Storage with Search, Filters, Sort & Pagination */}
      <section className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-red-600/10 dark:bg-red-500/15 text-red-600 dark:text-red-400">
              <Volume2Icon className="size-4" />
            </div>
            <div>
              <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
                Generated Audio Takes &amp; Voice Storage ({filteredTakes.length} of {takes.length})
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Search, filter by voice or language, star favorites, and browse paginated audio history
              </p>
            </div>
          </div>

          {/* Segmented Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-zinc-100 dark:bg-zinc-950 p-1 border border-zinc-200/80 dark:border-zinc-800">
            {(
              [
                ['all', `All (${takes.length})`],
                ['starred', `Starred (${takes.filter((t) => t.starred).length})`],
                ['clone', 'Cloned'],
                ['design', 'Designed'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setTakeFilter(id);
                  setTakePage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  takeFilter === id
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-2xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Search, Voice Filter, Language Filter, Sort & Page Size Toolbar */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-12 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 p-3">
          <div className="relative lg:col-span-4">
            <SearchIcon className="pointer-events-none absolute left-3 top-2.5 size-3.5 text-zinc-400" />
            <input
              type="text"
              value={takeSearch}
              onChange={(e) => {
                setTakeSearch(e.target.value);
                setTakePage(1);
              }}
              placeholder="Search takes by title, script, voice, or language…"
              aria-label="Search generated audio takes"
              className="h-8 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 pl-8 pr-7 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-red-500 focus:outline-none"
            />
            {takeSearch && (
              <button
                type="button"
                aria-label="Clear take search"
                onClick={() => {
                  setTakeSearch('');
                  setTakePage(1);
                }}
                className="absolute right-2.5 top-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <XIcon className="size-3.5" />
              </button>
            )}
          </div>

          <div className="lg:col-span-3">
            <SearchableSelect
              value={takeVoiceFilter}
              onChange={(val) => {
                setTakeVoiceFilter(val);
                setTakePage(1);
              }}
              options={availableTakeVoices}
              ariaLabel="Filter takes by voice"
              size="sm"
            />
          </div>

          <div className="lg:col-span-2">
            <SearchableSelect
              value={takeLangFilter}
              onChange={(val) => {
                setTakeLangFilter(val);
                setTakePage(1);
              }}
              options={availableTakeLanguages.map((l) => ({
                value: l,
                label: l === 'all' ? 'All Languages' : l,
              }))}
              ariaLabel="Filter takes by language"
              size="sm"
              searchable={false}
            />
          </div>

          <div className="lg:col-span-2">
            <SearchableSelect
              value={takeSort}
              onChange={(val) => setTakeSort(val as typeof takeSort)}
              options={[
                { value: 'newest', label: 'Sort: Newest First' },
                { value: 'oldest', label: 'Sort: Oldest First' },
                { value: 'duration', label: 'Sort: Longest Duration' },
                { value: 'title', label: 'Sort: Title (A–Z)' },
              ]}
              ariaLabel="Sort takes"
              size="sm"
              searchable={false}
            />
          </div>

          <div className="lg:col-span-1">
            <SearchableSelect
              value={String(takesPerPage)}
              onChange={(val) => {
                setTakesPerPage(Number(val) || 6);
                setTakePage(1);
              }}
              options={[
                { value: '6', label: '6 / pg' },
                { value: '12', label: '12 / pg' },
                { value: '24', label: '24 / pg' },
              ]}
              ariaLabel="Takes per page"
              size="sm"
              searchable={false}
            />
          </div>
        </div>

        {/* Paginated Takes List */}
        {paginatedTakes.length === 0 ? (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/40 p-8 text-center space-y-2">
            <p className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
              No matching audio takes found
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Try clearing your search or filter criteria, or synthesize a new clip above.
            </p>
            {(takeSearch ||
              takeFilter !== 'all' ||
              takeVoiceFilter !== 'all' ||
              takeLangFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setTakeSearch('');
                  setTakeFilter('all');
                  setTakeVoiceFilter('all');
                  setTakeLangFilter('all');
                  setTakePage(1);
                }}
                className="mt-1 inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                Reset All Filters
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {paginatedTakes.map((take) => {
              const takePlaybackId = `take-${take.id}`;
              const isTakePlaying = isPlaying && nowPlaying?.id === takePlaybackId;
              return (
                <div
                  key={take.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                    isTakePlaying
                      ? 'border-red-500/60 bg-red-50/60 dark:bg-red-950/30'
                      : 'border-zinc-200/90 dark:border-zinc-800/80 bg-zinc-50/60 dark:bg-zinc-950/50 hover:border-zinc-300 dark:hover:border-zinc-700'
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <button
                      type="button"
                      aria-label={isTakePlaying ? `Pause ${take.title}` : `Play ${take.title}`}
                      onClick={() =>
                        playAudio({
                          id: takePlaybackId,
                          title: take.title,
                          subtitle: `${take.voiceName} · ${take.language} · ${take.engine}`,
                          audioUrl: take.audioUrl,
                          durationSec: take.durationSec,
                          peaks: take.peaks,
                        })
                      }
                      className={`flex size-9 shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer ${
                        isTakePlaying
                          ? 'bg-red-600 text-white shadow-md'
                          : 'bg-red-500/15 text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white'
                      }`}
                    >
                      {isTakePlaying ? (
                        <PauseIcon className="size-4 fill-current" />
                      ) : (
                        <PlayIcon className="size-4 fill-current" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100">
                          {take.title}
                        </span>
                        {isTakePlaying && (
                          <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                            · Playing
                          </span>
                        )}
                        <span className="text-xs text-zinc-500 dark:text-zinc-400">
                          · {take.voiceName} · {take.language} ·{' '}
                          {isSystemVoiceTake(take.id)
                            ? '🔒 Built-in · Protected'
                            : canModifyTake(take)
                              ? take.visibility === 'public'
                                ? '🌐 My Clip · Public'
                                : '🔒 My Vault · Private'
                              : '🌐 Shared · Read-Only'}
                        </span>
                      </div>
                      <p
                        dir={/[\u0600-\u06FF]/.test(take.text) ? 'auto' : undefined}
                        className="mt-0.5 line-clamp-1 text-xs text-zinc-600 dark:text-zinc-400"
                      >
                        {take.text}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                      {formatDuration(take.durationSec)}
                    </span>
                    {canModifyTake(take) && !isSystemVoiceTake(take.id) && (
                      <button
                        type="button"
                        onClick={() => toggleTakeVisibility(take.id)}
                        title={
                          take.visibility === 'public'
                            ? 'Switch to Private Browser Vault'
                            : 'Share Read-Only to Public Community'
                        }
                        className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2 py-1 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 cursor-pointer"
                      >
                        {take.visibility === 'public' ? '🌐 Public' : '🔒 Private'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleStarTake(take.id)}
                      aria-label="Star take"
                      className={`rounded-lg p-1.5 cursor-pointer ${
                        take.starred
                          ? 'text-amber-500 dark:text-amber-400'
                          : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
                      }`}
                    >
                      <StarIcon className={`size-4 ${take.starred ? 'fill-current' : ''}`} />
                    </button>
                    <a
                      href={take.audioUrl}
                      download={`${take.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.wav`}
                      className="flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:border-red-400 dark:hover:border-red-500/50 hover:text-zinc-900 dark:hover:text-white"
                    >
                      <DownloadIcon className="size-3.5" />
                      <span>WAV</span>
                    </a>
                    {canModifyTake(take) && (
                      <button
                        type="button"
                        onClick={() => deleteTake(take.id)}
                        aria-label="Delete take"
                        className="rounded-lg p-1.5 text-zinc-400 hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                      >
                        <Trash2Icon className="size-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Numbered Pagination Footer for Generated Takes */}
        {filteredTakes.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 dark:border-zinc-800 pt-3.5 text-xs">
            <span className="text-zinc-500 dark:text-zinc-400 tabular-nums">
              Showing {(safeTakePage - 1) * takesPerPage + 1}–
              {Math.min(safeTakePage * takesPerPage, filteredTakes.length)} of{' '}
              {filteredTakes.length} takes
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safeTakePage <= 1}
                onClick={() => setTakePage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeftIcon className="size-3.5" />
                <span>Previous</span>
              </button>

              {Array.from({ length: totalTakePages }, (_, i) => i + 1)
                .filter(
                  (page) =>
                    page === 1 ||
                    page === totalTakePages ||
                    Math.abs(page - safeTakePage) <= 1,
                )
                .map((page, idx, arr) => {
                  const prev = arr[idx - 1];
                  const showEllipsis = prev !== undefined && page - prev > 1;
                  return (
                    <React.Fragment key={page}>
                      {showEllipsis && (
                        <span className="px-1 text-zinc-400 select-none">…</span>
                      )}
                      <button
                        type="button"
                        onClick={() => setTakePage(page)}
                        className={`h-8 min-w-8 rounded-lg px-2 text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                          safeTakePage === page
                            ? 'bg-red-600 text-white shadow-2xs'
                            : 'border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800'
                        }`}
                      >
                        {page}
                      </button>
                    </React.Fragment>
                  );
                })}

              <button
                type="button"
                disabled={safeTakePage >= totalTakePages}
                onClick={() => setTakePage((p) => Math.min(totalTakePages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
              >
                <span>Next</span>
                <ChevronRightIcon className="size-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
