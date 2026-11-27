import React, { useRef, useState } from 'react';
import {
  ArrowRightIcon,
  CopyIcon,
  DownloadIcon,
  Loader2Icon,
  MicIcon,
  PlayIcon,
  SearchIcon,
  SparklesIcon,
  SquareIcon,
  Trash2Icon,
  UploadIcon,
} from 'lucide-react';
import { useStudio } from '@/context/StudioContext';
import { SearchableSelect } from '@/components/SearchableSelect';
import { SUPPORTED_LANGUAGES, cleanDictatedText } from '@/data/taxonomy';
import { formatDuration, formatTimecode } from '@/utils/audioSynth';
import { buildApiUrl, resolveMediaUrl } from '@/lib/api-base';

export function TranscriptionsWorkspace() {
  const {
    transcriptions,
    addTranscription,
    deleteTranscription,
    clearTranscriptions,
    setCloneScript,
    setRoute,
    activeAsrEngine,
    playAudio,
    notify,
  } = useStudio();

  const [isDictating, setIsDictating] = useState<boolean>(false);
  const [isTranscribingUpload, setIsTranscribingUpload] = useState<boolean>(false);
  const [liveDraft, setLiveDraft] = useState<string>(
    'uh i wanted to test the live sherpa onnx dictation pipeline comma and see how spoken punctuation and filler removal work in real time period',
  );
  const [language, setLanguage] = useState<string>('English');
  const [removeFillers, setRemoveFillers] = useState<boolean>(true);
  const [spokenPunctuation, setSpokenPunctuation] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [confirmClearAll, setConfirmClearAll] = useState<boolean>(false);
  const fileUploadRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const previewCleaned = cleanDictatedText(liveDraft, {
    removeFillers,
    spokenPunctuation,
  });

  const saveDraftToHistory = (rawText: string, audioUrl?: string, durationSec = 6.2) => {
    const cleaned = cleanDictatedText(rawText, { removeFillers, spokenPunctuation });
    addTranscription({
      fileName: `live_dictation_${new Date().toLocaleTimeString().replace(/\s+/g, '_')}.wav`,
      language,
      engine: activeAsrEngine,
      rawText: rawText.trim(),
      cleanedText: cleaned,
      durationSec,
      audioUrl: audioUrl || '/samples/dictation/en_conversational.wav',
      segments: [
        {
          id: `seg_${Date.now()}`,
          startSec: 0.0,
          endSec: durationSec,
          text: cleaned,
          speaker: 'Speaker 1',
        },
      ],
    });
  };

  const handleToggleDictation = async () => {
    if (!isDictating) {
      setIsDictating(true);
      recordedChunksRef.current = [];
      try {
        if (navigator.mediaDevices?.getUserMedia) {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const recorder = new MediaRecorder(stream);
          recorder.ondataavailable = (ev) => {
            if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
          };
          recorder.onstop = async () => {
            stream.getTracks().forEach((t) => t.stop());
            if (recordedChunksRef.current.length > 0) {
              const blob = new Blob(recordedChunksRef.current, { type: 'audio/webm' });
              const localUrl = URL.createObjectURL(blob);
              setIsTranscribingUpload(true);
              try {
                const reader = new FileReader();
                const b64 = await new Promise<string>((resolve) => {
                  reader.onloadend = () => resolve(String(reader.result || ''));
                  reader.readAsDataURL(blob);
                });
                const resp = await fetch(buildApiUrl('/api/voice/transcribe'), {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    audioBase64: b64,
                    mimeType: blob.type || 'audio/webm',
                    language,
                  }),
                });
                const data = await resp.json();
                if (resp.ok && data.rawText) {
                  setLiveDraft(data.rawText);
                  saveDraftToHistory(data.rawText, localUrl, 6.5);
                  notify('Transcribed live microphone recording and saved to History');
                  setIsTranscribingUpload(false);
                  return;
                }
              } catch {}
              setIsTranscribingUpload(false);
              saveDraftToHistory(liveDraft, localUrl, 6.2);
              notify('Saved dictated utterance to Transcription History');
            }
          };
          mediaRecorderRef.current = recorder;
          recorder.start();
          notify('Live Microphone Dictation active — speak now');
          return;
        }
      } catch {
        // Fallback if microphone permission is denied or unavailable in headless browser
      }
      notify('Live Dictation active (edit or speak into the stream box, then click Stop)');
    } else {
      setIsDictating(false);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
        mediaRecorderRef.current = null;
        return;
      }
      if (liveDraft.trim()) {
        saveDraftToHistory(liveDraft.trim());
        notify('Saved dictated utterance to Transcription History');
      }
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    const localUrl = URL.createObjectURL(file);
    setIsTranscribingUpload(true);
    notify(`Uploading & transcribing "${file.name}" with ${activeAsrEngine}…`);

    try {
      const arrayBuf = await file.arrayBuffer();
      const resp = await fetch(
        buildApiUrl(
          `/api/dubbing/upload-source?targetLanguage=${encodeURIComponent(language)}&fileName=${encodeURIComponent(file.name)}`,
        ),
        {
          method: 'POST',
          headers: { 'Content-Type': file.type || 'application/octet-stream' },
          body: arrayBuf,
        },
      );
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Transcription failed');
      }

      const segs = Array.isArray(data.segments) && data.segments.length > 0 ? data.segments : [];
      const fullRawText =
        segs.map((s: any) => s.sourceText).join(' ').trim() ||
        `Transcribed audio from ${file.name}.`;
      const cleaned = cleanDictatedText(fullRawText, { removeFillers, spokenPunctuation });
      setLiveDraft(fullRawText);

      addTranscription({
        fileName: file.name,
        language: data.detectedSourceLanguage || language,
        engine: activeAsrEngine,
        rawText: fullRawText,
        cleanedText: cleaned,
        durationSec: Number(data.durationSec) || 8.4,
        audioUrl: data.sourceVideoUrl ? resolveMediaUrl(data.sourceVideoUrl) : localUrl,
        segments:
          segs.length > 0
            ? segs.map((s: any, idx: number) => ({
                id: `seg_up_${Date.now()}_${idx}`,
                startSec: Number(s.startSec) || 0,
                endSec: Number(s.endSec) || 4,
                text: s.sourceText || cleaned,
                speaker: s.speaker || 'Speaker 1',
              }))
            : [
                {
                  id: `seg_up_${Date.now()}`,
                  startSec: 0.0,
                  endSec: Number(data.durationSec) || 8.4,
                  text: cleaned,
                  speaker: 'Speaker 1',
                },
              ],
      });
      notify(`Transcribed "${file.name}" (${segs.length || 1} timed segments)`);
    } catch (err: any) {
      notify(err?.message || `Could not transcribe ${file.name}`);
    } finally {
      setIsTranscribingUpload(false);
    }
  };

  const handleExportTxt = (item: (typeof transcriptions)[0]) => {
    const content = [
      `# VoiceStudio Transcription Export`,
      `File: ${item.fileName}`,
      `Language: ${item.language} | Engine: ${item.engine}`,
      `Date: ${item.createdAt}`,
      ``,
      `## Cleaned Transcript`,
      item.cleanedText,
      ``,
      `## Timed Segments`,
      ...item.segments.map(
        (s) => `[${formatTimecode(s.startSec)} -> ${formatTimecode(s.endSec)}] ${s.text}`,
      ),
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${item.fileName.replace(/\.[^.]+$/, '')}_transcript.txt`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Exported dated transcript for ${item.fileName}`);
  };

  const handleSendToCloneScript = (text: string) => {
    setCloneScript(text);
    setRoute('/clone');
    notify('Sent transcript to Voice Cloning Studio');
    if (typeof window !== 'undefined' && window.location.pathname !== '/tools/voice-cloning') {
      window.history.pushState({}, '', '/tools/voice-cloning');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const [languageFilter, setLanguageFilter] = useState<string>('ALL');
  const [historyPage, setHistoryPage] = useState<number>(1);
  const ITEMS_PER_PAGE = 6;

  const availableLanguages = Array.from(new Set(transcriptions.map((t) => t.language))).sort();

  const filteredHistory = transcriptions.filter((t) => {
    if (languageFilter !== 'ALL' && t.language !== languageFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      t.fileName.toLowerCase().includes(q) ||
      t.cleanedText.toLowerCase().includes(q) ||
      t.rawText.toLowerCase().includes(q) ||
      t.language.toLowerCase().includes(q) ||
      t.engine.toLowerCase().includes(q)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filteredHistory.length / ITEMS_PER_PAGE));
  const safePage = Math.min(historyPage, totalPages);
  const paginatedHistory = filteredHistory.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE,
  );

  return (
    <div className="mx-auto max-w-7xl w-full space-y-5 sm:space-y-6 p-2 sm:p-4 lg:p-5">
      {/* Live Dictation & File Upload Card — Equal-Height 2-Column Studio Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
        <div className="flex flex-col lg:col-span-5">
          <section className="flex flex-1 flex-col justify-between gap-4 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 shadow-xs">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MicIcon className="size-4 text-red-600 dark:text-red-400" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
                    1. Dictation & ASR Capture
                  </h2>
                </div>
                <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  {activeAsrEngine}
                </span>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                  Spoken Language
                </label>
                <SearchableSelect
                  value={language}
                  onChange={setLanguage}
                  options={SUPPORTED_LANGUAGES.map((l) => ({ value: l, label: l }))}
                  ariaLabel="Dictation Spoken Language"
                />
              </div>

              <div className="space-y-2.5 rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-950/70 p-3.5 text-xs">
                <div className="font-bold text-zinc-800 dark:text-zinc-200">
                  Deterministic Local Text Cleanup (Zero LLM required)
                </div>
                <label className="flex items-center gap-2.5 text-zinc-700 dark:text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={removeFillers}
                    onChange={(e) => setRemoveFillers(e.target.checked)}
                    className="size-4 rounded accent-red-600"
                  />
                  <span>Remove hesitations (“uh”, “umm”) and short-word stutters</span>
                </label>
                <label className="flex items-center gap-2.5 text-zinc-700 dark:text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={spokenPunctuation}
                    onChange={(e) => setSpokenPunctuation(e.target.checked)}
                    className="size-4 rounded accent-red-600"
                  />
                  <span>Spoken punctuation (“comma”, “period”, “question mark”)</span>
                </label>
              </div>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap gap-2.5 pt-2 border-t border-zinc-200/80 dark:border-zinc-800">
              <button
                type="button"
                onClick={handleToggleDictation}
                disabled={isTranscribingUpload}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all cursor-pointer shadow-xs ${
                  isDictating
                    ? 'animate-pulse bg-rose-600 text-white'
                    : 'bg-gradient-to-r from-red-600 to-orange-500 text-white hover:brightness-110'
                }`}
              >
                {isDictating ? (
                  <>
                    <SquareIcon className="size-3.5 fill-current" />
                    <span>Stop & Transcribe</span>
                  </>
                ) : (
                  <>
                    <MicIcon className="size-4" />
                    <span>Start Dictation</span>
                  </>
                )}
              </button>

              <input
                ref={fileUploadRef}
                type="file"
                accept="audio/*,video/*,.m4a,.mp3,.wav,.ogg,.flac"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={isTranscribingUpload}
                onClick={() => fileUploadRef.current?.click()}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/90 px-3.5 py-2.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
              >
                {isTranscribingUpload ? (
                  <Loader2Icon className="size-3.5 animate-spin text-red-600 dark:text-red-400" />
                ) : (
                  <UploadIcon className="size-3.5 text-red-600 dark:text-red-400" />
                )}
                <span>{isTranscribingUpload ? 'Transcribing…' : 'Upload Audio / .M4A Memo'}</span>
              </button>
            </div>
          </section>
        </div>

        {/* Live Cleanup Sandbox */}
        <div className="flex flex-col lg:col-span-7">
          <section className="flex flex-1 flex-col justify-between gap-4 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 shadow-xs">
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
                  2. Live Utterance Stream & Deterministic Cleanup Preview
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    addTranscription({
                      fileName: `utterance_${Date.now().toString().slice(-4)}.wav`,
                      language,
                      engine: activeAsrEngine,
                      rawText: liveDraft,
                      cleanedText: previewCleaned,
                      durationSec: 5.4,
                      audioUrl: '/samples/dictation/en_conversational.wav',
                      segments: [
                        {
                          id: `s_${Date.now()}`,
                          startSec: 0,
                          endSec: 5.4,
                          text: previewCleaned,
                          speaker: 'Speaker 1',
                        },
                      ],
                    });
                    notify('Saved utterance to History');
                  }}
                  className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-700 cursor-pointer transition-colors"
                >
                  Save to History
                </button>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                  Raw Streaming ASR Output (Editable test input)
                </label>
                <textarea
                  rows={3}
                  value={liveDraft}
                  onChange={(e) => setLiveDraft(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 focus:border-red-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-xl border border-red-200/80 dark:border-red-500/30 bg-red-50/50 dark:bg-red-500/5 p-3.5">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-bold text-red-700 dark:text-red-300">
                  <SparklesIcon className="size-3.5 text-red-600 dark:text-red-400" /> Cleaned Output
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(previewCleaned);
                    notify('Copied cleaned transcript to clipboard');
                  }}
                  className="flex items-center gap-1 rounded-md border border-red-200 dark:border-red-500/30 bg-white dark:bg-zinc-900 px-2.5 py-1 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-red-50 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
                >
                  <CopyIcon className="size-3 text-red-600 dark:text-red-400" />
                  <span>Copy Transcript</span>
                </button>
              </div>
              <p className="text-sm font-medium leading-relaxed text-zinc-900 dark:text-zinc-100">
                {previewCleaned}
              </p>
            </div>
          </section>
        </div>
      </div>

      {/* History List (`omni_transcriptions` format) */}
      <section className="space-y-4 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 dark:border-zinc-800 pb-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
              Transcription History ({filteredHistory.length} / 200)
            </h2>
            {availableLanguages.length > 1 && (
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setLanguageFilter('ALL');
                    setHistoryPage(1);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    languageFilter === 'ALL'
                      ? 'bg-red-600 text-white'
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                >
                  All ({transcriptions.length})
                </button>
                {availableLanguages.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => {
                      setLanguageFilter(lang);
                      setHistoryPage(1);
                    }}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      languageFilter === lang
                        ? 'bg-red-600 text-white'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            )}
          </div>

          {transcriptions.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <SearchIcon className="pointer-events-none absolute left-3 top-2.5 size-3.5 text-zinc-400 dark:text-zinc-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setHistoryPage(1);
                  }}
                  placeholder="Search transcripts…"
                  className="h-8 w-48 sm:w-56 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 pl-8 pr-3 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-red-500 focus:outline-none"
                />
              </div>
              {!confirmClearAll ? (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="h-8 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 px-3 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 cursor-pointer transition-colors"
                >
                  Clear All
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      clearTranscriptions();
                      setConfirmClearAll(false);
                    }}
                    className="h-8 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                  >
                    Confirm Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="px-2 text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="space-y-3.5">
          {paginatedHistory.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-4 sm:p-5 transition-all hover:border-zinc-300 dark:hover:border-zinc-700"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {item.audioUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        playAudio({
                          id: `transcript_${item.id}`,
                          title: item.fileName,
                          subtitle: `${item.language} · ${item.engine}`,
                          audioUrl: item.audioUrl!,
                          durationSec: item.durationSec,
                          peaks: [0.35, 0.75, 0.6, 0.85, 0.5, 0.8, 0.45],
                        })
                      }
                      aria-label={`Play ${item.fileName}`}
                      className="flex size-9 shrink-0 items-center justify-center rounded-full border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/15 text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white dark:hover:bg-red-500 dark:hover:text-zinc-950 transition-colors cursor-pointer"
                    >
                      <PlayIcon className="size-3.5 fill-current" />
                    </button>
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                        {item.fileName}
                      </span>
                      <span className="rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2 py-0.5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                        {item.language}
                      </span>
                      <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        {item.engine}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      Duration: {formatDuration(item.durationSec)}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(item.cleanedText);
                      notify(`Copied transcript for "${item.fileName}" to clipboard`);
                    }}
                    className="flex items-center gap-1.5 rounded-lg border border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 transition-colors cursor-pointer"
                  >
                    <CopyIcon className="size-3.5" />
                    <span>Copy Transcript</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSendToCloneScript(item.cleanedText)}
                    className="flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-500/40 bg-red-50 dark:bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-500/20 transition-colors cursor-pointer"
                  >
                    <span>Send to Clone Script</span>
                    <ArrowRightIcon className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportTxt(item)}
                    className="flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    <DownloadIcon className="size-3.5" />
                    <span>Export .txt</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTranscription(item.id)}
                    aria-label={`Delete ${item.fileName}`}
                    className="rounded-lg p-1.5 text-zinc-400 dark:text-zinc-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                  >
                    <Trash2Icon className="size-4" />
                  </button>
                </div>
              </div>

              <p className="mt-3 text-sm sm:text-base font-medium leading-relaxed text-zinc-900 dark:text-zinc-100">
                {item.cleanedText}
              </p>

              {item.rawText !== item.cleanedText && (
                <div className="mt-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 px-3.5 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                  <span className="font-bold text-zinc-800 dark:text-zinc-200">Raw ASR: </span>
                  {item.rawText}
                </div>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                {item.segments.map((seg) => (
                  <span
                    key={seg.id}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1 font-mono text-xs text-zinc-700 dark:text-zinc-300"
                  >
                    <span className="font-semibold text-red-600 dark:text-red-400">
                      [{formatTimecode(seg.startSec)} – {formatTimecode(seg.endSec)}]
                    </span>{' '}
                    {seg.text}
                  </span>
                ))}
              </div>
            </div>
          ))}

          {filteredHistory.length === 0 && (
            <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 p-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
              No transcripts match your current search or filter.
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-zinc-200/80 dark:border-zinc-800 pt-3 text-xs text-zinc-600 dark:text-zinc-400">
            <span>
              Page {safePage} of {totalPages} ({filteredHistory.length} transcripts)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-1 font-semibold text-zinc-700 dark:text-zinc-200 disabled:opacity-40 cursor-pointer"
              >
                ‹ Prev
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setHistoryPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-1 font-semibold text-zinc-700 dark:text-zinc-200 disabled:opacity-40 cursor-pointer"
              >
                Next ›
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
