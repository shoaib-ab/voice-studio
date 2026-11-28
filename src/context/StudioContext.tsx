import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import type {
  BatchQueueJob,
  DubProject,
  GenerationTake,
  LongformProject,
  ModelCatalogItem,
  TranscriptionEntry,
  VoiceDesignAttributes,
  VoiceProfile,
  WorkspaceRoute,
} from '@/types/voicestudio';
import {
  ARCHETYPE_CATALOG,
  DEFAULT_VD_STATES,
  INITIAL_MODEL_CATALOG,
  INITIAL_VOICE_PROFILES,
  PERSONALITY_PRESETS,
} from '@/data/taxonomy';
import {
  computeDeterministicPeaks,
  speakWithBrowserTts,
  stopBrowserSpeech,
  synthesizeNeuralSpeech,
  synthesizeSpeechWav,
} from '@/utils/audioSynth';
import {
  fetchPersistedVoicesFromFirestore,
  removeVoiceProfileFromFirestore,
  removeVoiceTakeFromFirestore,
  upsertVoiceProfileInFirestore,
  upsertVoiceTakeInFirestore,
} from '@/firebase';
import {
  computeOwnerBadge,
  computeOwnerHash,
  getOrCreateVaultKey,
  isOwnedByVault,
  isSystemVoiceProfile,
  isSystemVoiceTake,
  saveVaultKey,
} from '@/utils/voiceVault';
import { buildApiUrl, resolveMediaUrl } from '@/lib/api-base';

export interface ActivePlayback {
  id?: string;
  title: string;
  subtitle: string;
  audioUrl: string;
  durationSec: number;
  peaks: number[];
  autoPlay?: boolean;
  forceRestart?: boolean;
  isBrowserFallback?: boolean;
  text?: string;
  instruct?: string;
  language?: string;
  speed?: number;
  profileName?: string;
}

interface StudioContextValue {
  route: WorkspaceRoute;
  setRoute: (route: WorkspaceRoute) => void;
  sidebarCompact: boolean;
  setSidebarCompact: React.Dispatch<React.SetStateAction<boolean>>;
  contextSidebarOpen: boolean;
  setContextSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: React.Dispatch<React.SetStateAction<boolean>>;

  // Voice Profiles & Zero-Auth Ownership Vault
  vaultKey: string;
  ownerHash: string;
  ownerBadge: string;
  restoreVaultKey: (newKey: string) => boolean;
  canModifyProfile: (profile: VoiceProfile) => boolean;
  canModifyTake: (take: GenerationTake) => boolean;
  toggleProfileVisibility: (id: string) => void;
  toggleTakeVisibility: (id: string) => void;
  profiles: VoiceProfile[];
  selectedVoiceId: string;
  setSelectedVoiceId: (id: string) => void;
  addProfile: (profile: Omit<VoiceProfile, 'id' | 'created_at'>) => VoiceProfile;
  updateProfile: (id: string, patch: Partial<VoiceProfile>) => void;
  deleteProfile: (id: string) => void;
  toggleStarProfile: (id: string) => void;

  // Voice Design draft state (shared for Gallery -> Design handoff)
  designScript: string;
  setDesignScript: (script: string) => void;
  designStates: VoiceDesignAttributes;
  setDesignStates: React.Dispatch<React.SetStateAction<VoiceDesignAttributes>>;
  designSeed: number;
  setDesignSeed: (seed: number) => void;
  designLanguage: string;
  setDesignLanguage: (lang: string) => void;

  // Clone draft state (shared for Transcriptions -> Clone handoff)
  cloneScript: string;
  setCloneScript: (script: string) => void;

  // Generation Takes History
  takes: GenerationTake[];
  createSynthesisTake: (params: {
    title: string;
    text: string;
    voiceId: string;
    voiceName: string;
    kind: GenerationTake['kind'];
    language: string;
    instruct: string;
    speed?: number;
    steps?: number;
    guidance?: number;
    seed?: number;
    watermarked?: boolean;
    presetAudioUrl?: string;
  }) => Promise<GenerationTake>;
  toggleStarTake: (id: string) => void;
  deleteTake: (id: string) => void;

  // Global Audio Playback Dock
  nowPlaying: ActivePlayback | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  playAudio: (playback: ActivePlayback) => void;
  togglePlayPause: () => void;
  pauseAudio: () => void;
  seekAudio: (timeSec: number) => void;
  cyclePlaybackRate: () => void;
  closeNowPlaying: () => void;

  // Dubbing Projects
  dubProjects: DubProject[];
  activeDubId: string;
  setActiveDubId: (id: string) => void;
  updateDubProject: (id: string, updater: (prev: DubProject) => DubProject) => void;

  // Stories & Audiobook Projects
  longformProjects: LongformProject[];
  updateLongformProject: (id: string, updater: (prev: LongformProject) => LongformProject) => void;
  createStoryFromDub: (dub: DubProject) => void;

  // Transcriptions History
  transcriptions: TranscriptionEntry[];
  addTranscription: (entry: Omit<TranscriptionEntry, 'id' | 'createdAt'>) => TranscriptionEntry;
  deleteTranscription: (id: string) => void;
  clearTranscriptions: () => void;

  // Batch Queue
  batchJobs: BatchQueueJob[];
  addBatchJob: (job: Omit<BatchQueueJob, 'id' | 'createdAt' | 'status' | 'stage' | 'progress'>) => void;
  cancelBatchJob: (id: string) => void;
  deleteBatchJob: (id: string) => void;

  // Engines & Models
  activeTtsEngine: string;
  setActiveTtsEngine: (engine: string) => void;
  activeAsrEngine: string;
  setActiveAsrEngine: (engine: string) => void;
  activeTranslationEngine: string;
  setActiveTranslationEngine: (engine: string) => void;
  performanceTier: 'balanced' | 'high_quality' | 'low_vram';
  setPerformanceTier: (tier: 'balanced' | 'high_quality' | 'low_vram') => void;
  models: ModelCatalogItem[];
  installModel: (repoId: string) => void;
  removeModel: (repoId: string) => void;

  // Toast message
  toastMessage: string | null;
  notify: (msg: string) => void;
}

const INITIAL_TAKES: GenerationTake[] = [
  {
    id: 'take_babar_clean_slice',
    title: 'Babar Azam — Clean 8.2s Reference Prompt Slice (24kHz Mono)',
    text: 'آپ کو اچھی پارٹنرشپ کرنی پڑتی ہے، اچھی پارٹنرشپ میں بولنگ کرنی پڑتی ہے، اس پارٹنرشپ کو جو ہے وہ لانگ لے کے جانا پڑتا ہے۔',
    voiceId: 'clone_babar_azam',
    voiceName: 'Babar Azam (Clean 8.2s Prompt Slice)',
    kind: 'clone',
    language: 'Urdu',
    engine: 'omnivoice',
    instruct: 'Clean 8.2s continuous Urdu speech slice (00:24.8–00:33.0) used for zero-shot cloning',
    speed: 1.0,
    steps: 32,
    guidance: 2.5,
    seed: 42,
    watermarked: false,
    durationSec: 8.2,
    audioUrl: '/api/reference/babar-clean.wav',
    starred: true,
    createdAt: '2026-10-26T20:13:00Z',
    peaks: computeDeterministicPeaks('take_babar_clean_slice', 48),
  },
  {
    id: 'take_babar_orig_ref',
    title: 'Babar Azam — Full Uploaded Reference Sample (54.4s Audio)',
    text: 'دیکھیں میرے خیال سے رسپانسبلٹی پوری جو ہے وہ الیون اے سائیڈ کی ہوتی ہے، یہ نہیں کہ بولرز اگر کریں گے بیس آؤٹ تو بیٹسمینوں کا بھی رسپانسبلٹی ہے کہ وہ رنز کریں۔',
    voiceId: 'clone_babar_azam',
    voiceName: 'Babar Azam (Original 54.4s Reference)',
    kind: 'clone',
    language: 'Urdu',
    engine: 'omnivoice',
    instruct: 'Original uploaded reference audio (babar-voice-sample_1de63eeb.m4a)',
    speed: 1.0,
    steps: 32,
    guidance: 2.5,
    seed: 42,
    watermarked: false,
    durationSec: 54.4,
    audioUrl: '/assets/aistudio/babar-voice-sample_1de63eeb.m4a',
    starred: true,
    createdAt: '2026-10-26T20:11:00Z',
    peaks: computeDeterministicPeaks('take_babar_orig_ref', 48),
  },
  {
    id: 'take_demo_1',
    title: 'Studio Clone Output (k2-fsa/OmniVoice)',
    text: 'Welcome to VoiceStudio. Local zero-shot voice cloning, voice design, and video dubbing running directly on your hardware.',
    voiceId: 'demo_clone',
    voiceName: 'Studio Reference (Bundled Clone)',
    kind: 'clone',
    language: 'English',
    engine: 'omnivoice',
    instruct: 'middle-aged, moderate pitch, american accent',
    speed: 1.0,
    steps: 16,
    guidance: 2.0,
    seed: 42,
    watermarked: true,
    durationSec: 6.4,
    audioUrl: '/samples/demo_clone_output.wav',
    starred: false,
    createdAt: '2026-10-26T09:10:00Z',
    peaks: computeDeterministicPeaks('take_demo_1', 48),
  },
  {
    id: 'take_demo_2',
    title: 'The Librarian — Chapter 1 Opening',
    text: 'The clock tower struck thirteen, and for the first time in her life, Eleanor wondered if she had been counting wrong all along.',
    voiceId: 'feat_librarian',
    voiceName: 'The Librarian',
    kind: 'design',
    language: 'English',
    engine: 'omnivoice',
    instruct: 'female, middle-aged, low pitch, british accent',
    speed: 1.0,
    steps: 16,
    guidance: 2.0,
    seed: 42,
    watermarked: true,
    durationSec: 7.8,
    audioUrl: '/samples/voice_design/demo_voice_design_audiobook_uk_narrator.wav',
    starred: true,
    createdAt: '2026-10-26T09:30:00Z',
    peaks: computeDeterministicPeaks('take_demo_2', 48),
  },
];

