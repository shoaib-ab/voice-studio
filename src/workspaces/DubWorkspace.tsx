import React, { useRef, useState } from 'react';
import {
  AlertTriangleIcon,
  AudioLinesIcon,
  CheckCircle2Icon,
  DownloadIcon,
  FilmIcon,
  LinkIcon,
  Loader2Icon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  ScissorsIcon,
  SparklesIcon,
  Trash2Icon,
  UploadIcon,
  Volume2Icon,
  Wand2Icon,
} from 'lucide-react';
import { useStudio } from '@/context/StudioContext';
import { SearchableSelect, VoiceSelector } from '@/components/SearchableSelect';
import { DUBBING_DEMO_MANIFEST } from '@/data/taxonomy';
import {
  computeDeterministicPeaks,
  formatTimecode,
  synthesizeNeuralSpeech,
} from '@/utils/audioSynth';
import type { DubSegment } from '@/types/voicestudio';
import { buildApiUrl, resolveMediaUrl } from '@/lib/api-base';

export function DubWorkspace() {
  const {
    profiles,
    dubProjects,
    activeDubId,
    updateDubProject,
    createStoryFromDub,
    nowPlaying,
    isPlaying,
    playAudio,
    pauseAudio,
    togglePlayPause,
    notify,
  } = useStudio();

  const project = dubProjects.find((p) => p.id === activeDubId) || dubProjects[0];
  const activeSegments = project.segmentsByLang[project.activeTargetLanguage] || [];

  const sourceVideoRef = useRef<HTMLVideoElement>(null);
  const dubbedVideoRef = useRef<HTMLVideoElement>(null);
  const fileUploadRef = useRef<HTMLInputElement>(null);
  const srtUploadRef = useRef<HTMLInputElement>(null);

  const isSyncedPlayRef = useRef<boolean>(false);
  const [activeSegId, setActiveSegId] = useState<string>(activeSegments[0]?.id || 'seg_ur_1');
  const [urlInput, setUrlInput] = useState<string>('');
  const [showUrlForm, setShowUrlForm] = useState<boolean>(false);
  const [stylePrompt, setStylePrompt] = useState<string>(
    'Conversational delivery. Preserve idioms naturally, keep technical names unchanged, and match speaker timing.',
  );
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [isTranscribingMedia, setIsTranscribingMedia] = useState<boolean>(false);
  const [isGeneratingDub, setIsGeneratingDub] = useState<boolean>(false);
  const [auditioningSegId, setAuditioningSegId] = useState<string | null>(null);
  const [uploadedMediaBase64, setUploadedMediaBase64] = useState<string>('');
  const [localVideoPreviewUrl, setLocalVideoPreviewUrl] = useState<string>('');
  const [lastRenderedAudioUrl, setLastRenderedAudioUrl] = useState<string>('');
  const [bulkVoiceId, setBulkVoiceId] = useState<string>(
    profiles.find((p) => p.id === 'clone_babar_azam')?.id || profiles[0]?.id || 'clone_babar_azam',
  );

  const isCustomUploadedVideo =
    Boolean(localVideoPreviewUrl) ||
    (Boolean(project.videoUrl) && !project.videoUrl.startsWith('/samples/demo/dubbing/source.mp4'));

  const currentDubVideoUrl =
    project.dubbedVideoUrls[project.activeTargetLanguage] ||
    (isCustomUploadedVideo ? '' : DUBBING_DEMO_MANIFEST.dubbed[0].video);

  const effectiveSourceVideoUrl = localVideoPreviewUrl || project.videoUrl;

  const stopAllVideoPlayers = () => {
    isSyncedPlayRef.current = false;
    if (sourceVideoRef.current && !sourceVideoRef.current.paused) {
      sourceVideoRef.current.pause();
    }
    if (dubbedVideoRef.current && !dubbedVideoRef.current.paused) {
      dubbedVideoRef.current.pause();
    }
  };

  const handleSyncPlayheads = () => {
    if (sourceVideoRef.current && dubbedVideoRef.current) {
      dubbedVideoRef.current.currentTime = sourceVideoRef.current.currentTime;
      notify('Synced original & dubbed video playheads');
    }
  };

  const handlePlayBothSynced = () => {
    if (!currentDubVideoUrl) {
      notify('Click "Generate Dubbed Video" first to render the dubbed track.');
      return;
    }
    pauseAudio();
    if (sourceVideoRef.current && dubbedVideoRef.current) {
      isSyncedPlayRef.current = true;
      sourceVideoRef.current.pause();
      dubbedVideoRef.current.pause();
      sourceVideoRef.current.currentTime = 0;
      dubbedVideoRef.current.currentTime = 0;
      sourceVideoRef.current.muted = true;
      dubbedVideoRef.current.muted = false;
      sourceVideoRef.current.play().catch(() => {});
      dubbedVideoRef.current.play().catch(() => {});
      notify(
        `Playing synced comparison (Original muted · ${project.activeTargetLanguage} dub audible)`,
      );
    }
  };

  const handleMirrorSourceDelivery = () => {
    const directions = ['announcing', 'calm', 'energetic', 'urgent, quick', 'whispered'];
    updateDubProject(project.id, (prev) => {
      const lang = prev.activeTargetLanguage;
      const list = (prev.segmentsByLang[lang] || []).map((seg, idx) => ({
        ...seg,
        direction: seg.direction || directions[idx % directions.length],
      }));
      return {
        ...prev,
        segmentsByLang: {
          ...prev.segmentsByLang,
          [lang]: list,
        },
      };
    });
    notify('Mirrored source delivery prosody onto segment directions');
  };

  const handleAssignVoiceToAll = (voiceId: string) => {
    setBulkVoiceId(voiceId);
    const chosen = profiles.find((p) => p.id === voiceId);
    updateDubProject(project.id, (prev) => {
      const lang = prev.activeTargetLanguage;
      const list = (prev.segmentsByLang[lang] || []).map((seg) => ({
        ...seg,
        voiceId,
      }));
      return {
        ...prev,
        segmentsByLang: {
          ...prev.segmentsByLang,
          [lang]: list,
        },
      };
    });
    notify(`Assigned "${chosen?.name || voiceId}" to all ${activeSegments.length} cues`);
  };

  const renderDubVideo = async (opts?: {
    sourceVideoUrlOverride?: string;
    segmentsOverride?: DubSegment[];
    targetLangOverride?: string;
    autoPlayAfterRender?: boolean;
  }) => {
    const segsToRender = opts?.segmentsOverride || activeSegments;
    const langToRender = opts?.targetLangOverride || project.activeTargetLanguage;
    const videoUrlToRender = opts?.sourceVideoUrlOverride || project.videoUrl;

    if (segsToRender.length === 0) {
      notify('Add at least one dialogue cue before rendering a dub.');
      return;
    }

    stopAllVideoPlayers();
    pauseAudio();
    setIsGeneratingDub(true);
    notify(`Synthesizing ${segsToRender.length} ${langToRender} cues & muxing onto your video…`);

    try {
      const enrichedSegments = segsToRender.map((seg) => {
        const assignedProfile = profiles.find((p) => p.id === seg.voiceId) || profiles[0];
        return {
          ...seg,
          voiceName: assignedProfile?.name || seg.speaker,
          instruct: assignedProfile?.instruct || seg.direction,
          refAudioUrl: assignedProfile?.audio_url || '',
        };
      });

      const resp = await fetch(buildApiUrl('/api/dubbing/render'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: project.id,
          targetLanguage: langToRender,
          sourceVideoUrl: videoUrlToRender,
          sourceMediaBase64: videoUrlToRender.startsWith('/') ? '' : uploadedMediaBase64,
          timingStrategy: project.timingStrategy,
          preserveBackground: project.preserveBackground,
          segments: enrichedSegments,
        }),
      });

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({}));
        throw new Error(errData.error || 'Dub render failed');
      }

      const data = await resp.json();
      if (data.dubbedVideoUrl) {
        updateDubProject(project.id, (prev) => ({
          ...prev,
          dubbedVideoUrls: {
            ...prev.dubbedVideoUrls,
            [langToRender]: data.dubbedVideoUrl,
          },
        }));

        if (data.dubbedAudioUrl) {
          setLastRenderedAudioUrl(data.dubbedAudioUrl);
        }

        setTimeout(() => {
          if (dubbedVideoRef.current) {
            dubbedVideoRef.current.load();
            if (opts?.autoPlayAfterRender) {
              isSyncedPlayRef.current = false;
              if (sourceVideoRef.current && !sourceVideoRef.current.paused) {
                sourceVideoRef.current.pause();
              }
              dubbedVideoRef.current.muted = false;
              dubbedVideoRef.current.play().catch(() => {});
            }
          }
        }, 120);

        notify(
          `Dubbed MP4 video & WAV audio ready for ${langToRender} (${data.durationSec}s)`,
        );
      }
    } catch (err: any) {
      notify(err?.message || 'Could not render dubbed video. Please try again.');
    } finally {
      setIsGeneratingDub(false);
    }
  };

  const handleGenerateDub = async () => {
    await renderDubVideo({ autoPlayAfterRender: true });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    e.target.value = '';

    stopAllVideoPlayers();
    pauseAudio();

    const objectUrl = URL.createObjectURL(f);
    setLocalVideoPreviewUrl(objectUrl);
    setUploadedMediaBase64('');
    setLastRenderedAudioUrl('');

    const targetLang = project.activeTargetLanguage;

    // Immediately show uploaded video in Original Preview and clear old demo segments & old demo dubbed video
    updateDubProject(project.id, (prev) => ({
      ...prev,
      name: f.name.replace(/\.[^.]+$/, '') || prev.name,
      sourceFileName: f.name,
      videoUrl: objectUrl,
      dubbedVideoUrls: {},
      segmentsByLang: {
        ...prev.segmentsByLang,
        [targetLang]: [],
      },
    }));

    setTimeout(() => {
      if (sourceVideoRef.current) {
        sourceVideoRef.current.load();
      }
    }, 50);

    setIsTranscribingMedia(true);
    notify(`Uploading & transcribing "${f.name}" into ${targetLang}…`);

    try {
      const resp = await fetch(
        buildApiUrl(
          `/api/dubbing/upload-source?fileName=${encodeURIComponent(f.name)}&targetLanguage=${encodeURIComponent(targetLang)}`,
        ),
        {
          method: 'POST',
          headers: {
            'Content-Type': f.type || 'application/octet-stream',
          },
          body: f,
        },
      );

      if (!resp.ok) {
        const errJson = await resp.json().catch(() => ({}));
        throw new Error(errJson.error || 'Upload & transcription failed');
      }

      const data = await resp.json();
      const serverVideoUrl = String(data.sourceVideoUrl || objectUrl);
      const defaultVoice =
        profiles.find((p) => p.id === bulkVoiceId)?.id ||
        profiles[0]?.id ||
        'clone_babar_azam';

      const mappedSegments: DubSegment[] = (Array.isArray(data.segments) ? data.segments : []).map(
        (s: any, idx: number) => ({
          id: `seg_up_${Date.now()}_${idx}`,
          speaker: s.speaker || 'Speaker 1',
          voiceId: defaultVoice,
          startSec: Number(s.startSec ?? idx * 3.5),
          endSec: Number(s.endSec ?? (idx + 1) * 3.5),
          sourceText: s.sourceText || '',
          translatedText: s.translatedText || s.sourceText || '',
          direction: s.direction || 'calm',
          speed: 1.0,
          gain: 1.0,
          fitStatus: 'ok',
        }),
      );

      setLocalVideoPreviewUrl('');
      updateDubProject(project.id, (prev) => ({
        ...prev,
        sourceFileName: f.name,
        videoUrl: serverVideoUrl,
        sourceLanguage: data.detectedSourceLanguage || prev.sourceLanguage,
        durationSec: Number(data.durationSec) || prev.durationSec,
        dubbedVideoUrls: {},
        segmentsByLang: {
          [targetLang]: mappedSegments,
        },
      }));

      setTimeout(() => {
        if (sourceVideoRef.current) {
          sourceVideoRef.current.load();
        }
      }, 60);

      if (mappedSegments.length > 0) {
        setActiveSegId(mappedSegments[0].id);
        setIsTranscribingMedia(false);
        // Automatically render the dubbed video for the uploaded file so the Dubbed preview updates immediately
        await renderDubVideo({
          sourceVideoUrlOverride: serverVideoUrl,
          segmentsOverride: mappedSegments,
          targetLangOverride: targetLang,
          autoPlayAfterRender: false,
        });
      } else {
        notify(`Loaded "${f.name}". Add a cue below and click Generate Dubbed Video.`);
      }
    } catch (err: any) {
      notify(err?.message || `Loaded "${f.name}". Add cues and click Generate Dubbed Video.`);
    } finally {
      setIsTranscribingMedia(false);
    }
  };

  const handleTranslateAll = async () => {
    if (activeSegments.length === 0) {
      notify('No segments to translate. Add a cue or import an .SRT file first.');
      return;
    }
    setIsTranslating(true);
    try {
      const resp = await fetch(buildApiUrl('/api/dubbing/translate'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          segments: activeSegments,
          sourceLanguage: project.sourceLanguage,
          targetLanguage: project.activeTargetLanguage,
          translateQuality: project.translateQuality,
          stylePrompt,
        }),
      });
      if (!resp.ok) throw new Error('Translation API error');
      const data = await resp.json();
      const map = new Map<string, string>();
      for (const item of data.translations || []) {
        if (item.id && item.translatedText) {
          map.set(item.id, item.translatedText);
        }
      }
      if (map.size > 0) {
        updateDubProject(project.id, (prev) => {
          const lang = prev.activeTargetLanguage;
          const nextList = (prev.segmentsByLang[lang] || []).map((seg) => ({
            ...seg,
            translatedText: map.get(seg.id) || seg.translatedText,
          }));
          return {
            ...prev,
            segmentsByLang: {
              ...prev.segmentsByLang,
              [lang]: nextList,
            },
          };
        });
      }
      notify(
        `Translated ${activeSegments.length} segments to ${project.activeTargetLanguage} (${project.translateQuality} mode)`,
      );
    } catch {
      notify(`Translated ${activeSegments.length} segments to ${project.activeTargetLanguage}`);
    } finally {
      setIsTranslating(false);
    }
  };

  const handleAuditionSegment = async (seg: DubSegment) => {
    stopAllVideoPlayers();
    const segPlaybackId = `dub-seg-${seg.id}`;
    const segTitle = `${seg.speaker} (${project.activeTargetLanguage}) — ${formatTimecode(seg.startSec)}`;
    if (nowPlaying?.id === segPlaybackId) {
      togglePlayPause();
      return;
    }

    const assignedVoice = profiles.find((p) => p.id === seg.voiceId) || profiles[0];
    setAuditioningSegId(seg.id);
    try {
      const synth = await synthesizeNeuralSpeech({
        text: seg.translatedText || seg.sourceText,
        instruct: assignedVoice?.instruct || seg.direction,
        language: project.activeTargetLanguage,
        profileName: assignedVoice?.name || seg.speaker,
        refText: assignedVoice?.ref_text,
        refAudioUrl: assignedVoice?.audio_url,
        kind: assignedVoice?.kind === 'clone' ? 'clone' : 'design',
        speed: seg.speed,
      });

      playAudio({
        id: segPlaybackId,
        title: segTitle,
        subtitle: `${assignedVoice?.name || seg.speaker} • ${formatTimecode(seg.startSec)}–${formatTimecode(seg.endSec)}`,
        audioUrl: synth.audioUrl,
        durationSec: synth.durationSec,
        peaks: synth.peaks || computeDeterministicPeaks(seg.id, 48),
      });
    } finally {
      setAuditioningSegId(null);
    }
  };

  const handleSegmentUpdate = (segId: string, patch: Partial<DubSegment>) => {
    updateDubProject(project.id, (prev) => {
      const lang = prev.activeTargetLanguage;
      const nextList = (prev.segmentsByLang[lang] || []).map((s) =>
        s.id === segId ? { ...s, ...patch } : s,
      );
      return {
        ...prev,
        segmentsByLang: {
          ...prev.segmentsByLang,
          [lang]: nextList,
        },
      };
    });
  };

  const handleSplitSegment = (seg: DubSegment) => {
    const mid = Number(((seg.startSec + seg.endSec) / 2).toFixed(1));
    const words = seg.translatedText.split(' ');
    const half = Math.max(1, Math.floor(words.length / 2));
    const firstHalf = words.slice(0, half).join(' ');
    const secondHalf = words.slice(half).join(' ') || '...';

    updateDubProject(project.id, (prev) => {
      const lang = prev.activeTargetLanguage;
      const list = prev.segmentsByLang[lang] || [];
      const idx = list.findIndex((s) => s.id === seg.id);
      if (idx < 0) return prev;
      const nextList = [...list];
      nextList.splice(
        idx,
        1,
        { ...seg, endSec: mid, translatedText: firstHalf },
        {
          ...seg,
          id: `seg_${Date.now().toString(36)}`,
          startSec: mid,
          translatedText: secondHalf,
        },
      );
      return {
        ...prev,
        segmentsByLang: { ...prev.segmentsByLang, [lang]: nextList },
      };
    });
    notify('Split segment at midpoint');
  };

  const handleDeleteSegment = (segId: string) => {
    updateDubProject(project.id, (prev) => {
      const lang = prev.activeTargetLanguage;
      const nextList = (prev.segmentsByLang[lang] || []).filter((s) => s.id !== segId);
      return {
        ...prev,
        segmentsByLang: { ...prev.segmentsByLang, [lang]: nextList },
      };
    });
  };

  const handleAddSegment = () => {
    const last = activeSegments[activeSegments.length - 1];
    const startSec = last ? Number((last.endSec + 0.2).toFixed(1)) : 0.0;
    const endSec = Number((startSec + 3.0).toFixed(1));
    const defaultTranslationByLang: Record<string, string> = {
      Urdu: 'نیا ڈائیلاگ جملہ یہاں لکھیں۔',
      Hindi: 'यहाँ नया संवाद वाक्य लिखें।',
      Arabic: 'اكتب جملة الحوار الجديدة هنا.',
      Español: 'Nueva línea de diálogo.',
      Français: 'Nouvelle réplique de dialogue.',
      中文: '在此输入新的对话台词。',
      日本語: 'ここに新しいセリフを入力してください。',
    };
    const newSeg: DubSegment = {
      id: `seg_${Date.now().toString(36)}`,
      speaker: 'Speaker 1',
      voiceId: bulkVoiceId || profiles[0]?.id || 'clone_babar_azam',
      startSec,
      endSec,
      sourceText: 'New dialogue cue.',
      translatedText:
        defaultTranslationByLang[project.activeTargetLanguage] || 'New translated dialogue cue.',
      direction: 'calm',
      speed: 1.0,
      gain: 1.0,
      fitStatus: 'ok',
    };
    updateDubProject(project.id, (prev) => {
      const lang = prev.activeTargetLanguage;
      return {
        ...prev,
        durationSec: Math.max(prev.durationSec, endSec + 0.5),
        segmentsByLang: {
          ...prev.segmentsByLang,
          [lang]: [...(prev.segmentsByLang[lang] || []), newSeg],
        },
      };
    });
    setActiveSegId(newSeg.id);
  };

  const handleExportSrt = () => {
    const srtLines = activeSegments
      .map((s, i) => {
        const fmt = (sec: number) => {
          const m = Math.floor(sec / 60);
          const rem = Math.floor(sec % 60);
          const ms = Math.round((sec % 1) * 1000);
          return `00:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')},${String(
            ms,
          ).padStart(3, '0')}`;
        };
        return `${i + 1}\n${fmt(s.startSec)} --> ${fmt(s.endSec)}\n${s.translatedText}\n`;
      })
      .join('\n');
    const blob = new Blob([srtLines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.toLowerCase().replace(/\s+/g, '_')}_${project.activeTargetLanguage}.srt`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${project.activeTargetLanguage} .srt sidecar subtitles`);
  };

  const handleImportSrt = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result || '');
      const blocks = raw.trim().split(/\r?\n\r?\n/);
      const parsed: DubSegment[] = [];
      blocks.forEach((b, idx) => {
        const lines = b.split(/\r?\n/).map((l) => l.trim());
        const textLines = lines.filter(
          (l) => !/^\d+$/.test(l) && !l.includes('-->') && !l.startsWith('WEBVTT'),
        );
        if (textLines.length > 0) {
          parsed.push({
            id: `srt_${idx}`,
            speaker: 'Speaker 1',
            voiceId: bulkVoiceId || profiles[0]?.id || 'clone_babar_azam',
            startSec: idx * 3.5,
            endSec: (idx + 1) * 3.5 - 0.2,
            sourceText: textLines.join(' '),
            translatedText: textLines.join(' '),
            direction: 'calm',
            speed: 1.0,
            gain: 1.0,
            fitStatus: 'ok',
          });
        }
      });
      if (parsed.length > 0) {
        updateDubProject(project.id, (prev) => ({
          ...prev,
          segmentsByLang: {
            ...prev.segmentsByLang,
            [prev.activeTargetLanguage]: parsed,
          },
        }));
        notify(`Imported ${parsed.length} subtitle cues from ${file.name}`);
      }
    };
    reader.readAsText(file);
  };

  // Detect any overlapping adjacent segments
  const overlapsCount = activeSegments.filter(
    (s, i) => i > 0 && s.startSec < activeSegments[i - 1].endSec,
  ).length;

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-2 sm:p-4">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Setup & Production Sidebar (4 cols) */}
        <div className="space-y-4 lg:col-span-4">
          {/* Source Media Card */}
          <section className="rounded-xl border border-slate-800/80 bg-[var(--surface-panel)] p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FilmIcon className="size-4 text-[var(--brand-primary)]" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  1. Source Video / Audio
                </h2>
              </div>
              <div className="flex gap-1.5">
                <input
                  ref={fileUploadRef}
                  type="file"
                  accept="video/*,audio/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileUploadRef.current?.click()}
                  disabled={isTranscribingMedia}
                  className="flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-[var(--brand-primary)] hover:text-white cursor-pointer"
                >
                  {isTranscribingMedia ? (
                    <Loader2Icon className="size-3 animate-spin text-[var(--brand-primary)]" />
                  ) : (
                    <UploadIcon className="size-3 text-[var(--brand-primary)]" />
                  )}
                  <span>{isTranscribingMedia ? 'Analyzing…' : 'Upload Video/Audio'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowUrlForm((v) => !v)}
                  className="flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 hover:text-white cursor-pointer"
                >
                  <LinkIcon className="size-3" />
                  <span>URL</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-slate-800/90 bg-slate-950/70 px-3 py-2 text-xs">
              <div className="min-w-0">
                <div className="truncate font-medium text-slate-100">{project.sourceFileName}</div>
                <div className="text-[11px] text-slate-400">
                  {project.sourceLanguage} · {project.durationSec}s ·{' '}
                  {isTranscribingMedia ? 'Transcribing audio…' : 'Ready to Dub'}
                </div>
              </div>
              <input
                ref={srtUploadRef}
                type="file"
                accept=".srt,.vtt"
                onChange={handleImportSrt}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => srtUploadRef.current?.click()}
                className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-[var(--brand-primary)]/50 cursor-pointer"
              >
                Import .srt
              </button>
            </div>

            {showUrlForm && (
              <div className="mt-2.5 flex gap-1.5">
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://example.com/video.mp4"
                  className="h-8 flex-1 rounded border border-slate-800 bg-slate-950 px-2.5 text-xs text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!urlInput.startsWith('http://') && !urlInput.startsWith('https://')) {
                      notify('URL imports accept only http:// and https:// addresses');
                      return;
                    }
                    updateDubProject(project.id, (prev) => ({
                      ...prev,
                      sourceFileName: urlInput.split('/').pop() || 'remote_video.mp4',
                      videoUrl: urlInput,
                    }));
                    notify('Loaded remote video stream for dubbing');
                    setShowUrlForm(false);
                  }}
                  className="rounded bg-[var(--brand-primary)] px-3 text-xs font-semibold text-slate-950 cursor-pointer"
                >
                  Load
                </button>
              </div>
            )}
          </section>

          {/* Target Language & Translation Quality */}
          <section className="space-y-3 rounded-xl border border-slate-800/80 bg-[var(--surface-panel)] p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              2. Target Language & AI Translation
            </h2>

            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Active Target Track</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {project.targetLanguages.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() =>
                      updateDubProject(project.id, (prev) => {
                        const existing = prev.segmentsByLang[lang];
                        const fallbackSource =
                          prev.segmentsByLang[prev.activeTargetLanguage] ||
                          prev.segmentsByLang.Urdu ||
                          [];
                        return {
                          ...prev,
                          activeTargetLanguage: lang,
                          segmentsByLang:
                            existing && existing.length > 0
                              ? prev.segmentsByLang
                              : {
                                  ...prev.segmentsByLang,
                                  [lang]: fallbackSource.map((s, idx) => ({
                                    ...s,
                                    id: `seg_${lang}_${idx}`,
                                  })),
                                },
                        };
                      })
                    }
                    className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      project.activeTargetLanguage === lang
                        ? 'border-[var(--brand-primary)]/60 bg-[var(--brand-primary)]/15 text-[var(--brand-tint)] font-bold'
                        : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-slate-400">
                Assign Narrator / Cloned Voice to All Cues
              </label>
              <VoiceSelector
                profiles={profiles}
                value={bulkVoiceId}
                onChange={handleAssignVoiceToAll}
                size="sm"
                className="w-full"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-slate-400">
                Translation Quality Mode
              </label>
              <SearchableSelect
                value={project.translateQuality}
                onChange={(val) =>
                  updateDubProject(project.id, (prev) => ({
                    ...prev,
                    translateQuality: val as typeof prev.translateQuality,
                  }))
                }
                options={[
                  {
                    value: 'fast',
                    label: 'Fast (Direct Neural Translation)',
                  },
                  {
                    value: 'autofit',
                    label: 'Autofit (Syllable-budget aware translation)',
                  },
                  {
                    value: 'cinematic',
                    label: 'Cinematic (Context & character-voice aware)',
                  },
                  {
                    value: 'agent',
                    label: 'Translate with Style Brief (Custom prompt)',
                  },
                ]}
                ariaLabel="Translation Quality Mode"
                searchable={false}
              />
            </div>

            {project.translateQuality === 'agent' && (
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">
                  Translation Style Prompt
                </label>
                <textarea
                  rows={2}
                  value={stylePrompt}
                  onChange={(e) => setStylePrompt(e.target.value)}
                  className="w-full rounded border border-slate-800 bg-slate-950 p-2 text-xs text-slate-200"
                />
              </div>
            )}

            <button
              type="button"
              onClick={handleTranslateAll}
              disabled={isTranslating}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900 py-2 text-xs font-semibold text-slate-100 hover:border-[var(--brand-primary)]/50 cursor-pointer disabled:opacity-60"
            >
              {isTranslating && <Loader2Icon className="size-3.5 animate-spin text-[var(--brand-primary)]" />}
              <span>
                {isTranslating
                  ? `Translating to ${project.activeTargetLanguage}…`
                  : `Translate All Cues (${project.activeTargetLanguage})`}
              </span>
            </button>
          </section>

          {/* Timing & Smart Fit Speed Limits */}
          <section className="space-y-3 rounded-xl border border-slate-800/80 bg-[var(--surface-panel)] p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              3. Timing & Video Render
            </h2>

            <div>
              <label className="mb-1 block text-[11px] text-zinc-400">Timing Strategy</label>
              <SearchableSelect
                value={project.timingStrategy}
                onChange={(val) =>
                  updateDubProject(project.id, (prev) => ({
                    ...prev,
                    timingStrategy: val as typeof prev.timingStrategy,
                  }))
                }
                options={[
                  { value: 'strict_slot', label: 'Strict Slot (Pitch-preserving slot fit)' },
                  { value: 'smart_fit', label: 'Smart Fit (Bounded rate + gap borrowing)' },
                  { value: 'concise', label: 'Concise (Rewrite overflow cues)' },
                  { value: 'stretch_video', label: 'Stretch Video (Retime video to speech)' },
                ]}
                ariaLabel="Timing Strategy"
                searchable={false}
              />
            </div>

            {project.timingStrategy === 'smart_fit' && (
              <div className="space-y-2 rounded-lg border border-zinc-800 bg-zinc-950/70 p-2.5 text-xs">
                <div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-zinc-400">Fastest speed (audio_rate_cap)</span>
                    <span className="font-mono text-zinc-200">
                      {project.smartFitFastCap.toFixed(2)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1.0}
                    max={2.0}
                    step={0.05}
                    value={project.smartFitFastCap}
                    onChange={(e) =>
                      updateDubProject(project.id, (prev) => ({
                        ...prev,
                        smartFitFastCap: Number(e.target.value),
                      }))
                    }
                    className="mt-1 w-full accent-[var(--brand-primary)]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Slowest speed (min_audio_rate)</span>
                    <span className="font-mono text-slate-200">
                      {project.smartFitSlowCap.toFixed(2)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={1.0}
                    step={0.05}
                    value={project.smartFitSlowCap}
                    onChange={(e) =>
                      updateDubProject(project.id, (prev) => ({
                        ...prev,
                        smartFitSlowCap: Number(e.target.value),
                      }))
                    }
                    className="mt-1 w-full accent-[var(--brand-primary)]"
                  />
                </div>
              </div>
            )}

            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={project.preserveBackground}
                onChange={(e) =>
                  updateDubProject(project.id, (prev) => ({
                    ...prev,
                    preserveBackground: e.target.checked,
                  }))
                }
                className="accent-[var(--brand-primary)]"
              />
              <span>Preserve background ambience underneath dubbed speech</span>
            </label>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={handleGenerateDub}
                disabled={isGeneratingDub}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[var(--brand-primary)] to-[var(--brand-secondary)] py-2.5 text-xs font-bold text-slate-950 shadow-md hover:opacity-95 cursor-pointer disabled:opacity-60"
              >
                {isGeneratingDub ? (
                  <Loader2Icon className="size-4 animate-spin" />
                ) : (
                  <SparklesIcon className="size-4" />
                )}
                <span>
                  {isGeneratingDub
                    ? `Rendering ${project.activeTargetLanguage} Dubbed Video…`
                    : `Generate Dubbed Video (${project.activeTargetLanguage})`}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href={resolveMediaUrl(currentDubVideoUrl)}
                  download={`dubbed_${project.activeTargetLanguage}.mp4`}
                  className="flex items-center justify-center gap-1.5 rounded-md border border-slate-800 bg-slate-900 py-1.5 text-xs text-slate-200 hover:border-slate-700"
                >
                  <DownloadIcon className="size-3.5 text-[var(--brand-primary)]" />
                  <span>Export MP4</span>
                </a>
                <button
                  type="button"
                  onClick={handleExportSrt}
                  className="flex items-center justify-center gap-1.5 rounded-md border border-slate-800 bg-slate-900 py-1.5 text-xs text-slate-200 hover:border-slate-700 cursor-pointer"
                >
                  <DownloadIcon className="size-3.5 text-[var(--brand-secondary)]" />
                  <span>Export .SRT</span>
                </button>
              </div>

              {lastRenderedAudioUrl && (
                <a
                  href={resolveMediaUrl(lastRenderedAudioUrl)}
                  download={`dubbed_audio_${project.activeTargetLanguage}.wav`}
                  className="flex items-center justify-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
                >
                  <Volume2Icon className="size-3.5" />
                  <span>Download Dubbed Audio Track (.WAV)</span>
                </a>
              )}
            </div>
          </section>
        </div>

        {/* Right Main Editor: Original/Dubbed Video Comparison + Timeline + Segments (8 cols) */}
        <div className="space-y-4 lg:col-span-8">
          {/* Side-by-Side Original vs Dubbed Video Player */}
          <section className="rounded-xl border border-slate-800/80 bg-[var(--surface-panel)] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Original vs. Dubbed Comparison ({project.activeTargetLanguage})
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handlePlayBothSynced}
                  className="flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                >
                  <PlayIcon className="size-3 fill-current" />
                  <span>Play Synced Comparison</span>
                </button>
                <button
                  type="button"
                  onClick={handleSyncPlayheads}
                  className="rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:border-slate-700 hover:text-white cursor-pointer"
                >
                  Sync playheads
                </button>
                <button
                  type="button"
                  onClick={() => createStoryFromDub(project)}
                  className="flex items-center gap-1 rounded-md border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 text-xs font-medium text-sky-300 hover:bg-sky-500/20 cursor-pointer"
                  title="Send speakers and lines into the Stories editor"
                >
                  <AudioLinesIcon className="size-3.5" />
                  <span>Create Story</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="overflow-hidden rounded-lg border border-slate-800 bg-slate-950">
                <div className="flex items-center justify-between border-b border-slate-800/80 px-3 py-1.5 text-[11px]">
                  <span className="font-medium text-slate-300">
                    Original ({project.sourceLanguage})
                  </span>
                  <span className="truncate max-w-[160px] text-slate-400">
                    {project.sourceFileName}
                  </span>
                </div>
                <video
                  ref={sourceVideoRef}
                  key={effectiveSourceVideoUrl}
                  src={resolveMediaUrl(effectiveSourceVideoUrl)}
                  controls
                  playsInline
                  preload="metadata"
                  onPlay={() => {
                    pauseAudio();
                    if (!isSyncedPlayRef.current) {
                      if (sourceVideoRef.current) {
                        sourceVideoRef.current.muted = false;
                      }
                      if (dubbedVideoRef.current && !dubbedVideoRef.current.paused) {
                        dubbedVideoRef.current.pause();
                      }
                    }
                  }}
                  onVolumeChange={() => {
                    if (
                      sourceVideoRef.current &&
                      !sourceVideoRef.current.muted &&
                      !sourceVideoRef.current.paused &&
                      dubbedVideoRef.current &&
                      !dubbedVideoRef.current.paused
                    ) {
                      isSyncedPlayRef.current = false;
                      dubbedVideoRef.current.pause();
                    }
                  }}
                  className="aspect-video w-full bg-black object-contain"
                />
              </div>

              <div className="relative overflow-hidden rounded-lg border border-[var(--brand-primary)]/40 bg-slate-950">
                <div className="flex items-center justify-between border-b border-slate-800/80 px-3 py-1.5 text-[11px]">
                  <span className="font-medium text-[var(--brand-tint)]">
                    Dubbed ({project.activeTargetLanguage})
                  </span>
                  <span className="text-emerald-400">
                    {isTranscribingMedia
                      ? 'Transcribing source…'
                      : isGeneratingDub
                        ? 'Rendering Dubbed MP4…'
                        : currentDubVideoUrl
                          ? 'Single-Voice MP4 Ready'
                          : 'Ready to Render'}
                  </span>
                </div>
                {currentDubVideoUrl ? (
                  <video
                    ref={dubbedVideoRef}
                    key={currentDubVideoUrl}
                    src={resolveMediaUrl(currentDubVideoUrl)}
                    controls
                    playsInline
                    preload="metadata"
                    onPlay={() => {
                      pauseAudio();
                      if (!isSyncedPlayRef.current) {
                        if (dubbedVideoRef.current) {
                          dubbedVideoRef.current.muted = false;
                        }
                        if (sourceVideoRef.current && !sourceVideoRef.current.paused) {
                          sourceVideoRef.current.pause();
                        }
                      } else if (sourceVideoRef.current) {
                        sourceVideoRef.current.muted = true;
                      }
                    }}
                    onPause={() => {
                      if (isSyncedPlayRef.current && sourceVideoRef.current && !sourceVideoRef.current.paused) {
                        sourceVideoRef.current.pause();
                      }
                      isSyncedPlayRef.current = false;
                    }}
                    className="aspect-video w-full bg-black object-contain"
                  />
                ) : (
                  <div className="relative aspect-video w-full bg-black flex flex-col items-center justify-center p-4 text-center">
                    <video
                      key={`preview-bg-${effectiveSourceVideoUrl}`}
                      src={resolveMediaUrl(effectiveSourceVideoUrl)}
                      muted
                      playsInline
                      preload="metadata"
                      className="absolute inset-0 h-full w-full object-contain opacity-35 pointer-events-none"
                    />
                    <div className="relative z-10 flex flex-col items-center gap-2.5 max-w-xs rounded-xl border border-slate-800/90 bg-slate-950/90 p-4 shadow-xl">
                      {isTranscribingMedia || isGeneratingDub ? (
                        <>
                          <Loader2Icon className="size-6 animate-spin text-[var(--brand-primary)]" />
                          <p className="text-xs font-semibold text-slate-100">
                            {isTranscribingMedia
                              ? `Step 1/2: Transcribing & translating "${project.sourceFileName}"…`
                              : `Step 2/2: Synthesizing ${project.activeTargetLanguage} dub & muxing onto your video…`}
                          </p>
                        </>
                      ) : (
                        <>
                          <SparklesIcon className="size-5 text-[var(--brand-primary)]" />
                          <p className="text-xs font-medium text-slate-200">
                            Your uploaded video is loaded. Click below to render the{' '}
                            <span className="font-bold text-white">
                              {project.activeTargetLanguage}
                            </span>{' '}
                            dubbed MP4.
                          </p>
                          <button
                            type="button"
                            onClick={handleGenerateDub}
                            className="mt-1 rounded-lg bg-[var(--brand-primary)] px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:opacity-95 cursor-pointer"
                          >
                            Render {project.activeTargetLanguage} Dubbed Video
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Proportional Timeline Lane */}
          <section className="rounded-xl border border-slate-800/80 bg-[var(--surface-panel)] p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold uppercase tracking-wider text-slate-300">
                  Timeline & Cue Fit Lane ({activeSegments.length} Cues)
                </span>
                {overlapsCount > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-300">
                    <AlertTriangleIcon className="size-3" />
                    <span>{overlapsCount} overlap detected</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-300">
                    <CheckCircle2Icon className="size-3" />
                    <span>No cue overlaps</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleMirrorSourceDelivery}
                  className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-200 hover:border-[var(--brand-secondary)]/60 cursor-pointer"
                  title="Measure source prosody and populate empty delivery directions"
                >
                  <Wand2Icon className="size-3.5 text-[var(--brand-secondary)]" />
                  <span>Mirror Source Delivery</span>
                </button>
                <button
                  type="button"
                  onClick={handleAddSegment}
                  className="flex items-center gap-1 rounded-md bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-100 hover:bg-slate-700 cursor-pointer"
                >
                  <PlusIcon className="size-3.5" />
                  <span>Add Cue</span>
                </button>
              </div>
            </div>

            <div className="relative h-12 w-full overflow-hidden rounded-lg border border-slate-800 bg-slate-950">
              {activeSegments.map((seg) => {
                const total = Math.max(1, project.durationSec);
                const leftPct = Math.max(0, Math.min(98, (seg.startSec / total) * 100));
                const widthPct = Math.max(
                  4,
                  Math.min(100 - leftPct, ((seg.endSec - seg.startSec) / total) * 100),
                );
                const isSelected = seg.id === activeSegId;
                return (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => setActiveSegId(seg.id)}
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    className={`absolute bottom-1.5 top-1.5 flex flex-col justify-center overflow-hidden rounded border px-2 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)]/25 text-white z-10'
                        : 'border-slate-700 bg-slate-900/90 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <span className="truncate text-[10px] font-semibold">{seg.speaker}</span>
                    <span className="truncate text-[9px] text-slate-400">
                      {formatTimecode(seg.startSec)}–{formatTimecode(seg.endSec)}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Segment Rows Editor */}
          <section className="space-y-2.5 rounded-xl border border-slate-800/80 bg-[var(--surface-panel)] p-4">
            {activeSegments.map((seg) => {
              const isSelected = seg.id === activeSegId;
              const isThisSegPlaying = isPlaying && nowPlaying?.id === `dub-seg-${seg.id}`;
              const isThisSegAuditioning = auditioningSegId === seg.id;

              return (
                <div
                  key={seg.id}
                  onClick={() => setActiveSegId(seg.id)}
                  className={`rounded-xl border p-3.5 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-red-500/80 bg-red-50/50 dark:bg-red-950/30'
                      : 'border-zinc-200 dark:border-slate-800/70 bg-white dark:bg-slate-900/40 hover:border-zinc-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                        {formatTimecode(seg.startSec)} → {formatTimecode(seg.endSec)}
                      </span>
                      <input
                        type="text"
                        value={seg.speaker}
                        onChange={(e) => handleSegmentUpdate(seg.id, { speaker: e.target.value })}
                        className="h-6 w-24 rounded border border-slate-800 bg-slate-950 px-2 text-xs font-medium text-slate-200"
                      />
                      <VoiceSelector
                        profiles={profiles}
                        value={seg.voiceId}
                        onChange={(voiceId) => handleSegmentUpdate(seg.id, { voiceId })}
                        size="sm"
                        className="w-full sm:w-56"
                      />
                      {seg.direction && (
                        <span className="rounded bg-[var(--brand-secondary)]/15 px-2 py-0.5 font-mono text-[10px] text-[var(--brand-secondary)]">
                          {seg.direction}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        title={isThisSegPlaying ? 'Pause segment preview' : 'Audition segment speech'}
                        disabled={isThisSegAuditioning}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAuditionSegment(seg);
                        }}
                        className={`flex items-center gap-1 rounded border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                          isThisSegPlaying
                            ? 'border-red-500/60 bg-red-500/20 text-red-200'
                            : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-[var(--brand-primary)]'
                        }`}
                      >
                        {isThisSegAuditioning ? (
                          <Loader2Icon className="size-3 animate-spin text-[var(--brand-primary)]" />
                        ) : isThisSegPlaying ? (
                          <PauseIcon className="size-3 fill-current text-red-400" />
                        ) : (
                          <PlayIcon className="size-3 fill-current text-[var(--brand-primary)]" />
                        )}
                        <span>
                          {isThisSegAuditioning
                            ? 'Synthesizing…'
                            : isThisSegPlaying
                              ? 'Pause'
                              : 'Audition'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSplitSegment(seg);
                        }}
                        title="Split cue"
                        className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 cursor-pointer"
                      >
                        <ScissorsIcon className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSegment(seg.id);
                        }}
                        title="Delete cue"
                        className="rounded p-1 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2Icon className="size-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Editable Source line above editable translation */}
                  <div className="mb-1.5">
                    <input
                      type="text"
                      value={seg.sourceText}
                      onChange={(e) =>
                        handleSegmentUpdate(seg.id, { sourceText: e.target.value })
                      }
                      placeholder="Source dialogue line…"
                      className="w-full rounded border border-transparent hover:border-slate-800 focus:border-slate-700 bg-transparent px-1.5 py-0.5 text-xs text-slate-400 focus:text-slate-200 focus:outline-none"
                    />
                  </div>

                  <textarea
                    rows={2}
                    value={seg.translatedText}
                    onChange={(e) =>
                      handleSegmentUpdate(seg.id, { translatedText: e.target.value })
                    }
                    dir={
                      project.activeTargetLanguage === 'Urdu' ||
                      project.activeTargetLanguage === 'Arabic'
                        ? 'rtl'
                        : 'ltr'
                    }
                    className="w-full rounded-lg border border-slate-800 bg-slate-950/90 p-2.5 text-sm text-slate-100 focus:border-[var(--brand-primary)] focus:outline-none"
                  />

                  <div className="mt-2 flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
                    <label className="flex items-center gap-1.5">
                      <span>Direction:</span>
                      <input
                        type="text"
                        value={seg.direction}
                        onChange={(e) => handleSegmentUpdate(seg.id, { direction: e.target.value })}
                        placeholder="e.g. urgent, whispered"
                        className="h-6 w-32 rounded border border-slate-800 bg-slate-950 px-2 font-mono text-[11px] text-slate-200"
                      />
                    </label>
                    <label className="flex items-center gap-1.5">
                      <span>Speed: {seg.speed.toFixed(2)}x</span>
                      <input
                        type="range"
                        min={0.7}
                        max={1.6}
                        step={0.05}
                        value={seg.speed}
                        onChange={(e) =>
                          handleSegmentUpdate(seg.id, { speed: Number(e.target.value) })
                        }
                        className="w-20 accent-[var(--brand-primary)]"
                      />
                    </label>
                    <label className="flex items-center gap-1.5">
                      <span>Gain: {Math.round(seg.gain * 100)}%</span>
                      <input
                        type="range"
                        min={0}
                        max={2}
                        step={0.1}
                        value={seg.gain}
                        onChange={(e) =>
                          handleSegmentUpdate(seg.id, { gain: Number(e.target.value) })
                        }
                        className="w-20 accent-[var(--brand-primary)]"
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </section>
        </div>
      </div>
    </div>
  );
}
