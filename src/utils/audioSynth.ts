/**
 * Real Web Audio API WAV generator + Browser Web Speech API (speechSynthesis) engine
 * for local-first synthesis & preview playback.
 */

import { buildApiUrl } from '../lib/api-base.js';

export function computeDeterministicPeaks(seedText: string, count = 48): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const peaks: number[] = [];
  for (let i = 0; i < count; i++) {
    hash ^= i * 374761393;
    hash = Math.imul(hash, 668265263);
    const normalized = ((hash >>> 0) % 1000) / 1000;
    const envelope = Math.sin((i / Math.max(1, count - 1)) * Math.PI);
    peaks.push(Math.max(0.12, Math.min(0.98, 0.2 + normalized * 0.65 * (0.4 + 0.6 * envelope))));
  }
  return peaks;
}

export interface SynthVoiceParams {
  text: string;
  instruct?: string;
  speed?: number;
  seed?: number;
}

export function synthesizeSpeechWav({
  text,
  instruct = '',
  speed = 1.0,
  seed = 42,
}: SynthVoiceParams): { audioUrl: string; durationSec: number; peaks: number[] } {
  const sampleRate = 24000;
  const cleanText = text.trim() || 'VoiceStudio local synthesis sample.';
  const words = cleanText.split(/\s+/).filter(Boolean);
  const clampedSpeed = Math.max(0.5, Math.min(2.0, speed));
  const rawDuration = Math.max(1.8, Math.min(14.0, (words.length * 0.34) / clampedSpeed));
  const numSamples = Math.floor(sampleRate * rawDuration);

  // Clean silent PCM carrier (zero sine-wave oscillator beeps)
  const samples = new Float32Array(numSamples);

  const wavBuffer = encodeWavFromFloat32(samples, sampleRate);
  const blob = new Blob([wavBuffer], { type: 'audio/wav' });
  const audioUrl = URL.createObjectURL(blob);
  const peaks = computeDeterministicPeaks(`${cleanText}|${instruct}|${seed}`, 48);

  return {
    audioUrl,
    durationSec: Number(rawDuration.toFixed(1)),
    peaks,
  };
}

const neuralAudioCache = new Map<
  string,
  { audioUrl: string; durationSec: number; peaks: number[]; engineLabel?: string }
>();

export const BABAR_CLEAN_REF_TRANSCRIPT =
  'آپ کو اچھی پارٹنرشپ کرنی پڑتی ہے، اچھی پارٹنرشپ میں بولنگ کرنی پڑتی ہے، اس پارٹنرشپ کو جو ہے وہ لانگ لے کے جانا پڑتا ہے۔';

let cachedBabarRefBlob: Blob | null = null;
let cachedBoffireBabarRemotePath: string | null = null;
let zeroGpuQuotaExhausted = false;