const INITIAL_DUB_PROJECT: DubProject = {
  id: 'dub_demo_1',
  name: 'VoiceStudio Tour (Multilingual Dub)',
  sourceFileName: 'source.mp4',
  sourceLanguage: 'English',
  targetLanguages: ['Urdu', 'Hindi', 'Arabic', 'Español', 'Français', '中文', '日本語'],
  activeTargetLanguage: 'Urdu',
  timingStrategy: 'smart_fit',
  translateQuality: 'autofit',
  translationEngine: 'nllb',
  preserveBackground: false,
  smartFitFastCap: 1.5,
  smartFitSlowCap: 0.85,
  durationSec: 11.4,
  videoUrl: '/samples/demo/dubbing/source.mp4?v=hd2',
  dubbedVideoUrls: {
    Urdu: '/samples/demo/dubbing/dubbed_ur.mp4?v=hd2',
    Hindi: '/samples/demo/dubbing/dubbed_ur.mp4?v=hd2',
    Arabic: '/samples/demo/dubbing/dubbed_es.mp4?v=hd2',
    Español: '/samples/demo/dubbing/dubbed_es.mp4?v=hd2',
    Français: '/samples/demo/dubbing/dubbed_fr.mp4?v=hd2',
    中文: '/samples/demo/dubbing/dubbed_zh.mp4?v=hd2',
    日本語: '/samples/demo/dubbing/dubbed_ja.mp4?v=hd2',
  },
  segmentsByLang: {
    Urdu: [
      {
        id: 'seg_ur_1',
        speaker: 'Speaker 1',
        voiceId: 'clone_babar_azam',
        startSec: 0.2,
        endSec: 4.5,
        sourceText:
          'VoiceStudio is a desktop app for voice cloning, video dubbing, and voice design.',
        translatedText:
          'وائس اسٹوڈیو آواز کی کلوننگ، ویڈیو ڈبنگ اور وائس ڈیزائن کے لیے ایک ڈیسک ٹاپ ایپ ہے۔',
        direction: 'announcing',
        speed: 1.0,
        gain: 1.0,
        fitStatus: 'ok',
      },
      {
        id: 'seg_ur_2',
        speaker: 'Speaker 1',
        voiceId: 'clone_babar_azam',
        startSec: 4.7,
        endSec: 8.6,
        sourceText: 'It runs entirely on your machine. No accounts, no cloud, no API keys.',
        translatedText:
          'یہ مکمل طور پر آپ کے کمپیوٹر پر چلتی ہے۔ نہ کوئی اکاؤنٹ، نہ کلاؤڈ، اور نہ ہی کوئی اے پی آئی کلید۔',
        direction: 'calm',
        speed: 1.0,
        gain: 1.0,
        fitStatus: 'ok',
      },
      {
        id: 'seg_ur_3',
        speaker: 'Speaker 1',
        voiceId: 'clone_babar_azam',
        startSec: 8.9,
        endSec: 11.4,
        sourceText: 'Just open the app and start creating.',
        translatedText: 'بس ایپ کھولیں اور تخلیق کرنا شروع کریں۔',
        direction: 'energetic',
        speed: 1.0,
        gain: 1.0,
        fitStatus: 'ok',
      },
    ],
    Hindi: [
      {
        id: 'seg_hi_1',
        speaker: 'Speaker 1',
        voiceId: 'clone_babar_azam',
        startSec: 0.2,
        endSec: 4.5,
        sourceText:
          'VoiceStudio is a desktop app for voice cloning, video dubbing, and voice design.',
        translatedText:
          'वॉइसस्टूडियो आवाज़ क्लोनिंग, वीडियो डबिंग और वॉइस डिज़ाइन के लिए एक डेस्कटॉप ऐप है।',
        direction: 'announcing',
        speed: 1.0,
        gain: 1.0,
        fitStatus: 'ok',
      },
      {
        id: 'seg_hi_2',
        speaker: 'Speaker 1',
        voiceId: 'clone_babar_azam',
        startSec: 4.7,
        endSec: 8.6,
        sourceText: 'It runs entirely on your machine. No accounts, no cloud, no API keys.',
        translatedText:
          'यह पूरी तरह से आपके कंप्यूटर पर चलता है। कोई अकाउंट नहीं, कोई क्लाउड नहीं, कोई एपीआई कुंजी नहीं।',
        direction: 'calm',
        speed: 1.0,
        gain: 1.0,
        fitStatus: 'ok',
      },
      {
        id: 'seg_hi_3',
        speaker: 'Speaker 1',
        voiceId: 'clone_babar_azam',
        startSec: 8.9,
        endSec: 11.4,
        sourceText: 'Just open the app and start creating.',
        translatedText: 'बस ऐप खोलें और बनाना शुरू करें।',
        direction: 'energetic',
        speed: 1.0,
        gain: 1.0,
        fitStatus: 'ok',
      },
    ],
    Arabic: [
      {
        id: 'seg_ar_1',
        speaker: 'Speaker 1',
        voiceId: 'feat_anchor',
        startSec: 0.2,
        endSec: 4.5,
        sourceText:
          'VoiceStudio is a desktop app for voice cloning, video dubbing, and voice design.',
        translatedText:
          'فويس ستوديو هو تطبيق مكتبي لاستنساخ الصوت ودبلجة الفيديو وتصميم الأصوات.',
        direction: 'announcing',
        speed: 1.0,
        gain: 1.0,
        fitStatus: 'ok',
      },
      {
        id: 'seg_ar_2',
        speaker: 'Speaker 1',
        voiceId: 'feat_anchor',
        startSec: 4.7,
        endSec: 8.6,
        sourceText: 'It runs entirely on your machine. No accounts, no cloud, no API keys.',
        translatedText:
          'يعمل بالكامل على جهازك. بدون حسابات، بدون سحابة، وبدون مفاتيح واجهة برمجة التطبيقات.',
        direction: 'calm',
        speed: 1.0,
        gain: 1.0,
        fitStatus: 'ok',
      },
      {
        id: 'seg_ar_3',
        speaker: 'Speaker 1',
        voiceId: 'feat_anchor',
        startSec: 8.9,
        endSec: 11.4,
        sourceText: 'Just open the app and start creating.',
        translatedText: 'فقط افتح التطبيق وابدأ في الإبداع.',
        direction: 'energetic',
        speed: 1.0,
        gain: 1.0,
        fitStatus: 'ok',
      },
    ],
    Español: [
      {
        id: 'seg_1',
        speaker: 'Speaker 1',
        voiceId: 'demo_clone',
        startSec: 0.2,
        endSec: 4.5,
        sourceText:
          'VoiceStudio is a desktop app for voice cloning, video dubbing, and voice design.',
        translatedText:
          'VoiceStudio es una aplicación de escritorio para clonación de voz, doblaje de vídeo y diseño de voz.',
        direction: 'announcing',
        speed: 1.05,
        gain: 1.0,
        fitStatus: 'ok',
      },
      {
        id: 'seg_2',
        speaker: 'Speaker 1',
        voiceId: 'demo_clone',
        startSec: 4.7,
        endSec: 8.6,
        sourceText: 'It runs entirely on your machine. No accounts, no cloud, no API keys.',
        translatedText:
          'Funciona completamente en tu máquina. Sin cuentas, sin nube, sin claves de API.',
        direction: 'calm',
        speed: 1.0,
        gain: 1.0,
        fitStatus: 'ok',
      },
      {
        id: 'seg_3',
        speaker: 'Speaker 1',
        voiceId: 'feat_anchor',
        startSec: 8.9,
        endSec: 12.5,
        sourceText: 'Just open the app and start creating.',
        translatedText: 'Solo abre la aplicación y comienza a crear.',
        direction: 'energetic',
        speed: 1.0,
        gain: 1.0,
        fitStatus: 'ok',
      },
    ],
    Français: [
      {
        id: 'seg_fr_1',
        speaker: 'Speaker 1',
        voiceId: 'demo_clone',
        startSec: 0.2,
        endSec: 4.5,
        sourceText:
          'VoiceStudio is a desktop app for voice cloning, video dubbing, and voice design.',
        translatedText:
          'VoiceStudio est une application de bureau pour le clonage de voix, le doublage vidéo et la conception vocale.',
        direction: 'announcing',
        speed: 1.08,
        gain: 1.0,
        fitStatus: 'tight',
      },
      {
        id: 'seg_fr_2',
        speaker: 'Speaker 1',
        voiceId: 'demo_clone',
        startSec: 4.7,
        endSec: 8.6,
        sourceText: 'It runs entirely on your machine. No accounts, no cloud, no API keys.',
        translatedText:
          "Elle fonctionne entièrement sur votre machine. Pas de compte, pas de cloud, pas de clé d'API.",
        direction: 'calm',
        speed: 1.0,
        gain: 1.0,
        fitStatus: 'ok',
      },
      {
        id: 'seg_fr_3',
        speaker: 'Speaker 1',
        voiceId: 'feat_anchor',
        startSec: 8.9,
        endSec: 12.5,
        sourceText: 'Just open the app and start creating.',
        translatedText: "Ouvrez l'application et commencez à créer.",
        direction: 'energetic',
        speed: 1.0,
        gain: 1.0,
        fitStatus: 'ok',
      },
    ],
    中文: [
      {
        id: 'seg_zh_1',
        speaker: 'Speaker 1',
        voiceId: 'demo_clone',
        startSec: 0.2,
        endSec: 4.5,
        sourceText:
          'VoiceStudio is a desktop app for voice cloning, video dubbing, and voice design.',
        translatedText: 'VoiceStudio 是一款桌面应用，用于语音克隆、视频配音和声音设计。',
        direction: 'announcing',
        speed: 1.0,
        gain: 1.0,
        fitStatus: 'ok',
      },
      {
        id: 'seg_zh_2',
        speaker: 'Speaker 1',
        voiceId: 'demo_clone',
        startSec: 4.7,
        endSec: 8.6,
        sourceText: 'It runs entirely on your machine. No accounts, no cloud, no API keys.',
        translatedText: '它完全在你的电脑上运行。无需账户，无需云端，无需 API 密钥。',
        direction: 'calm',
        speed: 1.0,
        gain: 1.0,
        fitStatus: 'ok',
      },
      {
        id: 'seg_zh_3',
        speaker: 'Speaker 1',
        voiceId: 'feat_anchor',
        startSec: 8.9,
        endSec: 12.5,
        sourceText: 'Just open the app and start creating.',
        translatedText: '打开应用即可开始创作。',
        direction: 'energetic',
        speed: 1.0,
        gain: 1.0,
        fitStatus: 'ok',
      },
    ],
    日本語: [
      {
        id: 'seg_ja_1',
        speaker: 'Speaker 1',
        voiceId: 'demo_clone',
        startSec: 0.2,
        endSec: 4.5,
        sourceText:
          'VoiceStudio is a desktop app for voice cloning, video dubbing, and voice design.',
        translatedText:
          'VoiceStudioは、ボイスクローン、ビデオ吹き替え、ボイスデザインのためのデスクトップアプリです。',
        direction: 'announcing',
        speed: 1.04,
        gain: 1.0,
        fitStatus: 'ok',
      },
      {
        id: 'seg_ja_2',
        speaker: 'Speaker 1',
        voiceId: 'demo_clone',
        startSec: 4.7,
        endSec: 8.6,
        sourceText: 'It runs entirely on your machine. No accounts, no cloud, no API keys.',
        translatedText:
          'すべてお使いのコンピュータ上で動作します。アカウント、クラウド、APIキーは不要です。',
        direction: 'calm',
        speed: 1.0,
        gain: 1.0,
        fitStatus: 'ok',
      },
      {
        id: 'seg_ja_3',
        speaker: 'Speaker 1',
        voiceId: 'feat_anchor',
        startSec: 8.9,
        endSec: 12.5,
        sourceText: 'Just open the app and start creating.',
        translatedText: 'アプリを開けば、すぐに制作を始められます。',
        direction: 'energetic',
        speed: 1.0,
        gain: 1.0,
        fitStatus: 'ok',
      },
    ],
  },
  updatedAt: '2026-10-26T09:45:00Z',
};

