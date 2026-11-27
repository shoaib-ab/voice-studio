import React, { useRef, useState } from 'react';
import {
  AudioLinesIcon,
  CheckCircle2Icon,
  DownloadIcon,
  GlobeIcon,
  MicIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
  SquareIcon,
  StarIcon,
  Trash2Icon,
  UploadIcon,
  Volume2Icon,
  ZapIcon,
} from 'lucide-react';
import { useStudio } from '@/context/StudioContext';
import { SearchableSelect, VoiceSelector } from '@/components/SearchableSelect';
import { PERSONALITY_PRESETS, SUPPORTED_LANGUAGES } from '@/data/taxonomy';
import { analyzeReferenceClip, formatDuration } from '@/utils/audioSynth';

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
    cloneScript,
    setCloneScript,
    takes,
    createSynthesisTake,
    toggleStarTake,
    deleteTake,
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

  // New Clone Reference Modal / Drawer state
  const [creatingClone, setCreatingClone] = useState<boolean>(false);
  const [newCloneName, setNewCloneName] = useState<string>('Babar Azam (Custom Interview Clip)');
  const [newCloneTranscript, setNewCloneTranscript] = useState<string>(
    'آپ کو اچھی پارٹنرشپ کرنی پڑتی ہے، اچھی پارٹنرشپ میں بولنگ کرنی پڑتی ہے، اس پارٹنرشپ کو جو ہے وہ لانگ لے کے جانا پڑتا ہے۔',
  );
  const [newCloneAudioUrl, setNewCloneAudioUrl] = useState<string>(
    '/api/reference/babar-clean.wav',
  );
  const [newCloneFileName, setNewCloneFileName] = useState<string>(
    'babar-voice-sample.m4a',
  );
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const quickReplaceInputRef = useRef<HTMLInputElement>(null);

  const quickPersonalities = PERSONALITY_PRESETS.filter((p) => !p.is_demo);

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
    });
    setCreatingClone(false);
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
    } finally {
      setIsSynthesizing(false);
    }
  };

  const wordCount = cloneScript.trim() ? cloneScript.trim().split(/\s+/).length : 0;
  const estSeconds = Math.max(1, Math.round((wordCount * 0.36) / speed));

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      {/* Public Tools Suite Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/90 bg-gradient-to-r from-[var(--surface-panel)] via-[var(--surface-elevated)] to-[var(--surface-panel)] px-4 py-3 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[var(--brand-primary)]/15 text-[var(--brand-primary)] ring-1 ring-[var(--brand-primary)]/30">
            <ZapIcon className="size-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold tracking-tight text-white">
                Script-to-Audio & Zero-Shot Voice Cloning Engine
              </span>
              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                UNLIMITED FREE RUNNER
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Instant zero-shot voice cloning & multilingual script-to-audio generation across 646 languages — ready for public web tools integration.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-slate-300">
          <GlobeIcon className="size-3.5 text-[var(--brand-secondary)]" />
          <span>24kHz WAV Export · Zero API Key Required</span>
        </div>
      </div>

      {/* Top Grid: Reference Voice Card + Script & Synthesis Card */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Reference Voice & Conditioning */}
        <div className="space-y-4 lg:col-span-5">
          <section className="rounded-xl border border-slate-800/80 bg-[var(--surface-panel)] p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MicIcon className="size-4 text-[var(--brand-primary)]" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  1. Voice Profile & Reference
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCreatingClone((v) => !v)}
                className="flex items-center gap-1 rounded-md border border-[var(--brand-primary)]/40 bg-[var(--brand-primary)]/10 px-2.5 py-1 text-xs font-medium text-[var(--brand-tint)] hover:bg-[var(--brand-primary)]/20"
              >
                <PlusIcon className="size-3.5" />
                <span>{creatingClone ? 'Close Form' : 'New Profile'}</span>
              </button>
            </div>

            <VoiceSelector
              profiles={profiles}
              value={activeProfile?.id || ''}
              onChange={(id) => {
                setSelectedVoiceId(id);
                const found = profiles.find((p) => p.id === id);
                if (found?.instruct) setCustomInstruct(found.instruct);
                if (found?.language) setLanguage(found.language);
                if (found?.ref_text) setCloneScript(found.ref_text);
              }}
              ariaLabel="Active Voice Profile"
            />

            {/* Direct Always-Visible Reference Audio Upload Bar */}
            <div className="mt-3 rounded-lg border border-dashed border-[var(--brand-primary)]/40 bg-[var(--surface-accent-subtle)] p-3">
              <input
                ref={quickReplaceInputRef}
                type="file"
                accept="audio/*,video/*,.m4a,.wav,.mp3,.mp4,.webm"
                onChange={handleFileUpload}
                className="hidden"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-slate-100">
                    Reference Audio Sample (Zero-Shot Input)
                  </div>
                  <div className="truncate text-[11px] text-emerald-400">
                    {isAnalyzingRef
                      ? 'Transcribing & extracting voice traits…'
                      : activeProfile?.id === 'clone_babar_azam'
                        ? 'Loaded: babar-voice-sample_74691ef6.wav (54.4s WAV · Auto-sliced 6.6s prompt)'
                        : `Active: ${newCloneFileName}`}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => quickReplaceInputRef.current?.click()}
                    className="flex items-center gap-1.5 rounded-md bg-[var(--brand-primary)] px-3 py-1.5 text-xs font-semibold text-slate-950 shadow-xs transition-colors hover:bg-[var(--brand-primary-hover)]"
                  >
                    <UploadIcon className="size-3.5" />
                    <span>Upload Reference Audio</span>
                  </button>
                </div>
              </div>
            </div>

            {activeProfile && !creatingClone && (
              <div className="mt-3 rounded-lg border border-slate-800/80 bg-slate-900/50 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                      <span>{activeProfile.name}</span>
                      <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                        {activeProfile.kind === 'clone' ? 'Zero-Shot Clone' : 'Designed Voice'}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      100% Acoustic Reference Prompt Conditioning (Denoised · Word-Exact)
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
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
                        className="flex items-center gap-1 rounded-md border border-[var(--brand-primary)]/40 bg-[var(--brand-primary)]/10 px-2.5 py-1.5 text-xs font-medium text-[var(--brand-tint)] hover:bg-[var(--brand-primary)]/20"
                      >
                        {isPlaying && nowPlaying?.id === `clone-prompt-${activeProfile.id}` ? (
                          <PauseIcon className="size-3.5 fill-current text-[var(--brand-primary)]" />
                        ) : (
                          <PlayIcon className="size-3.5 fill-current text-[var(--brand-primary)]" />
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
                      className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-100 hover:border-[var(--brand-primary)]/50 hover:text-white"
                    >
                      {isPlaying && nowPlaying?.id === `clone-full-ref-${activeProfile.id}` ? (
                        <PauseIcon className="size-3.5 fill-current text-[var(--brand-primary)]" />
                      ) : (
                        <PlayIcon className="size-3.5 fill-current text-[var(--brand-primary)]" />
                      )}
                      <span>
                        {isPlaying && nowPlaying?.id === `clone-full-ref-${activeProfile.id}`
                          ? 'Pause Ref'
                          : 'Full Ref'}
                      </span>
                    </button>
                  </div>
                </div>
                <div className="mt-2.5 border-t border-slate-800/70 pt-2 text-[11px] text-slate-400">
                  <span className="font-medium text-slate-300">Reference boundary transcript: </span>
                  “{activeProfile.ref_text}”
                </div>
              </div>
            )}

            {creatingClone && (
              <form
                onSubmit={handleSaveCloneProfile}
                className="mt-3 space-y-3 rounded-lg border border-[var(--brand-primary)]/30 bg-[var(--surface-elevated)] p-3.5"
              >
                <div className="text-xs font-semibold text-slate-100">
                  Create Zero-Shot Clone Profile
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">Profile Name</label>
                  <input
                    type="text"
                    required
                    value={newCloneName}
                    onChange={(e) => setNewCloneName(e.target.value)}
                    placeholder="e.g., Studio Narrator (Clean Mic)"
                    className="h-8 w-full rounded-md border border-slate-800 bg-slate-900 px-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-[var(--brand-primary)] focus:outline-none"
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
                    className="flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 hover:border-slate-600"
                  >
                    <UploadIcon className="size-3.5 text-[var(--brand-secondary)]" />
                    <span>Upload Audio/Video</span>
                  </button>

                  {!isRecording ? (
                    <button
                      type="button"
                      onClick={handleStartRecording}
                      className="flex items-center gap-1.5 rounded-md border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-200 hover:bg-rose-500/20"
                    >
                      <MicIcon className="size-3.5 text-rose-400" />
                      <span>Record Reference (3–15s)</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleStopRecording}
                      className="flex animate-pulse items-center gap-1.5 rounded-md bg-rose-600 px-2.5 py-1.5 text-xs font-medium text-white"
                    >
                      <SquareIcon className="size-3.5 fill-current" />
                      <span>Stop Recording</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between rounded border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-[11px] text-slate-300">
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
                    className="text-[var(--brand-primary)] hover:underline"
                  >
                    {isPlaying && nowPlaying?.id === 'clone-new-preview' ? 'Pause' : 'Listen'}
                  </button>
                </div>

                <div>
                  <label className="mb-1 flex items-center justify-between text-[11px] text-slate-400">
                    <span>Reference Transcript (ASR boundary)</span>
                    {isAnalyzingRef && (
                      <span className="animate-pulse text-[var(--brand-primary)]">
                        Transcribing & extracting voice traits…
                      </span>
                    )}
                  </label>
                  <textarea
                    rows={2}
                    value={newCloneTranscript}
                    onChange={(e) => setNewCloneTranscript(e.target.value)}
                    className="w-full rounded-md border border-slate-800 bg-slate-900 p-2 text-xs text-slate-100 focus:border-[var(--brand-primary)] focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setCreatingClone(false)}
                    className="rounded-md px-2.5 py-1 text-xs text-slate-400 hover:text-slate-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-md bg-[var(--brand-primary)] px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-[var(--brand-primary-hover)]"
                  >
                    Save Voice Profile
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Personality & Conditioning Presets */}
          <section className="rounded-xl border border-slate-800/80 bg-[var(--surface-panel)] p-4 shadow-sm">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                2. Delivery Tone & Cadence Presets
              </span>
              <span className="text-[11px] text-slate-500">Validated tokens</span>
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
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[var(--brand-primary)]/50 bg-[var(--brand-primary)]/15 text-[var(--brand-tint)]'
                        : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white'
                    }`}
                  >
                    {preset.name}
                  </button>
                );
              })}
            </div>
            <div className="mt-3">
              <label className="mb-1 block text-[11px] text-slate-400">
                Active Taxonomy Instruct String
              </label>
              <input
                type="text"
                value={customInstruct}
                onChange={(e) => setCustomInstruct(e.target.value)}
                placeholder="e.g. middle-aged, low pitch, british accent"
                className="h-8 w-full rounded-md border border-slate-800 bg-slate-900/90 px-2.5 font-mono text-xs text-slate-200 focus:border-[var(--brand-primary)] focus:outline-none"
              />
            </div>
          </section>
        </div>

        {/* Right Column: Script Editor & Synthesis Controls */}
        <div className="space-y-4 lg:col-span-7">
          <section className="flex flex-col rounded-xl border border-slate-800/80 bg-[var(--surface-panel)] p-4 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AudioLinesIcon className="size-4 text-[var(--brand-secondary)]" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  3. Script-to-Audio Editor
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Output Language:</span>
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

            <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-400">Quick Scripts:</span>
              {BABAR_SCRIPT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setCloneScript(preset.text);
                    setLanguage(preset.language);
                  }}
                  className="rounded-md border border-slate-800 bg-slate-900/90 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:border-[var(--brand-primary)]/50 hover:text-white"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <textarea
              rows={6}
              value={cloneScript}
              onChange={(e) => setCloneScript(e.target.value)}
              dir={/[\u0600-\u06FF]/.test(cloneScript) ? 'auto' : undefined}
              placeholder="Enter text in Urdu (اردو), English, or any of 646 supported languages to synthesize with your selected voice…"
              className="w-full resize-y rounded-lg border border-slate-800 bg-slate-950/80 p-3.5 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-[var(--brand-primary)]/70 focus:outline-none"
            />

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <div className="flex items-center gap-3 font-mono text-[11px]">
                <span>{wordCount} words</span>
                <span>·</span>
                <span>{cloneScript.length} chars</span>
                <span>·</span>
                <span>Est. ~{estSeconds}s audio</span>
              </div>
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:border-slate-700 hover:text-white"
              >
                <SlidersHorizontalIcon className="size-3.5 text-[var(--brand-primary)]" />
                <span>Production Overrides ({steps} steps · {speed}x)</span>
              </button>
            </div>

            {showAdvanced && (
              <div className="mt-3 grid grid-cols-1 gap-3 rounded-lg border border-slate-800/80 bg-slate-900/50 p-3.5 sm:grid-cols-2">
                <div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Speech Speed</span>
                    <span className="font-mono text-slate-200">{speed.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.05}
                    value={speed}
                    onChange={(e) => setSpeed(Number(e.target.value))}
                    className="mt-1.5 w-full accent-[var(--brand-primary)]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Inference Steps</span>
                    <span className="font-mono text-slate-200">{steps}</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={64}
                    step={2}
                    value={steps}
                    onChange={(e) => setSteps(Number(e.target.value))}
                    className="mt-1.5 w-full accent-[var(--brand-primary)]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">CFG Guidance Scale</span>
                    <span className="font-mono text-slate-200">{guidance.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={5.0}
                    step={0.1}
                    value={guidance}
                    onChange={(e) => setGuidance(Number(e.target.value))}
                    className="mt-1.5 w-full accent-[var(--brand-primary)]"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex-1">
                    <label className="block text-xs text-slate-400">Deterministic Seed</label>
                    <input
                      type="number"
                      value={seed}
                      onChange={(e) => setSeed(Number(e.target.value) || 42)}
                      className="mt-1 h-7 w-full rounded border border-slate-800 bg-slate-950 px-2 font-mono text-xs text-slate-200"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setSeed(Math.floor(Math.random() * 99999))}
                    title="Randomize seed"
                    className="mt-5 flex h-7 items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 text-xs text-slate-300 hover:text-white"
                  >
                    <RefreshCwIcon className="size-3" />
                    <span>New</span>
                  </button>
                </div>
                <div className="col-span-full flex items-center justify-between border-t border-slate-800/70 pt-2.5 text-xs">
                  <label className="flex items-center gap-2 text-slate-300">
                    <input
                      type="checkbox"
                      checked={watermarked}
                      onChange={(e) => setWatermarked(e.target.checked)}
                      className="accent-[var(--brand-primary)]"
                    />
                    <ShieldCheckIcon className="size-3.5 text-emerald-400" />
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
                    className="text-[11px] text-slate-400 hover:text-slate-200"
                  >
                    Reset defaults
                  </button>
                </div>
              </div>
            )}

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-800/80 pt-3.5">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <CheckCircle2Icon className="size-4 text-emerald-400" />
                <span>
                  Engine: <strong className="text-slate-200">{activeTtsEngine}</strong> (Zero-Shot GPU Ready · ~2.5s)
                </span>
              </div>
              <button
                type="button"
                disabled={isSynthesizing || !cloneScript.trim()}
                onClick={handleSynthesize}
                className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-[var(--brand-primary)] to-[var(--brand-secondary)] px-5 py-2 text-xs font-semibold text-slate-950 shadow-md transition-transform hover:scale-[1.01] disabled:opacity-50 cursor-pointer"
              >
                <SparklesIcon className={`size-4 ${isSynthesizing ? 'animate-spin' : ''}`} />
                <span>
                  {isSynthesizing
                    ? 'Cloning Voice on GPU (2–4s)…'
                    : 'Generate Cloned Audio'}
                </span>
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Bottom Section: Recent Takes & Output History */}
      <section className="rounded-xl border border-slate-800/80 bg-[var(--surface-panel)] p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Volume2Icon className="size-4 text-[var(--brand-primary)]" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Generated Audio Takes ({takes.length})
            </h2>
          </div>
          <span className="text-xs text-slate-500">Click Play / Pause on any take</span>
        </div>

        <div className="space-y-2">
          {takes.map((take) => {
            const takePlaybackId = `take-${take.id}`;
            const isTakePlaying = isPlaying && nowPlaying?.id === takePlaybackId;
            return (
              <div
                key={take.id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 transition-colors ${
                  isTakePlaying
                    ? 'border-[var(--brand-primary)]/50 bg-[var(--brand-primary)]/10'
                    : 'border-slate-800/70 bg-slate-900/40 hover:border-slate-700 hover:bg-slate-900/80'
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
                        ? 'bg-[var(--brand-primary)] text-slate-950 shadow-md'
                        : 'bg-[var(--brand-primary)]/15 text-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-slate-950'
                    }`}
                  >
                    {isTakePlaying ? (
                      <PauseIcon className="size-4 fill-current" />
                    ) : (
                      <PlayIcon className="size-4 fill-current" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-xs font-semibold text-slate-100">
                        {take.title}
                      </span>
                      {isTakePlaying && (
                        <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                          Playing
                        </span>
                      )}
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                        {take.voiceName}
                      </span>
                      <span className="rounded bg-slate-800/70 px-1.5 py-0.5 text-[10px] text-slate-400">
                        {take.language}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-xs text-slate-400">{take.text}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono text-[11px] text-slate-400">
                    {formatDuration(take.durationSec)}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleStarTake(take.id)}
                    aria-label="Star take"
                    className={`rounded p-1.5 ${
                      take.starred ? 'text-amber-400' : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <StarIcon className={`size-4 ${take.starred ? 'fill-current' : ''}`} />
                  </button>
                  <a
                    href={take.audioUrl}
                    download={`${take.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.wav`}
                    className="flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:border-slate-700 hover:text-white"
                  >
                    <DownloadIcon className="size-3.5" />
                    <span>WAV</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => deleteTake(take.id)}
                    aria-label="Delete take"
                    className="rounded p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400"
                  >
                    <Trash2Icon className="size-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