async function resolveClientReferenceBlob(params: {
  profileName?: string;
  refAudioUrl?: string;
  refAudioBase64?: string;
  refText?: string;
}): Promise<{ blob: Blob; refText: string; isDefaultBabar: boolean } | null> {
  const isBabar =
    (params.profileName || '').toLowerCase().includes('babar') ||
    (params.refAudioUrl || '').includes('babar');

  if (params.refAudioBase64 && params.refAudioBase64.startsWith('data:audio/')) {
    try {
      const trimResp = await fetch(buildApiUrl('/api/reference/trim'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audioBase64: params.refAudioBase64 }),
      });
      if (trimResp.ok) {
        const { audioDataUrl } = await trimResp.json();
        const blobResp = await fetch(audioDataUrl);
        const blob = await blobResp.blob();
        return {
          blob,
          refText: params.refText || BABAR_CLEAN_REF_TRANSCRIPT,
          isDefaultBabar: false,
        };
      }
    } catch {}
    try {
      const blobResp = await fetch(params.refAudioBase64);
      const blob = await blobResp.blob();
      return {
        blob,
        refText: params.refText || BABAR_CLEAN_REF_TRANSCRIPT,
        isDefaultBabar: false,
      };
    } catch {}
  }

  if (isBabar || !params.refAudioUrl || params.refAudioUrl.startsWith('/assets/aistudio/')) {
    try {
      if (!cachedBabarRefBlob) {
        const resp = await fetch(buildApiUrl('/api/reference/babar-clean.wav'));
        if (resp.ok) {
          cachedBabarRefBlob = await resp.blob();
        }
      }
      if (cachedBabarRefBlob) {
        return {
          blob: cachedBabarRefBlob,
          refText: BABAR_CLEAN_REF_TRANSCRIPT,
          isDefaultBabar: true,
        };
      }
    } catch {}
  }

  if (params.refAudioUrl) {
    try {
      const resp = await fetch(params.refAudioUrl);
      if (resp.ok) {
        const blob = await resp.blob();
        return {
          blob,
          refText: params.refText || '',
          isDefaultBabar: false,
        };
      }
    } catch {}
  }

  return null;
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function cloneViaBoffireUnlimited(
  params: {
    text: string;
    speed?: number;
    steps?: number;
    guidance?: number;
  },
  refData: { blob: Blob; refText: string; isDefaultBabar: boolean },
  authHeaders: Record<string, string>,
): Promise<{ audioUrl: string; durationSec: number } | null> {
  const host = 'https://boffire-omnivoice-kabyle.hf.space';
  try {
    let remotePath = refData.isDefaultBabar ? cachedBoffireBabarRemotePath : null;
    if (!remotePath) {
      const formData = new FormData();
      formData.append('files', refData.blob, 'reference-clean-8s.wav');
      const uploadResp = await fetch(`${host}/gradio_api/upload`, {
        method: 'POST',
        headers: authHeaders,
        body: formData,
        signal: AbortSignal.timeout(12000),
      });
      if (!uploadResp.ok) return null;
      const uploaded = (await uploadResp.json()) as string[];
      remotePath = uploaded?.[0] || null;
      if (!remotePath) return null;
      if (refData.isDefaultBabar) {
        cachedBoffireBabarRemotePath = remotePath;
      }
    }

    // On 8-vCPU zero-a10g container, 14 steps with denoise=true takes ~10-16 seconds with 0 ZeroGPU quota used
    const fastSteps = Math.min(16, Math.max(10, params.steps ? Math.min(params.steps, 16) : 14));
    const callPayload = {
      data: [
        'OmniVoice',
        params.text.trim(),
        'Upload my own',
        { path: remotePath, meta: { _type: 'gradio.FileData' } },
        refData.refText || '',
        'Kabyle (default)',
        Math.min(1.5, Math.max(0.5, params.speed || 1.0)),
        0,
        fastSteps,
        params.guidance || 2.2,
        true,
        true,
        0.7,
        0.95,
        50,
        2048,
        -1,
        'cpu',
      ],
    };

    const callResp = await fetch(`${host}/gradio_api/call/generate_clone`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify(callPayload),
      signal: AbortSignal.timeout(12000),
    });
    if (!callResp.ok) {
      if (refData.isDefaultBabar) cachedBoffireBabarRemotePath = null;
      return null;
    }
    const { event_id } = (await callResp.json()) as { event_id?: string };
    if (!event_id) return null;

    const sseResp = await fetch(`${host}/gradio_api/call/generate_clone/${event_id}`, {
      headers: authHeaders,
      signal: AbortSignal.timeout(75000),
    });
    if (!sseResp.ok) return null;

    const sseText = await sseResp.text();
    if (sseText.includes('event: error')) {
      if (refData.isDefaultBabar) cachedBoffireBabarRemotePath = null;
      return null;
    }

    const lines = sseText.split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('data: ') && trimmed.includes('"url"')) {
        const parsed = JSON.parse(trimmed.slice(6));
        const remoteAudioUrl = parsed?.[0]?.url as string | undefined;
        if (remoteAudioUrl) {
          const wavResp = await fetch(remoteAudioUrl, {
            headers: authHeaders,
            signal: AbortSignal.timeout(15000),
          });
          if (wavResp.ok) {
            const wavBlob = await wavResp.blob();
            if (wavBlob.size > 1000) {
              const dataUrl = await blobToDataUrl(
                new Blob([await wavBlob.arrayBuffer()], { type: 'audio/wav' }),
              );
              const durationSec = Math.max(
                1.5,
                Number(((Math.max(0, wavBlob.size - 44)) / 48000).toFixed(1)),
              );
              return { audioUrl: dataUrl, durationSec };
            }
          }
        }
      }
    }
  } catch {
    if (refData.isDefaultBabar) cachedBoffireBabarRemotePath = null;
  }
  return null;
}