const INITIAL_LONGFORM_PROJECTS: LongformProject[] = [
  {
    id: 'story_default',
    kind: 'stories',
    title: 'The Stone Bridge at Midnight',
    author: 'Eleanor Vance',
    narrator: 'The Librarian & Cast',
    year: '2026',
    genre: 'Mystery / Drama',
    description: 'A multi-character audio drama rendered with seamless pause and loudness mastering.',
    defaultVoiceId: 'feat_librarian',
    language: 'English',
    outputFormat: 'm4b',
    loudnessPreset: 'acx',
    globalSpeed: 1.0,
    gapBetweenLinesMs: 320,
    gapBetweenParagraphsMs: 650,
    trimSilence: true,
    characters: [
      { id: 'char_narrator', name: 'Narrator', voiceId: 'feat_librarian', color: '#F47FA3' },
      { id: 'char_captain', name: 'Captain Harland', voiceId: 'feat_crusty', color: '#F7AE73' },
      { id: 'char_elena', name: 'Elena', voiceId: 'feat_podcaster', color: '#38bdf8' },
    ],
    lines: [
      {
        id: 'line_ch1',
        type: 'chapter',
        characterId: 'char_narrator',
        text: '# Chapter 1: Beneath the Old Stone Bridge',
      },
      {
        id: 'line_1',
        type: 'line',
        characterId: 'char_narrator',
        text: 'The valley had been quiet for a hundred years, and tonight, for the first time, something stirred beneath the old stone bridge.',
        audioUrl: '/samples/voice_design/demo_voice_design_audiobook_uk_narrator.wav',
      },
      {
        id: 'line_2',
        type: 'line',
        characterId: 'char_captain',
        text: 'You came a long way for an answer you already had. Sit. The fire is warm, and the truth is not.',
        speedOverride: 0.95,
        audioUrl: '/samples/voice_design/demo_voice_design_gravelly_villain.wav',
      },
      {
        id: 'line_3',
        type: 'line',
        characterId: 'char_elena',
        text: 'Wait—nobody told the engineers the beacon was still transmitting from across the harbor!',
        speedOverride: 1.05,
        audioUrl: '/samples/voice_design/demo_voice_design_aussie_podcaster.wav',
      },
    ],
    manuscript: '',
    pronunciations: [
      { id: 'pron_1', word: 'OmniVoice', replacement: 'Om-nee-voyce', ipa: 'ˈɒmniˌvɔɪs' },
      { id: 'pron_2', word: 'CTranslate2', replacement: 'See-Translate-Two' },
    ],
    lastRenderUrl: '/samples/voice_design/demo_voice_design_audiobook_uk_narrator.wav',
    lastRenderDurationSec: 18.4,
    updatedAt: '2026-10-26T08:00:00Z',
  },
  {
    id: 'audiobook_default',
    kind: 'audiobook',
    title: 'Chronicles of the Coastal Observatory',
    author: 'Dr. Arthur Pendelton',
    narrator: 'The Librarian',
    year: '2026',
    genre: 'Science Fiction',
    description: 'Full-length audiobook with embedded M4B chapter markers and two-pass ACX mastering.',
    defaultVoiceId: 'feat_librarian',
    language: 'English',
    outputFormat: 'm4b',
    loudnessPreset: 'acx',
    globalSpeed: 1.0,
    gapBetweenLinesMs: 250,
    gapBetweenParagraphsMs: 600,
    trimSilence: true,
    characters: [
      { id: 'char_ab_narrator', name: 'Narrator', voiceId: 'feat_librarian', color: '#F47FA3' },
    ],
    lines: [],
    manuscript: `# Chapter 1: The Thirteenth Bell\n\nThe clock tower struck thirteen, and for the first time in her life, Eleanor wondered if she had been counting wrong all along. Along the cliffside, the receiver dishes turned slowly toward the northern horizon.\n\n[voice: The Anchor] Good evening. Topping our broadcast tonight: scientists at the coastal observatory have confirmed the signal is, in fact, repeating.\n\n# Chapter 2: Echoes in the Harbor\n\nBy dawn, the mist had settled over the stone jetty. Every instrument in the laboratory hummed in quiet resonance, waiting for the next pulse.`,
    pronunciations: [
      { id: 'pron_ab_1', word: 'Pendelton', replacement: 'Pen-del-ton' },
    ],
    lastRenderUrl: '/samples/voice_design/demo_voice_design_audiobook_uk_narrator.wav',
    lastRenderDurationSec: 26.2,
    updatedAt: '2026-10-26T08:30:00Z',
  },
];

const INITIAL_TRANSCRIPTIONS: TranscriptionEntry[] = [
  {
    id: 'tr_demo_1',
    fileName: 'en_technical.wav',
    language: 'English',
    engine: 'faster-whisper',
    rawText:
      'uh so the local Whisper large v3 pipeline computes word timestamps and speaker diarization directly on the GPU without sending audio over the network.',
    cleanedText:
      'So the local Whisper large-v3 pipeline computes word timestamps and speaker diarization directly on the GPU without sending audio over the network.',
    durationSec: 7.4,
    audioUrl: '/samples/dictation/en_technical.wav',
    segments: [
      {
        id: 'tseg_1',
        startSec: 0.0,
        endSec: 3.8,
        text: 'So the local Whisper large-v3 pipeline computes word timestamps',
        speaker: 'Speaker 1',
      },
      {
        id: 'tseg_2',
        startSec: 3.8,
        endSec: 7.4,
        text: 'and speaker diarization directly on the GPU without sending audio over the network.',
        speaker: 'Speaker 1',
      },
    ],
    createdAt: '2026-10-26T07:50:00Z',
  },
  {
    id: 'tr_demo_2',
    fileName: 'en_conversational.wav',
    language: 'English',
    engine: 'sherpa-onnx',
    rawText:
      'hey there umm i wanted to check if the voice cloning reference clip is ready for chapter two period',
    cleanedText:
      'Hey there, I wanted to check if the voice cloning reference clip is ready for chapter two.',
    durationSec: 5.2,
    audioUrl: '/samples/dictation/en_conversational.wav',
    segments: [
      {
        id: 'tseg_2_1',
        startSec: 0.0,
        endSec: 5.2,
        text: 'Hey there, I wanted to check if the voice cloning reference clip is ready for chapter two.',
        speaker: 'Speaker 1',
      },
    ],
    createdAt: '2026-10-26T07:20:00Z',
  },
  {
    id: 'tr_demo_3',
    fileName: 'fr_reservation.wav',
    language: 'French',
    engine: 'faster-whisper',
    rawText:
      'Bonjour, je voudrais confirmer notre séance d’enregistrement au studio pour demain matin à dix heures.',
    cleanedText:
      'Bonjour, je voudrais confirmer notre séance d’enregistrement au studio pour demain matin à dix heures.',
    durationSec: 5.8,
    audioUrl: '/samples/dictation/fr_reservation.wav',
    segments: [
      {
        id: 'tseg_3_1',
        startSec: 0.0,
        endSec: 5.8,
        text: 'Bonjour, je voudrais confirmer notre séance d’enregistrement au studio pour demain matin à dix heures.',
        speaker: 'Speaker 1',
      },
    ],
    createdAt: '2026-10-25T19:15:00Z',
  },
];

const INITIAL_BATCH_JOBS: BatchQueueJob[] = [
  {
    id: 'batch_1',
    fileName: 'keynote_opening_2026.mp4',
    fileSizeMb: 42.8,
    targetLanguages: ['Español', 'Français', '日本語'],
    voiceId: 'demo_clone',
    preserveBackground: true,
    status: 'completed',
    stage: 'done',
    progress: 100,
    createdAt: '2026-10-26T08:12:00Z',
  },
  {
    id: 'batch_2',
    fileName: 'product_walkthrough_v2.mp4',
    fileSizeMb: 18.4,
    targetLanguages: ['中文', 'German'],
    voiceId: 'feat_anchor',
    preserveBackground: true,
    status: 'completed',
    stage: 'done',
    progress: 100,
    createdAt: '2026-10-26T09:05:00Z',
  },
];