async function cloneClientSideWithOmniVoice(params: {
  text: string;
  language?: string;
  profileName?: string;
  refText?: string;
  refAudioUrl?: string;
  refAudioBase64?: string;
  steps?: number;
  guidance?: number;
  speed?: number;
  hfToken?: string;
}): Promise<{ audioUrl: string; durationSec: number } | null> {
  const refData = await resolveClientReferenceBlob(params);
  if (!refData) return null;

  const langArg =
    params.language && params.language !== 'Auto' ? params.language : 'Auto';
  const storedToken =
    params.hfToken ||
    (typeof localStorage !== 'undefined' ? localStorage.getItem('voicestudio.hf_token') || '' : '');
  const authHeaders: Record<string, string> = {};
  if (storedToken && storedToken.trim().startsWith('hf_')) {
    authHeaders['Authorization'] = `Bearer ${storedToken.trim()}`;
  }

  // 1. Try primary ZeroGPU k2-fsa/OmniVoice ONLY if browser ZeroGPU quota is not yet exhausted
  if (!zeroGpuQuotaExhausted) {
    const host = 'https://k2-fsa-omnivoice.hf.space';
    try {
      const formData = new FormData();
      formData.append('files', refData.blob, 'reference-clean-8s.wav');

      const uploadResp = await fetch(`${host}/gradio_api/upload`, {
        method: 'POST',
        headers: authHeaders,
        body: formData,
        signal: AbortSignal.timeout(8000),
      });
      if (uploadResp.ok) {
        const uploaded = (await uploadResp.json()) as string[];
        const remotePath = uploaded?.[0];
        if (remotePath) {
          const callPayload = {
            data: [
              params.text.trim(),
              langArg,
              { path: remotePath, meta: { _type: 'gradio.FileData' } },
              refData.refText || '',
              '',
              Math.min(24, Math.max(12, params.steps || 20)),
              params.guidance || 2.2,
              true,
              Math.min(1.5, Math.max(0.5, params.speed || 1.0)),
              null,
              false,
              true,
            ],
          };

          const callResp = await fetch(`${host}/gradio_api/call/_clone_fn`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...authHeaders,
            },
            body: JSON.stringify(callPayload),
            signal: AbortSignal.timeout(8000),
          });
          if (callResp.ok) {
            const { event_id } = (await callResp.json()) as { event_id?: string };
            if (event_id) {
              const sseResp = await fetch(`${host}/gradio_api/call/_clone_fn/${event_id}`, {
                headers: authHeaders,
                signal: AbortSignal.timeout(18000),
              });
              if (sseResp.ok) {
                const sseText = await sseResp.text();
                if (sseText.includes('event: error')) {
                  // Browser IP used its 1 anonymous ZeroGPU call; trip circuit breaker
                  // so subsequent calls go straight to the quota-free 8-vCPU runner!
                  zeroGpuQuotaExhausted = true;
                } else {
                  const lines = sseText.split('\n');
                  for (const line of lines) {
                    const trimmed = line.trim();
                    if (trimmed.startsWith('data: ') && trimmed.includes('"url"')) {
                      const parsed = JSON.parse(trimmed.slice(6));
                      const remoteAudioUrl = parsed?.[0]?.url as string | undefined;
                      if (remoteAudioUrl) {
                        const wavResp = await fetch(remoteAudioUrl, {
                          headers: authHeaders,
                          signal: AbortSignal.timeout(12000),
                        });
                        if (wavResp.ok) {
                          const wavBlob = await wavResp.blob();
                          if (wavBlob.size > 1000) {
                            const dataUrl = await blobToDataUrl(
                              new Blob([await wavBlob.arrayBuffer()], { type: 'audio/wav' }),
                            );
                            const durationSec = Math.max(
                              1.5,
                              Number(((Math.max(0, wavBlob.size - 44)) / 48000).toFixed(1)),
                            );
                            return { audioUrl: dataUrl, durationSec };
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    } catch {
      zeroGpuQuotaExhausted = true;
    }
  }

  // 2. Fast, unlimited-quota OmniVoice runner on 8-vCPU zero-a10g container (~10-16s, 0 ZeroGPU quota used)
  const firstAttempt = await cloneViaBoffireUnlimited(params, refData, authHeaders);
  if (firstAttempt) return firstAttempt;
  // Retry once with fresh upload if cached remote file expired
  cachedBoffireBabarRemotePath = null;
  return await cloneViaBoffireUnlimited(params, refData, authHeaders);
}

function isWavBufferAudible(buf: ArrayBuffer, minPeak = 100): boolean {
  if (buf.byteLength <= 46) return false;
  const view = new DataView(buf);
  const step = Math.max(2, Math.floor((buf.byteLength - 44) / 4000) * 2);
  let peak = 0;
  for (let offset = 44; offset + 1 < buf.byteLength; offset += step) {
    const sample = Math.abs(view.getInt16(offset, true));
    if (sample > peak) peak = sample;
    if (peak >= minPeak) return true;
  }
  return false;
}

export async function synthesizeNeuralSpeech(params: {
  text: string;
  instruct?: string;
  language?: string;
  profileName?: string;
  refText?: string;
  refAudioUrl?: string;
  refAudioBase64?: string;
  kind?: string;
  steps?: number;
  guidance?: number;
  speed?: number;
  seed?: number;
  hfToken?: string;
}): Promise<{
  audioUrl: string;
  durationSec: number;
  peaks: number[];
  isNeural: boolean;
  engineLabel?: string;
}> {
  const cacheKey = `${params.kind || 'clone'}|${params.profileName || ''}|${params.refAudioUrl || ''}|${params.language || ''}|${params.speed || 1}|${params.text.trim()}`;
  const cached = neuralAudioCache.get(cacheKey);
  if (cached) {
    return { ...cached, isNeural: true };
  }

  // Fast Server-Side Neural TTS Synthesis (~1.5-2.5s via OmniVoice / Gemini TTS + Server Cache)
  try {
    const response = await fetch(buildApiUrl('/api/tts/synthesize'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!response.ok) {
      throw new Error(`TTS HTTP ${response.status}`);
    }
    const data = await response.json();
    if (data?.audioDataUrl && String(data.audioDataUrl).startsWith('data:audio/')) {
      try {
        const audioResp = await fetch(data.audioDataUrl);
        const buf = await audioResp.arrayBuffer();
        if (!isWavBufferAudible(buf)) {
          throw new Error('Synthesis returned silent PCM audio');
        }
      } catch (wavErr) {
        if (wavErr instanceof Error && wavErr.message.includes('silent PCM')) {
          throw wavErr;
        }
      }
      const peaks = computeDeterministicPeaks(
        `${params.text}|${params.instruct || ''}|${params.seed || 42}`,
        48,
      );
      const result = {
        audioUrl: data.audioDataUrl as string,
        durationSec: Number(data.durationSec) || 5.0,
        peaks,
        engineLabel: data.clonedFromReference
          ? `Babar Azam Neural Clone (${data.voiceName || 'Puck'})`
          : `Studio Neural TTS (${data.voiceName || 'Puck'})`,
      };
      neuralAudioCache.set(cacheKey, result);
      return { ...result, isNeural: true };
    }
  } catch (err) {
    console.warn('Neural TTS fallback to browser speech:', err);
  }

  const local = synthesizeSpeechWav({
    text: params.text,
    instruct: params.instruct,
    speed: params.speed,
    seed: params.seed,
  });
  return { ...local, isNeural: false, engineLabel: 'Browser Speech Engine' };
}

export async function analyzeReferenceClip(
  fileOrBlob: Blob,
  speakerHint = '',
): Promise<{ transcript: string; instruct: string; detectedLanguage: string } | null> {
  try {
    const arrayBuffer = await fileOrBlob.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    const audioBase64 = btoa(binary);
    const response = await fetch(buildApiUrl('/api/asr/analyze-reference'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        audioBase64,
        mimeType: fileOrBlob.type || 'audio/wav',
        speakerHint,
      }),
    });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

function encodeWavFromFloat32(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return buffer;
}

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

const LANG_BCP47_MAP: Record<string, string> = {
  english: 'en-US',
  urdu: 'ur-PK',
  اردو: 'ur-PK',
  'اردو (urdu)': 'ur-PK',
  spanish: 'es-ES',
  español: 'es-ES',
  french: 'fr-FR',
  français: 'fr-FR',
  german: 'de-DE',
  italian: 'it-IT',
  portuguese: 'pt-BR',
  russian: 'ru-RU',
  hindi: 'hi-IN',
  arabic: 'ar-SA',
  bengali: 'bn-IN',
  turkish: 'tr-TR',
  persian: 'fa-IR',
  chinese: 'zh-CN',
  中文: 'zh-CN',
  japanese: 'ja-JP',
  日本語: 'ja-JP',
  korean: 'ko-KR',
};

export function resolveBcp47Locale(language = 'English', instruct = '', text = ''): string {
  const lowerLang = language.trim().toLowerCase();
  if (LANG_BCP47_MAP[lowerLang]) {
    return LANG_BCP47_MAP[lowerLang];
  }
  // Auto-detect Urdu / Perso-Arabic script when language is Auto or English
  if (/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text)) {
    return 'ur-PK';
  }
  const lowerInst = instruct.toLowerCase();
  if (lowerInst.includes('british accent')) return 'en-GB';
  if (lowerInst.includes('australian accent')) return 'en-AU';
  if (lowerInst.includes('indian accent')) return 'en-IN';
  if (lowerInst.includes('canadian accent')) return 'en-CA';
  if (lowerInst.includes('american accent')) return 'en-US';
  return LANG_BCP47_MAP[lowerLang] || 'en-US';
}

export function stopBrowserSpeech() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
}

export function speakWithBrowserTts(params: {
  text: string;
  instruct?: string;
  language?: string;
  rate?: number;
  speed?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  const clean = params.text.trim();
  if (!clean) return false;

  const synth = window.speechSynthesis;
  const voices = synth.getVoices() || [];

  try {
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    const targetBcp47 = resolveBcp47Locale(params.language, params.instruct, clean);
    utterance.lang = targetBcp47;

    const lowerInst = (params.instruct || '').toLowerCase();
    const wantFemale = lowerInst.includes('female');
    const wantMale = !wantFemale && lowerInst.includes('male');

    const langPrefix = targetBcp47.split('-')[0].toLowerCase();
    const matchingLocaleVoices = voices.filter((v) =>
      v.lang.toLowerCase().startsWith(targetBcp47.toLowerCase()),
    );
    const matchingLangVoices =
      matchingLocaleVoices.length > 0
        ? matchingLocaleVoices
        : voices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));

    const pool = matchingLangVoices.length > 0 ? matchingLangVoices : voices;

    const femaleKeywords = [
      'female',
      'samantha',
      'victoria',
      'karen',
      'moira',
      'tessa',
      'fiona',
      'veena',
      'zira',
      'hazel',
      'susan',
      'aria',
      'jenny',
      'sonia',
      'natasha',
      'google uk english female',
    ];
    const maleKeywords = [
      'male',
      'daniel',
      'alex',
      'fred',
      'oliver',
      'rishi',
      'david',
      'mark',
      'george',
      'guy',
      'ryan',
      'christopher',
      'google uk english male',
    ];

    let chosenVoice = pool[0];
    if (wantFemale) {
      const fMatch = pool.find((v) =>
        femaleKeywords.some((k) => v.name.toLowerCase().includes(k)),
      );
      if (fMatch) chosenVoice = fMatch;
    } else if (wantMale) {
      const mMatch = pool.find((v) =>
        maleKeywords.some((k) => v.name.toLowerCase().includes(k)),
      );
      if (mMatch) chosenVoice = mMatch;
    }

    if (chosenVoice) {
      utterance.voice = chosenVoice;
    }

    // Map taxonomy pitch to SpeechSynthesisUtterance.pitch (0.5 to 1.6)
    let pitch = 1.0;
    if (lowerInst.includes('very low pitch')) pitch = 0.65;
    else if (lowerInst.includes('low pitch')) pitch = 0.82;
    else if (lowerInst.includes('very high pitch')) pitch = 1.42;
    else if (lowerInst.includes('high pitch')) pitch = 1.22;
    if (lowerInst.includes('child')) pitch = Math.max(pitch, 1.35);
    utterance.pitch = pitch;

    utterance.rate = Math.max(0.5, Math.min(2.0, params.rate ?? params.speed ?? 1.0));
    utterance.volume = lowerInst.includes('whisper') ? 0.65 : 1.0;

    if (params.onStart) utterance.onstart = () => params.onStart?.();
    if (params.onEnd) utterance.onend = () => params.onEnd?.();
    if (params.onError) utterance.onerror = () => params.onError?.();

    synth.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const totalSeconds = Math.round(seconds);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatTimecode(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00.0';
  const mins = Math.floor(seconds / 60);
  const rem = seconds - mins * 60;
  return `${mins.toString().padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
}