const StudioContext = createContext<StudioContextValue | null>(null);

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function StudioProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<WorkspaceRoute>('/pdf-tools');
  const [sidebarCompact, setSidebarCompact] = useState(false);
  const [contextSidebarOpen, setContextSidebarOpen] = useState(true);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  const [vaultKey, setVaultKey] = useState<string>(() => getOrCreateVaultKey());
  const ownerHash = computeOwnerHash(vaultKey);
  const ownerBadge = computeOwnerBadge(vaultKey);

  const [profiles, setProfiles] = useState<VoiceProfile[]>(() => {
    const initialKey = getOrCreateVaultKey();
    const initialOwnerHash = computeOwnerHash(initialKey);
    const initialBadge = computeOwnerBadge(initialKey);
    const loaded = loadJson('voicestudio.profiles.v2', INITIAL_VOICE_PROFILES);
    const existingIds = new Set(loaded.map((p) => p.id));
    const merged = [
      ...INITIAL_VOICE_PROFILES.filter((p) => !existingIds.has(p.id)),
      ...loaded,
    ];
    return merged.map((p) => {
      const isSys = isSystemVoiceProfile(p);
      const base: VoiceProfile = {
        ...p,
        locked: isSys || Boolean(p.locked),
        visibility: isSys ? 'system' : p.visibility || 'private',
        ownerHash: isSys ? '' : p.ownerHash || initialOwnerHash,
        ownerBadge: isSys ? 'Built-in Studio' : p.ownerBadge || initialBadge,
      };
      if (base.id === 'clone_babar_azam') {
        return {
          ...base,
          name: 'Babar Azam (Your Uploaded Sample · اردو / EN)',
          audio_url:
            base.audio_url && base.audio_url.startsWith('data:audio/')
              ? base.audio_url
              : '/api/reference/babar-clean.wav',
          ref_text:
            'آپ کو اچھی پارٹنرشپ کرنی پڑتی ہے، اچھی پارٹنرشپ میں بولنگ کرنی پڑتی ہے، اس پارٹنرشپ کو جو ہے وہ لانگ لے کے جانا پڑتا ہے۔',
        };
      }
      if (base.audio_url === '/assets/aistudio/babar-voice-sample_74691ef6.wav') {
        return { ...base, audio_url: '/api/reference/babar-clean.wav' };
      }
      return base;
    });
  });
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>('clone_babar_azam');

  const [designScript, setDesignScript] = useState<string>(
    'The clock tower struck thirteen, and for the first time in her life, Eleanor wondered if she had been counting wrong all along.',
  );
  const [designStates, setDesignStates] = useState<VoiceDesignAttributes>(() => ({
    ...DEFAULT_VD_STATES,
    Gender: 'female',
    Age: 'middle-aged',
    Pitch: 'low pitch',
    EnglishAccent: 'british accent',
  }));
  const [designSeed, setDesignSeed] = useState<number>(42);
  const [designLanguage, setDesignLanguage] = useState<string>('English');

  const [cloneScript, setCloneScript] = useState<string>(
    'الحمد للہ، لڑکوں نے آج بہت اچھی کرکٹ کھیلی۔ کرکٹ میں اتار چڑھاؤ آتا رہتا ہے، لیکن ہم اپنی غلطیوں سے سیکھ کر اگلے میچ میں مضبوط کم بیک کریں گے۔',
  );

  const sanitizeTakesList = (list: GenerationTake[]): GenerationTake[] => {
    const seenIds = new Set<string>();
    const result: GenerationTake[] = [];
    for (const raw of list) {
      if (!raw || !raw.id || raw.audioUrl?.startsWith('blob:')) continue;
      if (raw.title?.endsWith('— Preview')) continue;
      const fixedUrl =
        raw.audioUrl === '/assets/aistudio/babar-voice-sample_74691ef6.wav'
          ? '/assets/aistudio/babar-voice-sample_1de63eeb.m4a'
          : raw.audioUrl;
      let uniqueId = raw.id;
      if (seenIds.has(uniqueId)) {
        uniqueId = `${raw.id}_${Math.random().toString(36).slice(2, 6)}`;
      }
      seenIds.add(uniqueId);
      const isSys = isSystemVoiceTake(raw);
      result.push({
        ...raw,
        id: uniqueId,
        audioUrl: fixedUrl,
        locked: isSys || Boolean(raw.locked),
        visibility: isSys ? 'system' : raw.visibility || 'private',
        ownerHash: isSys ? '' : raw.ownerHash || ownerHash,
        ownerBadge: isSys ? 'Built-in Studio' : raw.ownerBadge || ownerBadge,
      });
    }
    return result;
  };

  const [takes, setTakes] = useState<GenerationTake[]>(() => {
    const loaded = loadJson('voicestudio.takes.v2', INITIAL_TAKES);
    const existingIds = new Set(loaded.map((t) => t.id));
    return sanitizeTakesList([
      ...INITIAL_TAKES.filter((t) => !existingIds.has(t.id)),
      ...loaded,
    ]);
  });
  const [nowPlaying, setNowPlaying] = useState<ActivePlayback | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const globalAudioRef = useRef<HTMLAudioElement | null>(null);
  const playbackSeqRef = useRef<number>(0);

  const [dubProjects, setDubProjects] = useState<DubProject[]>(() => {
    const loaded = loadJson('voicestudio.dub.v3', [INITIAL_DUB_PROJECT]);
    return loaded.map((proj) => {
      const cleanVideoUrl =
        proj.videoUrl && !proj.videoUrl.startsWith('blob:')
          ? proj.videoUrl
          : INITIAL_DUB_PROJECT.videoUrl;
      if (proj.id === 'dub_demo_1' && !proj.targetLanguages.includes('Urdu')) {
        return {
          ...proj,
          preserveBackground: false,
          videoUrl: cleanVideoUrl,
          targetLanguages: ['Urdu', ...proj.targetLanguages],
          dubbedVideoUrls: {
            ...proj.dubbedVideoUrls,
            Urdu: '/samples/demo/dubbing/dubbed_ur.mp4',
          },
          segmentsByLang: {
            ...proj.segmentsByLang,
            Urdu: INITIAL_DUB_PROJECT.segmentsByLang.Urdu,
          },
        };
      }
      return {
        ...proj,
        videoUrl: cleanVideoUrl,
      };
    });
  });
  const [activeDubId, setActiveDubId] = useState<string>('dub_demo_1');

  const [longformProjects, setLongformProjects] = useState<LongformProject[]>(() =>
    loadJson('voicestudio.longform.v1', INITIAL_LONGFORM_PROJECTS),
  );

  const [transcriptions, setTranscriptions] = useState<TranscriptionEntry[]>(() =>
    loadJson('voicestudio.transcriptions.v1', INITIAL_TRANSCRIPTIONS),
  );

  const [batchJobs, setBatchJobs] = useState<BatchQueueJob[]>(() =>
    loadJson('voicestudio.batch.v1', INITIAL_BATCH_JOBS),
  );

  const [activeTtsEngine, setActiveTtsEngine] = useState<string>('omnivoice');
  const [activeAsrEngine, setActiveAsrEngine] = useState<string>('faster-whisper');
  const [activeTranslationEngine, setActiveTranslationEngine] = useState<string>('nllb');
  const [performanceTier, setPerformanceTier] = useState<'balanced' | 'high_quality' | 'low_vram'>(
    'balanced',
  );
  const [models, setModels] = useState<ModelCatalogItem[]>(INITIAL_MODEL_CATALOG);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Hydrate persisted voices & generated takes from Firebase Firestore + server disk catalog on boot or Vault Key change
  useEffect(() => {
    fetchPersistedVoicesFromFirestore(vaultKey)
      .then((cloud) => {
        if (cloud.profiles.length > 0) {
          setProfiles((prev) => {
            const byId = new Map<string, VoiceProfile>();
            for (const p of prev) {
              // Keep system, public, or profiles owned by active vaultKey
              if (isSystemVoiceProfile(p) || p.visibility === 'public' || p.ownerHash === ownerHash) {
                byId.set(p.id, p);
              }
            }
            for (const cp of cloud.profiles) {
              const p = cp as unknown as VoiceProfile;
              if (p?.id && !byId.has(p.id)) {
                byId.set(p.id, p);
              }
            }
            return Array.from(byId.values());
          });
        } else {
          for (const p of INITIAL_VOICE_PROFILES.filter((vp) => vp.kind === 'clone')) {
            upsertVoiceProfileInFirestore(p, vaultKey);
          }
        }

        if (cloud.takes.length > 0) {
          setTakes((prev) => {
            const byId = new Map<string, GenerationTake>();
            for (const t of prev) {
              if (isSystemVoiceTake(t) || t.visibility === 'public' || t.ownerHash === ownerHash) {
                byId.set(t.id, t);
              }
            }
            for (const ct of cloud.takes) {
              if (ct?.id && !byId.has(ct.id) && !ct.title?.endsWith('— Preview')) {
                byId.set(ct.id, {
                  ...ct,
                  audioUrl:
                    ct.audioUrl === '/assets/aistudio/babar-voice-sample_74691ef6.wav'
                      ? '/assets/aistudio/babar-voice-sample_1de63eeb.m4a'
                      : ct.audioUrl,
                  peaks:
                    Array.isArray(ct.peaks) && ct.peaks.length > 0
                      ? ct.peaks
                      : computeDeterministicPeaks(ct.id, 48),
                });
              }
            }
            return sanitizeTakesList(Array.from(byId.values()));
          });
        } else {
          for (const t of INITIAL_TAKES.slice(0, 2)) {
            upsertVoiceTakeInFirestore(t, vaultKey);
          }
        }
      })
      .catch(() => {});

    fetch(buildApiUrl(`/api/voices/persisted?ownerHash=${encodeURIComponent(ownerHash)}`), {
      credentials: 'include',
      headers: { 'X-Voice-Owner-Hash': ownerHash },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        if (Array.isArray(data.profiles) && data.profiles.length > 0) {
          setProfiles((prev) => {
            const existingIds = new Set(prev.map((p) => p.id));
            const merged = [...prev];
            for (const sp of data.profiles) {
              if (!existingIds.has(sp.id)) {
                merged.unshift(
                  sp.audio_url === '/assets/aistudio/babar-voice-sample_74691ef6.wav'
                    ? { ...sp, audio_url: '/api/reference/babar-clean.wav' }
                    : sp,
                );
              }
            }
            return merged;
          });
        }
        if (Array.isArray(data.takes) && data.takes.length > 0) {
          setTakes((prev) => {
            const existingIds = new Set(prev.map((t) => t.id));
            const merged = [...prev];
            for (const st of data.takes) {
              if (!existingIds.has(st.id) && !st.title?.endsWith('— Preview')) {
                merged.unshift(st);
              }
            }
            return sanitizeTakesList(merged);
          });
        }
      })
      .catch(() => {});
  }, [vaultKey, ownerHash]);

  useEffect(() => {
    try {
      localStorage.setItem('voicestudio.profiles.v2', JSON.stringify(profiles));
    } catch {}
  }, [profiles]);

  useEffect(() => {
    try {
      localStorage.setItem(
        'voicestudio.takes.v2',
        JSON.stringify(takes.filter((t) => !t.audioUrl.startsWith('blob:'))),
      );
    } catch {}

    // Persist generated takes and custom profiles owned by this vault to server disk
    const timer = setTimeout(() => {
      const ownedProfiles = profiles.filter(
        (p) => !isSystemVoiceProfile(p) && isOwnedByVault(p, ownerHash),
      );
      const ownedTakes = takes.filter(
        (t) =>
          !t.audioUrl.startsWith('blob:') &&
          !isSystemVoiceTake(t) &&
          isOwnedByVault(t, ownerHash),
      );
      fetch(buildApiUrl('/api/voices/persisted'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Voice-Owner-Hash': ownerHash,
        },
        credentials: 'include',
        body: JSON.stringify({
          ownerHash,
          profiles: ownedProfiles,
          takes: ownedTakes,
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((res) => {
          if (res?.ok && Array.isArray(res.takes)) {
            const newest = res.takes.find((t: GenerationTake) => t.ownerHash === ownerHash) as
              | GenerationTake
              | undefined;
            if (newest) {
              upsertVoiceTakeInFirestore(newest, vaultKey);
            }
          }
        })
        .catch(() => {});
    }, 400);
    return () => clearTimeout(timer);
  }, [takes, profiles, ownerHash, vaultKey]);

  useEffect(() => {
    try {
      localStorage.setItem('voicestudio.dub.v3', JSON.stringify(dubProjects));
    } catch {}
  }, [dubProjects]);

  useEffect(() => {
    try {
      localStorage.setItem('voicestudio.longform.v1', JSON.stringify(longformProjects));
    } catch {}
  }, [longformProjects]);

  useEffect(() => {
    try {
      localStorage.setItem('voicestudio.transcriptions.v1', JSON.stringify(transcriptions));
    } catch {}
  }, [transcriptions]);

  const notify = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  // Global Cmd+K / Ctrl+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const restoreVaultKey = (newKey: string): boolean => {
    try {
      const normalized = saveVaultKey(newKey);
      setVaultKey(normalized);
      notify(`Switched active Voice Vault Key (${computeOwnerBadge(normalized)})`);
      return true;
    } catch (err: any) {
      notify(err?.message || 'Invalid Vault Key format');
      return false;
    }
  };

  const canModifyProfile = (profile: VoiceProfile): boolean => {
    if (!profile || isSystemVoiceProfile(profile)) return false;
    return isOwnedByVault(profile, ownerHash);
  };

  const canModifyTake = (take: GenerationTake): boolean => {
    if (!take || isSystemVoiceTake(take)) return false;
    return isOwnedByVault(take, ownerHash);
  };

  const addProfile = (data: Omit<VoiceProfile, 'id' | 'created_at'>): VoiceProfile => {
    const visibility = data.visibility === 'public' ? 'public' : 'private';
    const created: VoiceProfile = {
      ...data,
      id: `vp_${Math.random().toString(36).slice(2, 9)}`,
      locked: false,
      visibility,
      ownerHash,
      ownerBadge,
      created_at: new Date().toISOString(),
    };
    setProfiles((prev) => [created, ...prev]);
    setSelectedVoiceId(created.id);
    upsertVoiceProfileInFirestore(created, vaultKey);
    notify(
      visibility === 'private'
        ? `Saved "${created.name}" to your Private Browser Vault`
        : `Shared "${created.name}" to Community Library (Read-Only for others)`,
    );
    return created;
  };

  const updateProfile = (id: string, patch: Partial<VoiceProfile>) => {
    setProfiles((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          if (!canModifyProfile(p)) {
            notify('Protected or community voice cannot be modified by another visitor');
            return p;
          }
          const updated = { ...p, ...patch };
          upsertVoiceProfileInFirestore(updated, vaultKey);
          return updated;
        }
        return p;
      }),
    );
  };

  const toggleProfileVisibility = (id: string) => {
    setProfiles((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        if (!canModifyProfile(p)) {
          notify('Only the creator of this voice can change its visibility');
          return p;
        }
        const nextVis: 'private' | 'public' = p.visibility === 'public' ? 'private' : 'public';
        const updated: VoiceProfile = { ...p, visibility: nextVis };
        upsertVoiceProfileInFirestore(updated, vaultKey);
        notify(
          nextVis === 'public'
            ? `"${p.name}" is now Public (others can use it, only you can delete it)`
            : `"${p.name}" is now Private to your Browser Vault`,
        );
        return updated;
      }),
    );
  };

  const deleteProfile = (id: string) => {
    const target = profiles.find((p) => p.id === id);
    if (!target) return;
    if (isSystemVoiceProfile(target)) {
      notify('Built-in Studio voices are protected and cannot be deleted');
      return;
    }
    if (!canModifyProfile(target)) {
      notify('Read-Only Community Voice: Only the creator who uploaded this voice can delete it');
      return;
    }

    removeVoiceProfileFromFirestore(target, vaultKey);
    fetch(buildApiUrl('/api/voices/delete'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Voice-Owner-Hash': ownerHash,
      },
      body: JSON.stringify({ kind: 'profile', id, ownerHash }),
    }).catch(() => {});

    setProfiles((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (selectedVoiceId === id && next[0]) {
        setSelectedVoiceId(next[0].id);
      }
      return next;
    });
    notify(`Deleted voice profile "${target.name}" from your Vault`);
  };

  const toggleStarProfile = (id: string) => {
    setProfiles((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          const updated = { ...p, starred: !p.starred };
          if (canModifyProfile(p)) {
            upsertVoiceProfileInFirestore(updated, vaultKey);
          }
          return updated;
        }
        return p;
      }),
    );
  };

  const createSynthesisTake: StudioContextValue['createSynthesisTake'] = async ({
    title,
    text,
    voiceId,
    voiceName,
    kind,
    language,
    instruct,
    speed = 1.0,
    steps = 32,
    guidance = 2.5,
    seed = 42,
    watermarked = true,
    presetAudioUrl,
  }) => {
    const sourceProfile = profiles.find((p) => p.id === voiceId);
    const synth = synthesizeSpeechWav({ text, instruct, speed, seed });
    const audioUrl = presetAudioUrl || synth.audioUrl;
    const takeId = `take_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const take: GenerationTake = {
      id: takeId,
      title,
      text,
      voiceId,
      voiceName,
      kind,
      language,
      engine: activeTtsEngine,
      instruct,
      speed,
      steps,
      guidance,
      seed,
      watermarked,
      durationSec: synth.durationSec,
      audioUrl,
      starred: false,
      locked: false,
      visibility: 'private',
      ownerHash,
      ownerBadge,
      createdAt: new Date().toISOString(),
      peaks: synth.peaks,
    };

    const refUrl = sourceProfile?.audio_url || '';
    const refBase64 = refUrl.startsWith('data:audio/') ? refUrl : '';

    const neural = await synthesizeNeuralSpeech({
      text,
      instruct,
      language,
      profileName: voiceName,
      refText: sourceProfile?.ref_text || '',
      refAudioUrl: refUrl,
      refAudioBase64: refBase64,
      kind,
      steps,
      guidance,
      speed,
      seed,
    });

    const completedTake: GenerationTake = {
      ...take,
      engine: neural.engineLabel || activeTtsEngine,
      audioUrl: neural.audioUrl,
      durationSec: neural.durationSec,
      peaks: neural.peaks,
    };
    setTakes((prev) => [completedTake, ...prev.filter((t) => t.id !== takeId)]);
    upsertVoiceTakeInFirestore(completedTake, vaultKey);
    startAudioElementPlayback({
      id: `take-${completedTake.id}`,
      title: completedTake.title,
      subtitle: `${completedTake.voiceName} · ${completedTake.language} · ${completedTake.engine}`,
      audioUrl: neural.audioUrl,
      durationSec: neural.durationSec,
      peaks: neural.peaks,
      autoPlay: true,
      forceRestart: true,
      isBrowserFallback: !neural.isNeural,
      text: completedTake.text,
      instruct: completedTake.instruct,
      language: completedTake.language,
      speed: completedTake.speed,
      profileName: completedTake.voiceName,
    });
    if (!neural.isNeural) {
      notify('Backend TTS unavailable — using Browser Speech Engine');
    } else if (neural.engineLabel) {
      notify(`Ready: ${neural.engineLabel}`);
    }

    return completedTake;
  };

  const toggleStarTake = (id: string) => {
    setTakes((prev) =>
      prev.map((t) => {
        if (t.id === id) {
          const updated = { ...t, starred: !t.starred };
          if (canModifyTake(t)) {
            upsertVoiceTakeInFirestore(updated, vaultKey);
          }
          return updated;
        }
        return t;
      }),
    );
  };

  const toggleTakeVisibility = (id: string) => {
    setTakes((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        if (!canModifyTake(t)) {
          notify('Only the creator of this audio take can change its visibility');
          return t;
        }
        const nextVis: 'private' | 'public' = t.visibility === 'public' ? 'private' : 'public';
        const updated: GenerationTake = { ...t, visibility: nextVis };
        upsertVoiceTakeInFirestore(updated, vaultKey);
        notify(
          nextVis === 'public'
            ? 'Audio take shared to Public Library (Read-Only for others)'
            : 'Audio take set to Private (Only your Browser Vault)',
        );
        return updated;
      }),
    );
  };

  const deleteTake = (id: string) => {
    const target = takes.find((t) => t.id === id);
    if (!target) return;
    if (isSystemVoiceTake(target)) {
      notify('Built-in Studio demo takes are protected and cannot be deleted');
      return;
    }
    if (!canModifyTake(target)) {
      notify('Read-Only Community Take: Only the creator who generated this clip can delete it');
      return;
    }

    removeVoiceTakeFromFirestore(target, vaultKey);
    fetch(buildApiUrl('/api/voices/delete'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Voice-Owner-Hash': ownerHash,
      },
      body: JSON.stringify({ kind: 'take', id, ownerHash }),
    }).catch(() => {});

    setTakes((prev) => prev.filter((t) => t.id !== id));
    notify('Audio take deleted from your Vault');
  };

  const isRealAudioSource = (url: string) =>
    url.startsWith('data:audio/') ||
    url.startsWith('blob:') ||
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('/api/') ||
    url.startsWith('/generated-voices/') ||
    url.startsWith('/assets/aistudio/');

  const pauseOtherMediaElements = () => {
    if (typeof document === 'undefined') return;
    const mediaNodes = document.querySelectorAll('audio, video');
    mediaNodes.forEach((node) => {
      if (node !== globalAudioRef.current && node instanceof HTMLMediaElement && !node.paused) {
        try {
          node.pause();
        } catch {}
      }
    });
  };

  const startAudioElementPlayback = (track: ActivePlayback) => {
    playbackSeqRef.current += 1;
    const activeSeq = playbackSeqRef.current;

    stopBrowserSpeech();
    pauseOtherMediaElements();

    const normalizedUrl =
      track.audioUrl === '/assets/aistudio/babar-voice-sample_74691ef6.wav'
        ? '/api/reference/babar-clean.wav'
        : track.audioUrl;

    const normalizedTrack: ActivePlayback = {
      ...track,
      id: track.id || `${track.title}::${normalizedUrl}`,
      audioUrl: normalizedUrl,
    };

    setNowPlaying(normalizedTrack);
    setCurrentTime(0);
    setDuration(normalizedTrack.durationSec || 5);

    const el = globalAudioRef.current;
    if (!el) return;

    el.pause();
    el.src = resolveMediaUrl(normalizedUrl);
    el.playbackRate = playbackRate;
    el.volume = 1.0;

    if (normalizedTrack.autoPlay !== false) {
      if (normalizedTrack.isBrowserFallback && normalizedTrack.text) {
        speakWithBrowserTts({
          text: normalizedTrack.text,
          instruct: normalizedTrack.instruct,
          language: normalizedTrack.language,
          speed: normalizedTrack.speed,
        });
      }
      el.play()
        .then(() => {
          if (playbackSeqRef.current === activeSeq) {
            setIsPlaying(true);
          }
        })
        .catch(() => {
          if (playbackSeqRef.current === activeSeq) {
            setIsPlaying(false);
          }
        });
    } else {
      setIsPlaying(false);
    }
  };

  const togglePlayPause = () => {
    const el = globalAudioRef.current;
    if (!el || !nowPlaying) return;
    if (isPlaying && !el.paused) {
      playbackSeqRef.current += 1;
      el.pause();
      stopBrowserSpeech();
      setIsPlaying(false);
    } else {
      playbackSeqRef.current += 1;
      const activeSeq = playbackSeqRef.current;
      stopBrowserSpeech();
      pauseOtherMediaElements();
      if (el.ended || (duration > 0 && el.currentTime >= duration - 0.05)) {
        el.currentTime = 0;
        setCurrentTime(0);
      }
      el.playbackRate = playbackRate;
      el.play()
        .then(() => {
          if (playbackSeqRef.current === activeSeq) {
            setIsPlaying(true);
          }
        })
        .catch(() => {
          if (playbackSeqRef.current === activeSeq) {
            setIsPlaying(false);
          }
        });
    }
  };

  const pauseAudio = () => {
    playbackSeqRef.current += 1;
    const el = globalAudioRef.current;
    if (el) {
      el.pause();
    }
    stopBrowserSpeech();
    setIsPlaying(false);
  };

  const seekAudio = (timeSec: number) => {
    const clamped = Math.max(0, Math.min(duration || 0, timeSec));
    setCurrentTime(clamped);
    if (globalAudioRef.current) {
      globalAudioRef.current.currentTime = clamped;
    }
  };

  const cyclePlaybackRate = () => {
    const rates = [0.75, 1.0, 1.25, 1.5];
    const next = rates[(rates.indexOf(playbackRate) + 1) % rates.length];
    setPlaybackRate(next);
    if (globalAudioRef.current) {
      globalAudioRef.current.playbackRate = next;
    }
  };

  const playAudio = (playback: ActivePlayback) => {
    const incomingId = playback.id || `${playback.title}::${playback.audioUrl}`;
    const currentId = nowPlaying?.id || (nowPlaying ? `${nowPlaying.title}::${nowPlaying.audioUrl}` : '');

    // Toggle play/pause ONLY if clicking the exact same item (by unique id)
    if (!playback.forceRestart && nowPlaying && incomingId === currentId) {
      togglePlayPause();
      return;
    }

    // Immediately stop any currently playing audio before starting or synthesizing the next track
    if (globalAudioRef.current && !globalAudioRef.current.paused) {
      globalAudioRef.current.pause();
    }
    stopBrowserSpeech();
    pauseOtherMediaElements();
    setIsPlaying(false);

    let resolvedText = playback.text;
    let resolvedInstruct = playback.instruct;
    let resolvedLang = playback.language;
    let resolvedSpeed = playback.speed ?? 1.0;
    let resolvedProfileName = playback.profileName || playback.title;
    let resolvedKind: GenerationTake['kind'] = 'clone';

    const matchedTake = takes.find(
      (t) =>
        (`take-${t.id}` === playback.id) ||
        (t.audioUrl === playback.audioUrl && t.title === playback.title),
    );
    if (matchedTake) {
      resolvedText = resolvedText ?? matchedTake.text;
      resolvedInstruct = resolvedInstruct ?? matchedTake.instruct;
      resolvedLang = resolvedLang ?? matchedTake.language;
      resolvedSpeed = matchedTake.speed || 1.0;
      resolvedProfileName = matchedTake.voiceName;
      resolvedKind = matchedTake.kind;
    }

    if (!resolvedText) {
      const matchedProfile = profiles.find(
        (p) =>
          `profile-${p.id}` === playback.id ||
          p.name === playback.title ||
          playback.title.startsWith(p.name),
      );
      if (matchedProfile) {
        resolvedText = matchedProfile.ref_text;
        resolvedInstruct = resolvedInstruct ?? matchedProfile.instruct;
        resolvedLang = resolvedLang ?? matchedProfile.language;
        resolvedProfileName = matchedProfile.name;
        resolvedKind = matchedProfile.kind === 'clone' ? 'clone' : 'design';
      }
    }

    if (!resolvedText) {
      const matchedPreset = PERSONALITY_PRESETS.find(
        (pr) => pr.name === playback.title || pr.preview_url === playback.audioUrl,
      );
      if (matchedPreset) {
        resolvedText = matchedPreset.script || matchedPreset.description;
        resolvedInstruct = resolvedInstruct ?? matchedPreset.instruct;
        resolvedLang = resolvedLang ?? (matchedPreset.language || 'English');
        resolvedProfileName = matchedPreset.name;
        resolvedKind = 'design';
      }
    }

    if (!resolvedText) {
      const matchedArch = ARCHETYPE_CATALOG.find((a) => a.name === playback.title);
      if (matchedArch) {
        resolvedText = matchedArch.sample_script;
        resolvedInstruct = resolvedInstruct ?? matchedArch.instruct;
        resolvedLang = resolvedLang ?? matchedArch.language;
        resolvedProfileName = matchedArch.name;
        resolvedKind = 'design';
      }
    }

    if (!resolvedText) {
      const matchedTr = transcriptions.find(
        (tr) => tr.audioUrl === playback.audioUrl || tr.fileName === playback.title,
      );
      if (matchedTr) {
        resolvedText = matchedTr.cleanedText || matchedTr.rawText;
        resolvedLang = resolvedLang ?? matchedTr.language;
      }
    }

    const finalText = resolvedText || playback.title;
    const finalInstruct = resolvedInstruct || '';
    const finalLang = resolvedLang || 'English';

    const normalizedUrl =
      playback.audioUrl === '/assets/aistudio/babar-voice-sample_74691ef6.wav'
        ? '/api/reference/babar-clean.wav'
        : playback.audioUrl;

    const isRealAudio = isRealAudioSource(normalizedUrl);

    if (!isRealAudio) {
      playbackSeqRef.current += 1;
      const reqSeq = playbackSeqRef.current;
      notify(`Synthesizing preview for "${playback.title}"…`);
      synthesizeNeuralSpeech({
        text: finalText,
        instruct: finalInstruct,
        language: finalLang,
        profileName: resolvedProfileName,
        kind: resolvedKind,
        speed: resolvedSpeed,
      }).then((neural) => {
        if (playbackSeqRef.current !== reqSeq) return;
        startAudioElementPlayback({
          ...playback,
          id: incomingId,
          audioUrl: neural.audioUrl,
          durationSec: neural.durationSec,
          peaks: neural.peaks,
          autoPlay: true,
          isBrowserFallback: !neural.isNeural,
          text: finalText,
          instruct: finalInstruct,
          language: finalLang,
          speed: resolvedSpeed,
          profileName: resolvedProfileName,
        });
      });
      return;
    }

    startAudioElementPlayback({
      ...playback,
      id: incomingId,
      audioUrl: normalizedUrl,
      autoPlay: true,
      text: finalText,
      instruct: finalInstruct,
      language: finalLang,
      speed: resolvedSpeed,
      profileName: resolvedProfileName,
    });
  };

  const closeNowPlaying = () => {
    pauseAudio();
    setNowPlaying(null);
    setCurrentTime(0);
  };

  const updateDubProject = (id: string, updater: (prev: DubProject) => DubProject) => {
    setDubProjects((prev) =>
      prev.map((proj) =>
        proj.id === id ? { ...updater(proj), updatedAt: new Date().toISOString() } : proj,
      ),
    );
  };

  const updateLongformProject = (
    id: string,
    updater: (prev: LongformProject) => LongformProject,
  ) => {
    setLongformProjects((prev) =>
      prev.map((proj) =>
        proj.id === id ? { ...updater(proj), updatedAt: new Date().toISOString() } : proj,
      ),
    );
  };

  const createStoryFromDub = (dub: DubProject) => {
    const segments = dub.segmentsByLang[dub.activeTargetLanguage] || [];
    const speakerNames = Array.from(new Set(segments.map((s) => s.speaker)));
    const colors = ['#F47FA3', '#F7AE73', '#38bdf8', '#a78bfa', '#34d399'];
    const chars = speakerNames.map((sp, i) => {
      const seg = segments.find((s) => s.speaker === sp);
      return {
        id: `char_dub_${i}`,
        name: sp,
        voiceId: seg?.voiceId || selectedVoiceId,
        color: colors[i % colors.length],
      };
    });
    const lines = segments.map((s, idx) => {
      const ch = chars.find((c) => c.name === s.speaker) || chars[0];
      return {
        id: `line_dub_${idx}`,
        type: 'line' as const,
        characterId: ch?.id || 'char_narrator',
        text: s.translatedText || s.sourceText,
        direction: s.direction,
        speedOverride: s.speed !== 1 ? s.speed : undefined,
      };
    });
    updateLongformProject('story_default', (prev) => ({
      ...prev,
      title: `${dub.name} (${dub.activeTargetLanguage} Story)`,
      characters: chars.length ? chars : prev.characters,
      lines: lines.length ? lines : prev.lines,
    }));
    setRoute('/stories');
    notify(`Created Story from "${dub.name}" (${segments.length} lines)`);
  };

  const addTranscription: StudioContextValue['addTranscription'] = (entry) => {
    const created: TranscriptionEntry = {
      ...entry,
      id: `tr_${Date.now().toString(36)}`,
      createdAt: new Date().toISOString(),
    };
    setTranscriptions((prev) => [created, ...prev.slice(0, 199)]);
    return created;
  };

  const deleteTranscription = (id: string) => {
    setTranscriptions((prev) => prev.filter((t) => t.id !== id));
  };

  const clearTranscriptions = () => {
    setTranscriptions([]);
    notify('Cleared transcription history');
  };

  const addBatchJob: StudioContextValue['addBatchJob'] = (job) => {
    const id = `batch_${Date.now().toString(36)}`;
    const created: BatchQueueJob = {
      ...job,
      id,
      status: 'running',
      stage: 'prepare',
      progress: 12,
      createdAt: new Date().toISOString(),
    };
    setBatchJobs((prev) => [created, ...prev]);
    notify(`Added "${job.fileName}" to batch queue`);

    // Simulate realistic stage progression
    const stages: [BatchQueueJob['stage'], number][] = [
      ['transcribe', 35],
      ['translate', 60],
      ['generate', 85],
      ['mix', 95],
      ['done', 100],
    ];
    stages.forEach(([stage, prog], idx) => {
      setTimeout(() => {
        setBatchJobs((prev) =>
          prev.map((j) =>
            j.id === id && j.status === 'running'
              ? {
                  ...j,
                  stage,
                  progress: prog,
                  status: stage === 'done' ? 'completed' : 'running',
                }
              : j,
          ),
        );
      }, (idx + 1) * 1100);
    });
  };

  const cancelBatchJob = (id: string) => {
    setBatchJobs((prev) =>
      prev.map((j) => (j.id === id ? { ...j, status: 'failed', stage: 'done' } : j)),
    );
    notify('Batch job cancelled');
  };

  const deleteBatchJob = (id: string) => {
    setBatchJobs((prev) => prev.filter((j) => j.id !== id));
  };

  const installModel = (repoId: string) => {
    setModels((prev) =>
      prev.map((m) => (m.repo_id === repoId ? { ...m, installing: true, progress: 15 } : m)),
    );
    [45, 78, 100].forEach((prog, idx) => {
      setTimeout(() => {
        setModels((prev) =>
          prev.map((m) =>
            m.repo_id === repoId
              ? prog === 100
                ? { ...m, installing: false, installed: true, progress: 100 }
                : { ...m, progress: prog }
              : m,
          ),
        );
        if (prog === 100) {
          notify(`Installed model ${repoId}`);
        }
      }, (idx + 1) * 700);
    });
  };

  const removeModel = (repoId: string) => {
    setModels((prev) =>
      prev.map((m) =>
        m.repo_id === repoId && !m.required ? { ...m, installed: false, progress: 0 } : m,
      ),
    );
    notify(`Removed model weights for ${repoId}`);
  };

  return (
    <StudioContext.Provider
      value={{
        route,
        setRoute,
        sidebarCompact,
        setSidebarCompact,
        contextSidebarOpen,
        setContextSidebarOpen,
        commandPaletteOpen,
        setCommandPaletteOpen,
        vaultKey,
        ownerHash,
        ownerBadge,
        restoreVaultKey,
        canModifyProfile,
        canModifyTake,
        toggleProfileVisibility,
        toggleTakeVisibility,
        profiles,
        selectedVoiceId,
        setSelectedVoiceId,
        addProfile,
        updateProfile,
        deleteProfile,
        toggleStarProfile,
        designScript,
        setDesignScript,
        designStates,
        setDesignStates,
        designSeed,
        setDesignSeed,
        designLanguage,
        setDesignLanguage,
        cloneScript,
        setCloneScript,
        takes,
        createSynthesisTake,
        toggleStarTake,
        deleteTake,
        nowPlaying,
        isPlaying,
        currentTime,
        duration,
        playbackRate,
        playAudio,
        togglePlayPause,
        pauseAudio,
        seekAudio,
        cyclePlaybackRate,
        closeNowPlaying,
        dubProjects,
        activeDubId,
        setActiveDubId,
        updateDubProject,
        longformProjects,
        updateLongformProject,
        createStoryFromDub,
        transcriptions,
        addTranscription,
        deleteTranscription,
        clearTranscriptions,
        batchJobs,
        addBatchJob,
        cancelBatchJob,
        deleteBatchJob,
        activeTtsEngine,
        setActiveTtsEngine,
        activeAsrEngine,
        setActiveAsrEngine,
        activeTranslationEngine,
        setActiveTranslationEngine,
        performanceTier,
        setPerformanceTier,
        models,
        installModel,
        removeModel,
        toastMessage,
        notify,
      }}
    >
      <audio
        ref={globalAudioRef}
        preload="auto"
        className="hidden"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
            setDuration(e.currentTarget.duration);
          }
        }}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
        onError={() => {
          setIsPlaying(false);
          const errSeq = playbackSeqRef.current;
          if (nowPlaying?.isBrowserFallback) {
            notify('Audio playback unavailable — check backend connection.');
            return;
          }
          if (nowPlaying?.text) {
            synthesizeNeuralSpeech({
              text: nowPlaying.text,
              instruct: nowPlaying.instruct || '',
              language: nowPlaying.language || 'English',
              profileName: nowPlaying.profileName || nowPlaying.title,
              speed: nowPlaying.speed || 1.0,
            }).then((neural) => {
              if (
                playbackSeqRef.current === errSeq &&
                globalAudioRef.current &&
                neural.audioUrl
              ) {
                if (!neural.isNeural && nowPlaying.text) {
                  speakWithBrowserTts({
                    text: nowPlaying.text,
                    instruct: nowPlaying.instruct,
                    language: nowPlaying.language,
                    speed: nowPlaying.speed,
                  });
                }
                globalAudioRef.current.src = neural.audioUrl;
                globalAudioRef.current.play().catch(() => {});
              }
            });
          }
        }}
      />
      {children}
    </StudioContext.Provider>
  );
}

export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error('useStudio must be used within StudioProvider');
  return ctx;
}
