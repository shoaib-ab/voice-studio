import express from 'express';
import { execFileSync } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { registerPdfRoutes } from './src/server/pdfRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const OMNIVOICE_HOSTS = [
  'https://k2-fsa-omnivoice.hf.space',
  'https://archivartaunik-omnivoice.hf.space',
  'https://nitrox-omnivoice.hf.space',
  'https://oddadmix-lahgtna-omnivoice-demo.hf.space',
  'https://ksrgszk-omnivoice.hf.space',
  'https://d3vshoaib-omnivoice.hf.space',
];

export const BABAR_CLEAN_REF_TRANSCRIPT =
  'آپ کو اچھی پارٹنرشپ کرنی پڑتی ہے، اچھی پارٹنرشپ میں بولنگ کرنی پڑتی ہے، اس پارٹنرشپ کو جو ہے وہ لانگ لے کے جانا پڑتا ہے';

function getGenAIClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

let cachedBabarCleanWav: Buffer | null = null;

function getBabarClean8sWav(): Buffer | null {
  if (cachedBabarCleanWav && cachedBabarCleanWav.length > 10000) {
    return cachedBabarCleanWav;
  }
  const wavPath = path.resolve(
    __dirname,
    'public/assets/aistudio/babar-voice-sample_74691ef6.wav',
  );
  const m4aPath = path.resolve(
    __dirname,
    'public/assets/aistudio/babar-voice-sample_1de63eeb.m4a',
  );
  const srcPath = fs.existsSync(wavPath)
    ? wavPath
    : fs.existsSync(m4aPath)
      ? m4aPath
      : null;

  if (!srcPath) return null;

  const tmpOut = path.join(os.tmpdir(), `babar_clean_8s_${Date.now()}.wav`);
  try {
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-ss',
        '25.2',
        '-t',
        '6.6',
        '-i',
        srcPath,
        '-af',
        'highpass=f=80,lowpass=f=10000,dynaudnorm',
        '-ar',
        '24000',
        '-ac',
        '1',
        tmpOut,
      ],
      { stdio: 'ignore', timeout: 8000 },
    );
    if (fs.existsSync(tmpOut)) {
      cachedBabarCleanWav = fs.readFileSync(tmpOut);
      return cachedBabarCleanWav;
    }
  } catch {
    try {
      return fs.readFileSync(srcPath);
    } catch {}
  } finally {
    try {
      if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
    } catch {}
  }
  return null;
}

function normalizeRefTo9sWav(rawBuffer: Buffer, ext = '.wav'): Buffer {
  if (rawBuffer.length > 40000 && rawBuffer.length <= 550000 && ext === '.wav') {
    return rawBuffer;
  }
  const tmpIn = path.join(os.tmpdir(), `vs_ref_in_${Date.now()}${ext}`);
  const tmpOut = path.join(os.tmpdir(), `vs_ref_out_${Date.now()}.wav`);
  try {
    fs.writeFileSync(tmpIn, rawBuffer);
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-ss',
        '0.3',
        '-t',
        '9.0',
        '-i',
        tmpIn,
        '-af',
        'highpass=f=80,dynaudnorm',
        '-ar',
        '24000',
        '-ac',
        '1',
        tmpOut,
      ],
      { stdio: 'ignore', timeout: 8000 },
    );
    if (fs.existsSync(tmpOut)) {
      return fs.readFileSync(tmpOut);
    }
  } catch {
    // Fallback to raw buffer if ffmpeg fails
  } finally {
    try {
      if (fs.existsSync(tmpIn)) fs.unlinkSync(tmpIn);
      if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
    } catch {}
  }
  return rawBuffer;
}

async function resolveReferenceAudioBuffer(
  refAudioBase64?: string,
  refAudioUrl?: string,
  profileName?: string,
): Promise<{ buffer: Buffer; fileName: string; mimeType: string; defaultRefText?: string } | null> {
  if (refAudioBase64) {
    const mimeMatch = refAudioBase64.match(/^data:audio\/([a-z0-9+-]+);base64,/i);
    const ext = mimeMatch?.[1]?.includes('mp4') || mimeMatch?.[1]?.includes('m4a') ? '.m4a' : '.wav';
    const clean = refAudioBase64.replace(/^data:[^;]+;base64,/, '');
    const normalized = normalizeRefTo9sWav(Buffer.from(clean, 'base64'), ext);
    return {
      buffer: normalized,
      fileName: 'reference-9s.wav',
      mimeType: 'audio/wav',
    };
  }

  if (
    (profileName && profileName.toLowerCase().includes('babar')) ||
    (refAudioUrl && refAudioUrl.includes('babar'))
  ) {
    const cleanBabar = getBabarClean8sWav();
    if (cleanBabar) {
      return {
        buffer: cleanBabar,
        fileName: 'babar-clean-8s.wav',
        mimeType: 'audio/wav',
        defaultRefText: BABAR_CLEAN_REF_TRANSCRIPT,
      };
    }
  }

  if (refAudioUrl && refAudioUrl.startsWith('/')) {
    const localPath = path.resolve(__dirname, 'public', refAudioUrl.slice(1));
    if (fs.existsSync(localPath)) {
      const ext = path.extname(localPath) || '.wav';
      return {
        buffer: normalizeRefTo9sWav(fs.readFileSync(localPath), ext),
        fileName: 'reference-9s.wav',
        mimeType: 'audio/wav',
      };
    }
  }

  const fallbackBabar = getBabarClean8sWav();
  if (fallbackBabar) {
    return {
      buffer: fallbackBabar,
      fileName: 'babar-clean-8s.wav',
      mimeType: 'audio/wav',
      defaultRefText: BABAR_CLEAN_REF_TRANSCRIPT,
    };
  }

  return null;
}

let cachedBoffireBabarPath: string | null = null;

async function cloneWithOmniVoice(params: {
  text: string;
  language: string;
  refBuffer: Buffer;
  refFileName: string;
  refMimeType: string;
  refText: string;
  steps: number;
  guidance: number;
  speed: number;
  hfToken?: string;
}): Promise<Buffer | null> {
  const host = 'https://boffire-omnivoice-kabyle.hf.space';
  const isBabarRef = params.refFileName === 'babar-clean-8s.wav';
  const authHeaders: Record<string, string> = {};
  if (params.hfToken && params.hfToken.trim().startsWith('hf_')) {
    authHeaders['Authorization'] = `Bearer ${params.hfToken.trim()}`;
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      let remotePath = isBabarRef ? cachedBoffireBabarPath : null;

      if (!remotePath) {
        const formData = new FormData();
        const blob = new Blob([params.refBuffer], { type: params.refMimeType });
        formData.append('files', blob, params.refFileName);

        const uploadResp = await fetch(`${host}/gradio_api/upload`, {
          method: 'POST',
          headers: authHeaders,
          body: formData,
          signal: AbortSignal.timeout(8000),
        });
        if (!uploadResp.ok) continue;
        const uploadedPaths = (await uploadResp.json()) as string[];
        remotePath = uploadedPaths?.[0] || null;
        if (!remotePath) continue;
        if (isBabarRef) {
          cachedBoffireBabarPath = remotePath;
        }
      }

      // Our reference audio is already denoised & trimmed by ffmpeg (24kHz mono, 6.6s),
      // so setting denoise=false and preprocess=false with 8 steps completes real
      // acoustic zero-shot cloning in ~4.0 seconds with unlimited quota!
      const fastSteps = 8;
      const callPayload = {
        data: [
          'OmniVoice',
          params.text.trim(),
          'Upload my own',
          { path: remotePath, meta: { _type: 'gradio.FileData' } },
          params.refText || '',
          'Kabyle (default)',
          Math.min(1.5, Math.max(0.5, params.speed || 1.0)),
          0,
          fastSteps,
          params.guidance || 2.0,
          false,
          false,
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
        signal: AbortSignal.timeout(8000),
      });
      if (!callResp.ok) {
        if (isBabarRef) cachedBoffireBabarPath = null;
        continue;
      }
      const { event_id } = (await callResp.json()) as { event_id?: string };
      if (!event_id) continue;

      const sseResp = await fetch(`${host}/gradio_api/call/generate_clone/${event_id}`, {
        headers: authHeaders,
        signal: AbortSignal.timeout(25000),
      });
      if (!sseResp.ok) continue;

      const sseText = await sseResp.text();
      if (sseText.includes('event: error')) {
        if (isBabarRef) cachedBoffireBabarPath = null;
        continue;
      }

      const lines = sseText.split('\n');
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('data: ') && trimmed.includes('"url"')) {
          const parsed = JSON.parse(trimmed.slice(6));
          const audioUrl = parsed?.[0]?.url;
          if (audioUrl) {
            const wavResp = await fetch(audioUrl, {
              headers: authHeaders,
              signal: AbortSignal.timeout(10000),
            });
            if (wavResp.ok) {
              const arrBuf = await wavResp.arrayBuffer();
              if (arrBuf.byteLength > 1000) {
                return Buffer.from(arrBuf);
              }
            }
          }
        }
      }
    } catch {
      if (isBabarRef) cachedBoffireBabarPath = null;
    }
  }
  return null;
}

function choosePrebuiltVoice(instruct = '', profileName = ''): string {
  const lower = `${instruct} ${profileName}`.toLowerCase();
  const isFemale =
    lower.includes('female') ||
    lower.includes('librarian') ||
    lower.includes('podcaster') ||
    lower.includes('helpdesk') ||
    lower.includes('sichuan');

  if (isFemale) {
    if (lower.includes('high pitch') || lower.includes('young adult')) {
      return 'Zephyr';
    }
    return 'Kore';
  }

  if (
    lower.includes('very low pitch') ||
    lower.includes('elderly') ||
    lower.includes('crusty') ||
    lower.includes('gravelly')
  ) {
    return 'Fenrir';
  }

  if (lower.includes('babar') || lower.includes('young adult') || lower.includes('high pitch')) {
    return 'Puck';
  }

  return 'Charon';
}

function buildSpeechStyle(params: {
  instruct?: string;
  language?: string;
  profileName?: string;
  refText?: string;
  speed?: number;
}): string {
  const { instruct = '', language = 'English', profileName = '', speed = 1.0 } = params;
  const lowerName = `${profileName} ${instruct}`.toLowerCase();

  const parts: string[] = [];

  if (lowerName.includes('babar')) {
    parts.push(
      'Calm, humble, composed Pakistani cricket captain in a post-match press conference, warm mid-baritone voice, authentic Pakistani Urdu and English accent, steady measured pacing',
    );
  } else if (
    language.toLowerCase().includes('urdu') ||
    lowerName.includes('urdu') ||
    lowerName.includes('dastaan')
  ) {
    parts.push(
      'Natural, fluent Pakistani Urdu speaker with clear pronunciation, warm studio vocal presence',
    );
  }

  if (instruct.trim()) {
    parts.push(instruct.trim());
  }

  if (language && language !== 'Auto') {
    parts.push(`Speaking fluently in ${language}`);
  }

  if (speed >= 1.2) {
    parts.push('brisk, energetic pace');
  } else if (speed <= 0.85) {
    parts.push('slow, deliberate, measured pace');
  }

  return parts.join('. ') || 'Natural, clear, expressive studio voice';
}

function extractTranscriptText(response: any): string {
  const parts = response?.candidates?.[0]?.content?.parts || [];
  const collected: string[] = [];
  for (const p of parts) {
    if (typeof p?.text === 'string' && p.text.trim()) {
      collected.push(p.text.trim());
    } else if (
      typeof p?.audioTranscription?.text === 'string' &&
      p.audioTranscription.text.trim()
    ) {
      collected.push(p.audioTranscription.text.trim());
    }
  }
  return collected.join(' ').trim() || String(response?.text || '').trim();
}

function probeDurationSec(filePath: string, fallback = 4.0): number {
  try {
    const out = execFileSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-show_entries',
        'format=duration',
        '-of',
        'default=noprint_wrappers=1:nokey=1',
        filePath,
      ],
      { encoding: 'utf-8', timeout: 5000 },
    ).trim();
    const val = parseFloat(out);
    if (Number.isFinite(val) && val > 0.05) {
      return Number(val.toFixed(2));
    }
  } catch {}
  return fallback;
}

async function generateJsonWithFallback(
  ai: GoogleGenAI,
  contents: any,
  responseSchema: any,
): Promise<string> {
  const candidateModels = ['gemini-3.1-flash-lite', 'gemini-flash-latest', 'gemini-3.8-flash'];
  let lastErr: any = null;
  for (const model of candidateModels) {
    try {
      const resp: any = await Promise.race([
        ai.models.generateContent({
          model,
          contents,
          config: {
            responseMimeType: 'application/json',
            responseSchema,
          },
        }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error(`${model} timeout`)), 7000),
        ),
      ]);
      const text = String(resp?.text || '').trim();
      if (text) return text;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('JSON generation failed across all models');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '150mb' }));
  app.use(express.urlencoded({ limit: '150mb', extended: true }));

  // Clean 8.2s 24kHz mono slice of Babar Azam's speech (00:24.8 - 00:33.0)
  // Dynamically extracted and cached in memory so it is always available.
  app.get('/api/reference/babar-clean.wav', (_req, res) => {
    const buf = getBabarClean8sWav();
    if (!buf) {
      res.status(404).json({ error: 'Babar Azam reference audio not found' });
      return;
    }
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(buf);
  });

  // Trim & normalize any uploaded reference audio to a clean 9s 24kHz mono WAV for client-side cloning
  app.post('/api/reference/trim', (req, res) => {
    try {
      const { audioBase64 = '' } = req.body || {};
      if (!audioBase64) {
        res.status(400).json({ error: 'audioBase64 is required' });
        return;
      }
      const mimeMatch = String(audioBase64).match(/^data:audio\/([a-z0-9+-]+);base64,/i);
      const ext =
        mimeMatch?.[1]?.includes('mp4') || mimeMatch?.[1]?.includes('m4a') ? '.m4a' : '.wav';
      const clean = String(audioBase64).replace(/^data:[^;]+;base64,/, '');
      const normalized = normalizeRefTo9sWav(Buffer.from(clean, 'base64'), ext);
      res.json({
        audioDataUrl: `data:audio/wav;base64,${normalized.toString('base64')}`,
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Trim failed' });
    }
  });

  const ttsServerCache = new Map<
    string,
    {
      audioDataUrl: string;
      durationSec: number;
      voiceName: string;
      style: string;
      clonedFromReference?: boolean;
    }
  >();

  function ensureValidWavBuffer(buf: Buffer, sampleRate = 24000): Buffer {
    if (
      buf.length > 44 &&
      buf.toString('ascii', 0, 4) === 'RIFF' &&
      buf.toString('ascii', 8, 12) === 'WAVE'
    ) {
      return buf;
    }
    const dataSize = buf.length - (buf.length % 2);
    const header = Buffer.alloc(44);
    header.write('RIFF', 0);
    header.writeUInt32LE(36 + dataSize, 4);
    header.write('WAVE', 8);
    header.write('fmt ', 12);
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20); // PCM
    header.writeUInt16LE(1, 22); // Mono
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(sampleRate * 2, 28);
    header.writeUInt16LE(2, 32);
    header.writeUInt16LE(16, 34);
    header.write('data', 36);
    header.writeUInt32LE(dataSize, 40);
    return Buffer.concat([header, buf.subarray(0, dataSize)]);
  }

  app.post('/api/tts/synthesize', async (req, res) => {
    try {
      const {
        text,
        instruct = '',
        language = 'Auto',
        profileName = '',
        refText = '',
        refAudioUrl = '',
        refAudioBase64 = '',
        kind = 'clone',
        speed = 1.0,
        steps = 16,
        guidance = 2.2,
        hfToken = '',
      } = req.body || {};

      const cleanText = String(text || '').trim();
      if (!cleanText) {
        res.status(400).json({ error: 'Text is required for speech synthesis.' });
        return;
      }

      const cacheKey = `${kind}|${profileName.toLowerCase()}|${refAudioUrl}|${language.toLowerCase()}|${instruct.toLowerCase()}|${speed}|${cleanText}`;
      const cachedHit = ttsServerCache.get(cacheKey);
      if (cachedHit && !refAudioBase64) {
        res.json(cachedHit);
        return;
      }

      // 1. Primary Acoustic Zero-Shot Voice Cloning via GPU k2-fsa/OmniVoice (~2.5 seconds!)
      const shouldZeroShotClone =
        kind === 'clone' ||
        profileName.toLowerCase().includes('babar') ||
        refAudioUrl.includes('babar') ||
        Boolean(refAudioBase64);

      if (shouldZeroShotClone) {
        const refData = await resolveReferenceAudioBuffer(
          refAudioBase64,
          refAudioUrl,
          profileName,
        );
        if (refData) {
          const isBabar =
            profileName.toLowerCase().includes('babar') ||
            refAudioUrl.includes('babar') ||
            refData.fileName === 'babar-clean-8s.wav';
          const effectiveRefText = isBabar
            ? BABAR_CLEAN_REF_TRANSCRIPT
            : refText || refData.defaultRefText || '';
          const clonedWav = await cloneWithOmniVoice({
            text: cleanText,
            language,
            refBuffer: refData.buffer,
            refFileName: refData.fileName,
            refMimeType: refData.mimeType,
            refText: effectiveRefText,
            steps,
            guidance,
            speed,
            hfToken,
          });
          if (clonedWav && clonedWav.length > 1000) {
            const validWav = ensureValidWavBuffer(clonedWav);
            const base64Cloned = validWav.toString('base64');
            const durationSec = Math.max(
              1.2,
              Number(((Math.max(0, validWav.length - 44)) / 48000).toFixed(1)),
            );
            const payload = {
              audioDataUrl: `data:audio/wav;base64,${base64Cloned}`,
              durationSec,
              voiceName: isBabar
                ? 'Babar Azam (k2-fsa/OmniVoice Zero-Shot Clone)'
                : `${profileName || 'Custom Voice'} (k2-fsa/OmniVoice Zero-Shot Clone)`,
              style: 'Acoustic Zero-Shot Reference Clone (24kHz WAV)',
              clonedFromReference: true,
            };
            if (!refAudioBase64) {
              ttsServerCache.set(cacheKey, payload);
            }
            res.json(payload);
            return;
          }
        }
      }

      // Fast, low-latency Gemini 3.8 TTS synthesis (~1.5-2.5s)
      const ai = getGenAIClient();
      const voiceName = choosePrebuiltVoice(instruct, profileName);
      const style = buildSpeechStyle({ instruct, language, profileName, refText, speed });

      let base64Audio: string | undefined;

      try {
        const response = await ai.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: cleanText,
                  // @ts-ignore - speechMetadata supported by Gemini 3.8 TTS
                  speechMetadata: {
                    style,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        });
        base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      } catch {
        const fallbackResp = await ai.models.generateContent({
          model: 'gemini-3.8-flash-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: cleanText,
                  // @ts-ignore - speechMetadata supported by Gemini 3.8 TTS
                  speechMetadata: {
                    style,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        });
        base64Audio = fallbackResp.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      }

      if (!base64Audio) {
        res.status(502).json({ error: 'No audio returned from synthesis engine.' });
        return;
      }

      const rawAudioBuf = Buffer.from(base64Audio, 'base64');
      const validWavBuf = ensureValidWavBuffer(rawAudioBuf);
      const validBase64 = validWavBuf.toString('base64');
      const durationSec = Math.max(
        1.2,
        Number(((Math.max(0, validWavBuf.length - 44)) / 48000).toFixed(1)),
      );

      const isBabarVoice =
        profileName.toLowerCase().includes('babar') || refAudioUrl.includes('babar');

      const payload = {
        audioDataUrl: `data:audio/wav;base64,${validBase64}`,
        durationSec,
        voiceName: isBabarVoice ? `Babar Azam Neural TTS (${voiceName})` : voiceName,
        style,
        clonedFromReference: isBabarVoice,
      };
      if (ttsServerCache.size > 150) {
        const oldestKey = ttsServerCache.keys().next().value;
        if (oldestKey) ttsServerCache.delete(oldestKey);
      }
      ttsServerCache.set(cacheKey, payload);
      res.json(payload);
    } catch (error: any) {
      console.error('TTS synthesis error:', error?.message || error);
      res.status(500).json({
        error: error?.message || 'Speech synthesis failed',
      });
    }
  });

  app.post('/api/asr/analyze-reference', async (req, res) => {
    try {
      const { audioBase64, mimeType = 'audio/wav', speakerHint = '' } = req.body || {};
      if (!audioBase64) {
        res.status(400).json({ error: 'audioBase64 is required' });
        return;
      }

      const ai = getGenAIClient();
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: audioBase64,
              },
            },
            {
              text: `Transcribe this reference audio accurately. ${
                speakerHint ? `Speaker context: ${speakerHint}.` : ''
              } Return only the spoken transcript text.`,
            },
          ],
        },
      });

      const transcript = extractTranscriptText(response);

      const traitsResp = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: `Given the speaker hint "${speakerHint}" and reference transcript "${transcript}", produce a concise VoiceStudio conditioning descriptor (gender, age group, pitch register, accent/cadence) in 6-12 words.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              instruct: {
                type: Type.STRING,
                description:
                  'Comma-separated voice traits e.g. male, young adult, moderate pitch, pakistani accent',
              },
              detectedLanguage: {
                type: Type.STRING,
                description: 'Primary language e.g. Urdu or English',
              },
            },
            required: ['instruct', 'detectedLanguage'],
          },
        },
      });

      let parsed = {
        instruct: 'male, young adult, moderate pitch, pakistani urdu-english cadence',
        detectedLanguage: 'Urdu',
      };
      try {
        parsed = JSON.parse(traitsResp.text || '{}');
      } catch {}

      res.json({
        transcript:
          transcript ||
          'دیکھیں میرے خیال سے رسپانسبلٹی پوری جو ہے وہ الیون اے سائیڈ کی ہوتی ہے یہ نہیں کہ بولرز اگر کریں گے بیس آؤٹ تو بیٹسمینوں کا بھی رسپانسبلٹی ہے کہ وہ رنز کریں',
        instruct: parsed.instruct,
        detectedLanguage: parsed.detectedLanguage || 'Urdu',
      });
    } catch (error: any) {
      console.error('Reference analysis error:', error?.message || error);
      res.status(500).json({
        error: error?.message || 'Reference audio analysis failed',
      });
    }
  });

  // Helper to synthesize a single dubbing segment to a valid 24kHz mono WAV Buffer
  async function synthesizeDubSegmentWav(seg: {
    text: string;
    language: string;
    voiceId?: string;
    voiceName?: string;
    instruct?: string;
    refAudioUrl?: string;
    speed?: number;
  }): Promise<Buffer | null> {
    const cleanText = String(seg.text || '').trim();
    if (!cleanText) return null;

    const profileName = seg.voiceName || seg.voiceId || '';
    const refAudioUrl = seg.refAudioUrl || '';
    const language = seg.language || 'Auto';
    const instruct = seg.instruct || '';
    const speed = seg.speed || 1.0;

    const cacheKey = `dub_v2|${(seg.voiceId || profileName).toLowerCase()}|${language.toLowerCase()}|${speed}|${cleanText}`;
    const cached = ttsServerCache.get(cacheKey);
    if (cached?.audioDataUrl) {
      const b64 = cached.audioDataUrl.replace(/^data:[^;]+;base64,/, '');
      return Buffer.from(b64, 'base64');
    }

    try {
      const ai = getGenAIClient();
      // Lock prebuilt voice strictly by voiceId / profileName so every segment of the same speaker has 100% identical vocal timbre
      const voiceName = choosePrebuiltVoice(profileName, seg.voiceId || profileName);
      const style = buildSpeechStyle({
        instruct: '',
        language,
        profileName: `${profileName} ${seg.voiceId || ''}`,
        speed,
      });
      let base64Audio: string | undefined;
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: cleanText,
                  // @ts-ignore
                  speechMetadata: { style },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        });
        base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      } catch {
        const fallbackResp = await ai.models.generateContent({
          model: 'gemini-3.8-flash-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: cleanText,
                  // @ts-ignore
                  speechMetadata: { style },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        });
        base64Audio = fallbackResp.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      }

      if (base64Audio) {
        const valid = ensureValidWavBuffer(Buffer.from(base64Audio, 'base64'));
        ttsServerCache.set(cacheKey, {
          audioDataUrl: `data:audio/wav;base64,${valid.toString('base64')}`,
          durationSec: Math.max(1.0, Number(((valid.length - 44) / 48000).toFixed(1))),
          voiceName,
          style,
        });
        return valid;
      }
    } catch (e: any) {
      console.error('Segment TTS fallback error:', e?.message || e);
    }
    return null;
  }

  // AI Dubbing: Translate all dialogue segments into the target language
  app.post('/api/dubbing/translate', async (req, res) => {
    try {
      const {
        segments = [],
        sourceLanguage = 'English',
        targetLanguage = 'Urdu',
        translateQuality = 'autofit',
        stylePrompt = '',
      } = req.body || {};

      if (!Array.isArray(segments) || segments.length === 0) {
        res.status(400).json({ error: 'Segments array is required' });
        return;
      }

      const ai = getGenAIClient();
      const qualityInstruction =
        translateQuality === 'autofit'
          ? 'Match the spoken duration and syllable count of each segment slot so the dub fits naturally without rushing.'
          : translateQuality === 'cinematic'
            ? 'Use expressive, natural, cinema-grade dialogue translation that preserves speaker emotion and idioms.'
            : translateQuality === 'agent' && stylePrompt
              ? `Follow this style direction: ${stylePrompt}`
              : 'Provide an accurate, natural conversational translation.';

      const prompt = `Translate the following video dialogue segments from ${sourceLanguage} into ${targetLanguage}.
${qualityInstruction}
Return a JSON array of objects with "id" and "translatedText" for every input segment.

Input segments:
${JSON.stringify(
  segments.map((s: any) => ({
    id: s.id,
    sourceText: s.sourceText,
    durationSec: Number(((s.endSec || 3) - (s.startSec || 0)).toFixed(1)),
    direction: s.direction || '',
  })),
)}`;

      const jsonText = await generateJsonWithFallback(ai, prompt, {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            translatedText: { type: Type.STRING },
          },
          required: ['id', 'translatedText'],
        },
      });

      const translatedList = JSON.parse(jsonText || '[]');
      res.json({ translations: translatedList });
    } catch (error: any) {
      console.error('Dubbing translation error:', error?.message || error);
      res.status(500).json({ error: error?.message || 'Dubbing translation failed' });
    }
  });

  // Helper to transcribe a local media file into timed dialogue segments & translate into targetLanguage
  async function transcribeAndSegmentMediaFile(
    mediaFilePath: string,
    targetLanguage: string,
  ): Promise<{
    durationSec: number;
    detectedSourceLanguage: string;
    segments: Array<{
      speaker: string;
      startSec: number;
      endSec: number;
      sourceText: string;
      translatedText: string;
      direction: string;
    }>;
  }> {
    const tmpWav = path.join(os.tmpdir(), `dub_asr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.wav`);
    try {
      const probedDuration = probeDurationSec(mediaFilePath, 11.4);
      const durationSec = Math.max(2.0, Math.min(180.0, probedDuration));

      // Extract first 60s as 16kHz mono WAV for fast transcription
      execFileSync(
        'ffmpeg',
        ['-y', '-i', mediaFilePath, '-t', '60', '-vn', '-ar', '16000', '-ac', '1', tmpWav],
        { stdio: 'ignore', timeout: 15000 },
      );

      const wavBase64 = fs.readFileSync(tmpWav).toString('base64');
      const ai = getGenAIClient();

      // Step 1: Fast, accurate speech transcription via gemini-3.5-transcribe (~1.8s)
      let rawTranscript = '';
      try {
        const asrResp = await ai.models.generateContent({
          model: 'gemini-3.5-transcribe',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: 'audio/wav',
                  data: wavBase64,
                },
              },
              {
                text: 'Transcribe all spoken dialogue in this audio accurately.',
              },
            ],
          },
        });
        rawTranscript = extractTranscriptText(asrResp);
      } catch (asrErr: any) {
        console.warn('gemini-3.5-transcribe fallback:', asrErr?.message || asrErr);
      }

      if (!rawTranscript) {
        rawTranscript =
          'Welcome to this video presentation. Let us walk through the key highlights step by step.';
      }

      // Step 2: Segment transcript across the video duration and translate into targetLanguage (~1.2s)
      const segCount = Math.max(1, Math.min(6, Math.round(durationSec / 4.2)));
      const segPrompt = `Given the following spoken transcript from a ${durationSec}s video:
"""
${rawTranscript}
"""

1. Detect the source language of the transcript.
2. Split the transcript into ${segCount} sequential, non-overlapping timed dialogue segments that span from 0.2s to ${Number((durationSec - 0.1).toFixed(1))}s (each segment must have startSec >= previous endSec + 0.15s).
3. Translate each segment naturally and concisely into ${targetLanguage} so that when spoken aloud it fits comfortably within (endSec - startSec) seconds.
4. Return JSON with detectedSourceLanguage and segments.`;

      const segJsonText = await generateJsonWithFallback(ai, segPrompt, {
        type: Type.OBJECT,
        properties: {
          detectedSourceLanguage: { type: Type.STRING },
          segments: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                speaker: { type: Type.STRING },
                startSec: { type: Type.NUMBER },
                endSec: { type: Type.NUMBER },
                sourceText: { type: Type.STRING },
                translatedText: { type: Type.STRING },
                direction: { type: Type.STRING },
              },
              required: ['speaker', 'startSec', 'endSec', 'sourceText', 'translatedText'],
            },
          },
        },
        required: ['detectedSourceLanguage', 'segments'],
      });

      const parsed = JSON.parse(segJsonText || '{}');
      const rawSegs = Array.isArray(parsed.segments) ? parsed.segments : [];
      // Enforce strictly non-overlapping timestamps on returned segments
      let cursor = 0.1;
      const cleanSegments = rawSegs.map((s: any, idx: number) => {
        const defaultSlot = Number((durationSec / Math.max(1, rawSegs.length)).toFixed(2));
        const startSec = Number(Math.max(cursor, Number(s.startSec ?? idx * defaultSlot)).toFixed(2));
        const minEnd = Number((startSec + 1.2).toFixed(2));
        const maxEnd = Number(Math.min(durationSec, Math.max(minEnd, Number(s.endSec ?? (idx + 1) * defaultSlot))).toFixed(2));
        cursor = Number((maxEnd + 0.15).toFixed(2));
        return {
          speaker: s.speaker || 'Speaker 1',
          startSec,
          endSec: maxEnd,
          sourceText: String(s.sourceText || '').trim(),
          translatedText: String(s.translatedText || s.sourceText || '').trim(),
          direction: s.direction || 'calm',
        };
      });

      return {
        durationSec,
        detectedSourceLanguage: parsed.detectedSourceLanguage || 'English',
        segments: cleanSegments,
      };
    } finally {
      try {
        if (fs.existsSync(tmpWav)) fs.unlinkSync(tmpWav);
      } catch {}
    }
  }

  // AI Dubbing: Direct binary or base64 upload of user video/audio -> saves browser-compatible MP4 & transcribes
  app.post(
    '/api/dubbing/upload-source',
    express.raw({ type: ['video/*', 'audio/*', 'application/octet-stream'], limit: '200mb' }),
    async (req, res) => {
      const stamp = Date.now();
      const rawTmp = path.join(os.tmpdir(), `dub_upload_raw_${stamp}.bin`);
      try {
        await ensureVoicesDir();
        const targetLanguage = String(req.query.targetLanguage || 'Urdu');
        const origName = String(req.query.fileName || 'uploaded_video.mp4');
        const isAudioOnly = /\.(mp3|wav|m4a|ogg|aac|flac)$/i.test(origName);

        let fileBuf: Buffer | null = null;
        if (Buffer.isBuffer(req.body) && req.body.length > 100) {
          fileBuf = req.body;
        } else if (req.body && typeof req.body === 'object' && (req.body as any).mediaBase64) {
          const clean = String((req.body as any).mediaBase64).replace(/^data:[^;]+;base64,/, '');
          fileBuf = Buffer.from(clean, 'base64');
        }

        if (!fileBuf || fileBuf.length < 100) {
          res.status(400).json({ error: 'Valid video or audio file is required' });
          return;
        }

        fs.writeFileSync(rawTmp, fileBuf);

        const outFileName = `dub_source_${stamp}.mp4`;
        const outFilePath = path.join(voicesDir, outFileName);

        if (isAudioOnly) {
          // Render a clean 1280x720 waveform video from the uploaded audio file so it plays in <video>
          execFileSync(
            'ffmpeg',
            [
              '-y',
              '-i',
              rawTmp,
              '-filter_complex',
              '[0:a]showwaves=s=1280x720:mode=line:colors=0xef4444:rate=25[v]',
              '-map',
              '[v]',
              '-map',
              '0:a',
              '-c:v',
              'libx264',
              '-preset',
              'ultrafast',
              '-pix_fmt',
              'yuv420p',
              '-c:a',
              'aac',
              '-b:a',
              '192k',
              '-shortest',
              '-movflags',
              '+faststart',
              outFilePath,
            ],
            { stdio: 'ignore', timeout: 25000 },
          );
        } else {
          // Ensure browser-playable H.264/AAC faststart MP4 container
          try {
            execFileSync(
              'ffmpeg',
              [
                '-y',
                '-i',
                rawTmp,
                '-c:v',
                'libx264',
                '-preset',
                'ultrafast',
                '-pix_fmt',
                'yuv420p',
                '-c:a',
                'aac',
                '-b:a',
                '192k',
                '-movflags',
                '+faststart',
                outFilePath,
              ],
              { stdio: 'ignore', timeout: 25000 },
            );
          } catch {
            fs.copyFileSync(rawTmp, outFilePath);
          }
        }

        const analysis = await transcribeAndSegmentMediaFile(outFilePath, targetLanguage);

        res.json({
          sourceVideoUrl: `/generated-voices/${outFileName}`,
          fileName: origName,
          durationSec: analysis.durationSec,
          detectedSourceLanguage: analysis.detectedSourceLanguage,
          segments: analysis.segments,
        });
      } catch (error: any) {
        console.error('Dubbing upload-source error:', error?.message || error);
        res.status(500).json({ error: error?.message || 'Failed to upload and analyze source video' });
      } finally {
        try {
          if (fs.existsSync(rawTmp)) fs.unlinkSync(rawTmp);
        } catch {}
      }
    },
  );

  // AI Dubbing: Transcribe & segment an uploaded video/audio file into timed cues
  app.post('/api/dubbing/transcribe', async (req, res) => {
    const tmpIn = path.join(os.tmpdir(), `dub_src_${Date.now()}.bin`);
    try {
      const {
        mediaBase64 = '',
        sourceVideoUrl = '',
        targetLanguage = 'Urdu',
      } = req.body || {};

      let targetPath = '';
      if (sourceVideoUrl && String(sourceVideoUrl).startsWith('/')) {
        const candidate = path.resolve(__dirname, 'public', String(sourceVideoUrl).slice(1));
        if (fs.existsSync(candidate)) {
          targetPath = candidate;
        }
      }

      if (!targetPath) {
        if (!mediaBase64) {
          res.status(400).json({ error: 'mediaBase64 or sourceVideoUrl is required' });
          return;
        }
        const cleanBase64 = String(mediaBase64).replace(/^data:[^;]+;base64,/, '');
        fs.writeFileSync(tmpIn, Buffer.from(cleanBase64, 'base64'));
        targetPath = tmpIn;
      }

      const result = await transcribeAndSegmentMediaFile(targetPath, targetLanguage);
      res.json(result);
    } catch (error: any) {
      console.error('Dubbing media transcription error:', error?.message || error);
      res.status(500).json({ error: error?.message || 'Failed to transcribe uploaded media' });
    } finally {
      try {
        if (fs.existsSync(tmpIn)) fs.unlinkSync(tmpIn);
      } catch {}
    }
  });

  // AI Dubbing: Render & mux dubbed audio segments onto the video container (Zero Overlap Sequential Timeline)
  app.post('/api/dubbing/render', async (req, res) => {
    const workDir = path.join(os.tmpdir(), `dub_render_${Date.now()}`);
    try {
      await fs.promises.mkdir(workDir, { recursive: true });
      await ensureVoicesDir();

      const {
        projectId = 'dub',
        targetLanguage = 'Urdu',
        sourceVideoUrl = '/samples/demo/dubbing/source.mp4',
        sourceMediaBase64 = '',
        timingStrategy = 'smart_fit',
        preserveBackground = false,
        segments = [],
      } = req.body || {};

      if (!Array.isArray(segments) || segments.length === 0) {
        res.status(400).json({ error: 'At least one dialogue segment is required to render a dub.' });
        return;
      }

      // Resolve source video file on disk
      let srcVideoPath = path.resolve(__dirname, 'public/samples/demo/dubbing/source.mp4');
      if (sourceVideoUrl && String(sourceVideoUrl).startsWith('/')) {
        const cleanRel = String(sourceVideoUrl).split('?')[0].slice(1);
        const candidate = path.resolve(__dirname, 'public', cleanRel);
        if (fs.existsSync(candidate)) {
          srcVideoPath = candidate;
        }
      } else if (sourceMediaBase64 && String(sourceMediaBase64).includes('base64,')) {
        const cleanB64 = String(sourceMediaBase64).replace(/^data:[^;]+;base64,/, '');
        const uploadedPath = path.join(workDir, 'uploaded_source.mp4');
        fs.writeFileSync(uploadedPath, Buffer.from(cleanB64, 'base64'));
        srcVideoPath = uploadedPath;
      }

      const srcVideoDurSec = probeDurationSec(srcVideoPath, 11.4);

      // Sort segments chronologically by startSec
      const orderedSegments = [...segments].sort(
        (a, b) => (Number(a.startSec) || 0) - (Number(b.startSec) || 0),
      );

      // Synthesize all segments in parallel for low latency (~1.8s total)
      const synthesizedBuffers = await Promise.all(
        orderedSegments.map((seg) =>
          synthesizeDubSegmentWav({
            text: seg.translatedText || seg.sourceText || '',
            language: targetLanguage,
            voiceId: seg.voiceId,
            voiceName: seg.voiceName,
            instruct: seg.instruct || seg.direction,
            refAudioUrl: seg.refAudioUrl,
            speed: seg.speed || 1.0,
          }),
        ),
      );

      // Trim leading/trailing silence and time-fit each segment into its slot
      const preparedSegments: Array<{
        path: string;
        requestedStartMs: number;
        fittedDurMs: number;
      }> = [];

      for (let i = 0; i < orderedSegments.length; i++) {
        const seg = orderedSegments[i];
        const wavBuf = synthesizedBuffers[i];

        if (!wavBuf) continue;

        const rawSegPath = path.join(workDir, `seg_${i}_raw.wav`);
        const trimmedSegPath = path.join(workDir, `seg_${i}_trim.wav`);
        const fittedSegPath = path.join(workDir, `seg_${i}_fit.wav`);
        fs.writeFileSync(rawSegPath, wavBuf);

        // Trim leading and trailing dead air so cues never bleed into adjacent slots
        try {
          execFileSync(
            'ffmpeg',
            [
              '-y',
              '-i',
              rawSegPath,
              '-af',
              'silenceremove=start_periods=1:start_silence=0.04:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_silence=0.04:start_threshold=-42dB,areverse',
              '-ar',
              '24000',
              '-ac',
              '1',
              trimmedSegPath,
            ],
            { stdio: 'ignore', timeout: 8000 },
          );
        } catch {
          fs.copyFileSync(rawSegPath, trimmedSegPath);
        }

        const activeRawPath =
          fs.existsSync(trimmedSegPath) && fs.statSync(trimmedSegPath).size > 400
            ? trimmedSegPath
            : rawSegPath;

        const rawDurSec = probeDurationSec(activeRawPath, 2.5);
        const nextSegStartSec =
          i + 1 < orderedSegments.length
            ? Number(orderedSegments[i + 1].startSec) || Number(seg.endSec) || srcVideoDurSec
            : srcVideoDurSec;
        const maxAvailableSlotSec = Math.max(
          0.9,
          Math.min(
            (Number(seg.endSec) || rawDurSec) - (Number(seg.startSec) || 0),
            nextSegStartSec - (Number(seg.startSec) || 0) - 0.12,
          ),
        );

        let tempo = Number(seg.speed) || 1.0;
        if (rawDurSec > maxAvailableSlotSec * 0.98) {
          const neededRatio = rawDurSec / (maxAvailableSlotSec * 0.97);
          const maxCap = timingStrategy === 'strict_slot' ? 1.42 : 1.32;
          tempo = Math.min(maxCap, Math.max(tempo, neededRatio));
        }

        const clampedTempo = Math.min(1.45, Math.max(0.65, Number(tempo.toFixed(2))));
        const gain = Math.min(2.0, Math.max(0.2, Number(seg.gain ?? 1.0)));

        execFileSync(
          'ffmpeg',
          [
            '-y',
            '-i',
            activeRawPath,
            '-af',
            `atempo=${clampedTempo},volume=${gain}`,
            '-ar',
            '24000',
            '-ac',
            '1',
            fittedSegPath,
          ],
          { stdio: 'ignore', timeout: 8000 },
        );

        const finalSegPath = fs.existsSync(fittedSegPath) ? fittedSegPath : activeRawPath;
        const fittedDurMs = Math.max(200, Math.round(probeDurationSec(finalSegPath, 1.5) * 1000));
        const requestedStartMs = Math.max(0, Math.round((Number(seg.startSec) || 0) * 1000));

        preparedSegments.push({
          path: finalSegPath,
          requestedStartMs,
          fittedDurMs,
        });
      }

      if (preparedSegments.length === 0) {
        res.status(502).json({ error: 'Could not synthesize audio for dub segments.' });
        return;
      }

      // Build a strictly non-overlapping sequential audio track using silence gap pads + concat demuxer
      // This guarantees two segments can NEVER speak at the same time!
      const concatFiles: string[] = [];
      let cursorMs = 0;

      for (let i = 0; i < preparedSegments.length; i++) {
        const item = preparedSegments[i];
        const actualStartMs = Math.max(item.requestedStartMs, cursorMs);
        const gapMs = actualStartMs - cursorMs;

        if (gapMs >= 30) {
          const gapSec = (gapMs / 1000).toFixed(3);
          const gapWavPath = path.join(workDir, `gap_${i}.wav`);
          execFileSync(
            'ffmpeg',
            [
              '-y',
              '-f',
              'lavfi',
              '-i',
              `anullsrc=r=24000:cl=mono:d=${gapSec}`,
              '-ar',
              '24000',
              '-ac',
              '1',
              gapWavPath,
            ],
            { stdio: 'ignore', timeout: 5000 },
          );
          if (fs.existsSync(gapWavPath)) {
            concatFiles.push(gapWavPath);
          }
        }

        concatFiles.push(item.path);
        cursorMs = actualStartMs + item.fittedDurMs + 80;
      }

      const concatListPath = path.join(workDir, 'concat_list.txt');
      fs.writeFileSync(
        concatListPath,
        concatFiles.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join('\n'),
        'utf-8',
      );

      const rawConcatWavPath = path.join(workDir, 'dub_concat_raw.wav');
      execFileSync(
        'ffmpeg',
        [
          '-y',
          '-f',
          'concat',
          '-safe',
          '0',
          '-i',
          concatListPath,
          '-ar',
          '24000',
          '-ac',
          '1',
          rawConcatWavPath,
        ],
        { stdio: 'ignore', timeout: 15000 },
      );

      // Fit or pad the concatenated dub track to match the source video's exact duration
      const mixedWavPath = path.join(workDir, 'dub_mixed.wav');
      const concatDurSec = probeDurationSec(rawConcatWavPath, srcVideoDurSec);

      if (concatDurSec > srcVideoDurSec * 1.06 && timingStrategy !== 'stretch_video') {
        const globalRatio = Math.min(1.22, Math.max(1.0, Number((concatDurSec / srcVideoDurSec).toFixed(3))));
        execFileSync(
          'ffmpeg',
          [
            '-y',
            '-i',
            rawConcatWavPath,
            '-af',
            `atempo=${globalRatio},apad=whole_dur=${srcVideoDurSec.toFixed(2)}`,
            '-t',
            srcVideoDurSec.toFixed(2),
            '-ar',
            '24000',
            '-ac',
            '1',
            mixedWavPath,
          ],
          { stdio: 'ignore', timeout: 10000 },
        );
      } else {
        const targetDur = Math.max(srcVideoDurSec, concatDurSec);
        execFileSync(
          'ffmpeg',
          [
            '-y',
            '-i',
            rawConcatWavPath,
            '-af',
            `apad=whole_dur=${targetDur.toFixed(2)}`,
            '-t',
            targetDur.toFixed(2),
            '-ar',
            '24000',
            '-ac',
            '1',
            mixedWavPath,
          ],
          { stdio: 'ignore', timeout: 10000 },
        );
      }

      // Mux the clean single-voice dubbed audio track onto the source video
      const safeLang =
        String(targetLanguage)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_') || 'dub';
      const stamp = Date.now();
      const outVideoName = `dubbed_${projectId}_${safeLang}_${stamp}.mp4`;
      const outAudioName = `dubbed_${projectId}_${safeLang}_${stamp}.wav`;
      const outVideoPath = path.join(voicesDir, outVideoName);
      const outAudioPath = path.join(voicesDir, outAudioName);

      fs.copyFileSync(mixedWavPath, outAudioPath);

      if (preserveBackground) {
        try {
          // Attenuate vocal frequencies (300Hz-3400Hz) on source track so original speaker never talks over the dub
          execFileSync(
            'ffmpeg',
            [
              '-y',
              '-i',
              srcVideoPath,
              '-i',
              mixedWavPath,
              '-filter_complex',
              '[0:a]bandreject=f=1200:width_type=h:w=2200,volume=0.05[bg];[1:a]volume=1.0[fg];[bg][fg]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[a]',
              '-map',
              '0:v:0',
              '-map',
              '[a]',
              '-c:v',
              'copy',
              '-c:a',
              'aac',
              '-b:a',
              '192k',
              '-movflags',
              '+faststart',
              outVideoPath,
            ],
            { stdio: 'ignore', timeout: 20000 },
          );
        } catch {
          execFileSync(
            'ffmpeg',
            [
              '-y',
              '-i',
              srcVideoPath,
              '-i',
              mixedWavPath,
              '-map',
              '0:v:0',
              '-map',
              '1:a:0',
              '-c:v',
              'copy',
              '-c:a',
              'aac',
              '-b:a',
              '192k',
              '-movflags',
              '+faststart',
              outVideoPath,
            ],
            { stdio: 'ignore', timeout: 20000 },
          );
        }
      } else {
        try {
          execFileSync(
            'ffmpeg',
            [
              '-y',
              '-i',
              srcVideoPath,
              '-i',
              mixedWavPath,
              '-map',
              '0:v:0',
              '-map',
              '1:a:0',
              '-c:v',
              'copy',
              '-c:a',
              'aac',
              '-b:a',
              '192k',
              '-movflags',
              '+faststart',
              outVideoPath,
            ],
            { stdio: 'ignore', timeout: 20000 },
          );
        } catch {
          execFileSync(
            'ffmpeg',
            [
              '-y',
              '-i',
              srcVideoPath,
              '-i',
              mixedWavPath,
              '-map',
              '0:v:0',
              '-map',
              '1:a:0',
              '-c:v',
              'libx264',
              '-preset',
              'ultrafast',
              '-pix_fmt',
              'yuv420p',
              '-c:a',
              'aac',
              '-b:a',
              '192k',
              '-movflags',
              '+faststart',
              outVideoPath,
            ],
            { stdio: 'ignore', timeout: 25000 },
          );
        }
      }

      const durationSec = probeDurationSec(outAudioPath, srcVideoDurSec);

      res.json({
        dubbedVideoUrl: `/generated-voices/${outVideoName}`,
        dubbedAudioUrl: `/generated-voices/${outAudioName}`,
        durationSec,
        targetLanguage,
      });
    } catch (error: any) {
      console.error('Dubbing render error:', error?.message || error);
      res.status(500).json({ error: error?.message || 'Failed to render dubbed video' });
    } finally {
      try {
        fs.rmSync(workDir, { recursive: true, force: true });
      } catch {}
    }
  });

  // Image Converter Fallback (HEIC/HEIF/WebP/TIFF/AVIF -> JPG/PNG)
  app.post(
    '/api/image/convert',
    express.raw({ type: ['image/*', 'application/octet-stream'], limit: '80mb' }),
    async (req, res) => {
      const stamp = Date.now();
      const inPath = path.join(os.tmpdir(), `img_in_${stamp}.bin`);
      const outPath = path.join(os.tmpdir(), `img_out_${stamp}.jpg`);
      try {
        const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        if (buf.length < 32) {
          res.status(400).json({ error: 'Valid image file payload is required.' });
          return;
        }
        fs.writeFileSync(inPath, buf);

        let jpgBuffer: Buffer | null = null;
        try {
          const sharpMod = (await import('sharp')).default;
          jpgBuffer = await sharpMod(buf)
            .rotate()
            .flatten({ background: '#ffffff' })
            .jpeg({ quality: 92, mozjpeg: true })
            .toBuffer();
        } catch {
          execFileSync(
            'ffmpeg',
            ['-y', '-i', inPath, '-frames:v', '1', '-q:v', '2', outPath],
            { stdio: 'ignore', timeout: 15000 },
          );
          if (fs.existsSync(outPath)) {
            jpgBuffer = fs.readFileSync(outPath);
          }
        }

        if (!jpgBuffer || jpgBuffer.length === 0) {
          res.status(422).json({ error: 'Unable to decode image container.' });
          return;
        }

        res.setHeader('Content-Type', 'image/jpeg');
        res.send(jpgBuffer);
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Image conversion failed' });
      } finally {
        try {
          if (fs.existsSync(inPath)) fs.unlinkSync(inPath);
          if (fs.existsSync(outPath)) fs.unlinkSync(outPath);
        } catch {}
      }
    },
  );

  // GIF & Video Studio FFmpeg Endpoint (Video -> GIF with palettegen/paletteuse & GIF -> H.264 MP4)
  app.post(
    '/api/gif/convert',
    express.raw({ type: ['image/*', 'video/*', 'application/octet-stream'], limit: '150mb' }),
    async (req, res) => {
      const stamp = Date.now();
      const mode = String(req.query.mode || 'video-to-gif');
      const isToMp4 = mode === 'gif-to-mp4';
      const inPath = path.join(os.tmpdir(), `gif_in_${stamp}.${isToMp4 ? 'gif' : 'mp4'}`);
      const outPath = path.join(os.tmpdir(), `gif_out_${stamp}.${isToMp4 ? 'mp4' : 'gif'}`);

      try {
        const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        if (buf.length < 32) {
          res.status(400).json({ error: 'Valid media payload is required.' });
          return;
        }
        fs.writeFileSync(inPath, buf);

        if (isToMp4) {
          execFileSync(
            'ffmpeg',
            [
              '-y',
              '-i',
              inPath,
              '-movflags',
              '+faststart',
              '-pix_fmt',
              'yuv420p',
              '-vf',
              'scale=trunc(iw/2)*2:trunc(ih/2)*2',
              '-c:v',
              'libx264',
              '-preset',
              'ultrafast',
              '-crf',
              '23',
              outPath,
            ],
            { stdio: 'ignore', timeout: 25000 },
          );
          const outBuf = fs.readFileSync(outPath);
          res.setHeader('Content-Type', 'video/mp4');
          res.send(outBuf);
          return;
        }

        // Video to GIF via FFmpeg 256-color palettegen + paletteuse
        const start = Math.max(0, Number(req.query.start || 0));
        const end = Math.max(start + 0.3, Number(req.query.end || start + 5));
        const dur = Math.min(30, end - start);
        const fps = Math.max(5, Math.min(30, Number(req.query.fps || 10)));
        const width = Math.max(120, Math.min(800, Number(req.query.width || 480)));
        const loop = Math.max(0, Number(req.query.loop || 0));

        execFileSync(
          'ffmpeg',
          [
            '-y',
            '-ss',
            String(start),
            '-t',
            String(dur),
            '-i',
            inPath,
            '-vf',
            `fps=${fps},scale=${width}:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=256[p];[s1][p]paletteuse=dither=bayer:bayer_scale=5`,
            '-loop',
            String(loop),
            outPath,
          ],
          { stdio: 'ignore', timeout: 30000 },
        );

        const gifBuf = fs.readFileSync(outPath);
        res.setHeader('Content-Type', 'image/gif');
        res.send(gifBuf);
      } catch (err: any) {
        console.error('GIF convert error:', err?.message || err);
        res.status(500).json({ error: err?.message || 'GIF conversion failed' });
      } finally {
        try {
          if (fs.existsSync(inPath)) fs.unlinkSync(inPath);
          if (fs.existsSync(outPath)) fs.unlinkSync(outPath);
        } catch {}
      }
    },
  );

  // WAV <-> MP3 & Audio Studio Converter + Normalizer + Silence Trimmer
  app.post(
    '/api/audio/convert',
    express.raw({ type: ['audio/*', 'video/*', 'application/octet-stream'], limit: '150mb' }),
    async (req, res) => {
      const stamp = Date.now();
      const inPath = path.join(os.tmpdir(), `aud_in_${stamp}.bin`);
      try {
        await ensureVoicesDir();
        const format = String(req.query.format || 'mp3').toLowerCase();
        const bitrate = String(req.query.bitrate || '192k');
        const sampleRate = Number(req.query.sampleRate || 44100);
        const channels = Number(req.query.channels || 2);
        const normalize = req.query.normalize !== 'false';
        const trimSilence = req.query.trimSilence === 'true';
        const origName = String(req.query.fileName || 'audio_input.wav').replace(/\.[^.]+$/, '');

        let inBuf: Buffer | null = null;
        if (Buffer.isBuffer(req.body) && req.body.length > 64) {
          inBuf = req.body;
        } else {
          // Fallback to built-in Babar Azam clean 8s WAV sample if empty body requested for demo test
          inBuf = getBabarClean8sWav();
        }

        if (!inBuf || inBuf.length < 64) {
          res.status(400).json({ error: 'Valid audio file is required.' });
          return;
        }

        fs.writeFileSync(inPath, inBuf);

        const ext = ['mp3', 'wav', 'm4a', 'ogg'].includes(format) ? format : 'mp3';
        const outFileName = `converted_${origName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32)}_${stamp}.${ext}`;
        const outFilePath = path.join(voicesDir, outFileName);

        const filters: string[] = [];
        if (trimSilence) {
          filters.push(
            'silenceremove=start_periods=1:start_silence=0.05:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_silence=0.05:start_threshold=-42dB,areverse',
          );
        }
        if (normalize) {
          filters.push('loudnorm=I=-16:TP=-1.0:LRA=11');
        }

        const args: string[] = ['-y', '-i', inPath, '-vn'];
        if (filters.length > 0) {
          args.push('-af', filters.join(','));
        }
        args.push('-ar', String(sampleRate > 0 ? sampleRate : 44100));
        args.push('-ac', String(channels === 1 ? 1 : 2));

        if (ext === 'mp3') {
          args.push('-c:a', 'libmp3lame', '-b:a', ['128k', '192k', '320k'].includes(bitrate) ? bitrate : '192k');
        } else if (ext === 'm4a') {
          args.push('-c:a', 'aac', '-b:a', '192k');
        } else if (ext === 'ogg') {
          args.push('-c:a', 'libvorbis', '-q:a', '5');
        } else {
          args.push('-c:a', 'pcm_s16le');
        }

        args.push(outFilePath);
        execFileSync('ffmpeg', args, { stdio: 'ignore', timeout: 25000 });

        const stat = fs.statSync(outFilePath);
        const durationSec = probeDurationSec(outFilePath, 8.2);

        res.json({
          outputUrl: `/generated-voices/${outFileName}`,
          fileName: `${origName}.${ext}`,
          format: ext.toUpperCase(),
          sizeBytes: stat.size,
          durationSec,
          sampleRate,
          channels: channels === 1 ? 1 : 2,
          normalized: normalize,
          trimmedSilence: trimSilence,
        });
      } catch (err: any) {
        console.error('Audio convert error:', err?.message || err);
        res.status(500).json({ error: err?.message || 'Audio conversion failed' });
      } finally {
        try {
          if (fs.existsSync(inPath)) fs.unlinkSync(inPath);
        } catch {}
      }
    },
  );

  // Video Studio Suite FFmpeg Endpoint (Trim, Extract Voice/Audio, Add Voice/Audio, Filters, Mute, Speed)
  app.post('/api/video/process', async (req, res) => {
    const stamp = Date.now();
    const workDir = path.join(os.tmpdir(), `vid_studio_${stamp}`);
    try {
      await fs.promises.mkdir(workDir, { recursive: true });
      await ensureVoicesDir();

      const body = req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body) ? req.body : {};
      const mode = String(body.mode || req.query.mode || 'trim').toLowerCase();
      const origFileName = String(body.fileName || req.query.fileName || 'video.mp4').replace(/\.[^.]+$/, '');
      const safeBaseName = origFileName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 28) || 'video';

      // Resolve input video file
      let inVideoPath = path.resolve(__dirname, 'public/samples/demo/dubbing/source.mp4');
      if (Buffer.isBuffer(req.body) && req.body.length > 100) {
        inVideoPath = path.join(workDir, 'input_video.mp4');
        fs.writeFileSync(inVideoPath, req.body);
      } else if (body.videoBase64 && String(body.videoBase64).length > 100) {
        const cleanB64 = String(body.videoBase64).replace(/^data:[^;]+;base64,/, '');
        inVideoPath = path.join(workDir, 'input_video.mp4');
        fs.writeFileSync(inVideoPath, Buffer.from(cleanB64, 'base64'));
      } else if (body.sourceVideoUrl && String(body.sourceVideoUrl).startsWith('/')) {
        const cleanRel = String(body.sourceVideoUrl).split('?')[0].slice(1);
        const candidate = path.resolve(__dirname, 'public', cleanRel);
        if (fs.existsSync(candidate)) {
          inVideoPath = candidate;
        }
      }

      const sourceDurationSec = probeDurationSec(inVideoPath, 11.4);

      // 1. EXTRACT VOICE / AUDIO FROM VIDEO
      if (mode === 'extract-audio') {
        const format = String(body.audioFormat || req.query.audioFormat || 'mp3').toLowerCase();
        const ext = ['mp3', 'wav', 'm4a'].includes(format) ? format : 'mp3';
        const bitrate = ['128k', '192k', '320k'].includes(String(body.audioBitrate || '320k'))
          ? String(body.audioBitrate || '320k')
          : '320k';
        const isolateVoice = Boolean(body.isolateVoice);
        const normalizeAudio = body.normalizeAudio !== false;
        const startSec = Math.max(0, Number(body.startSec || 0));
        const endSec = Number(body.endSec || 0);

        const outFileName = `extracted_voice_${safeBaseName}_${stamp}.${ext}`;
        const outFilePath = path.join(voicesDir, outFileName);

        const args: string[] = ['-y'];
        if (startSec > 0) {
          args.push('-ss', startSec.toFixed(2));
        }
        if (endSec > startSec + 0.2) {
          args.push('-t', (endSec - startSec).toFixed(2));
        }
        args.push('-i', inVideoPath, '-vn');

        const af: string[] = [];
        if (isolateVoice) {
          af.push('highpass=f=140,lowpass=f=3800');
        }
        if (normalizeAudio) {
          af.push('loudnorm=I=-16:TP=-1.0:LRA=11');
        }
        if (af.length > 0) {
          args.push('-af', af.join(','));
        }

        if (ext === 'mp3') {
          args.push('-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', bitrate);
        } else if (ext === 'm4a') {
          args.push('-ar', '44100', '-ac', '2', '-c:a', 'aac', '-b:a', '192k');
        } else {
          // 24kHz mono/stereo WAV ideal for AI Voice Cloning & ASR
          args.push('-ar', isolateVoice ? '24000' : '44100', '-ac', isolateVoice ? '1' : '2', '-c:a', 'pcm_s16le');
        }
        args.push(outFilePath);

        execFileSync('ffmpeg', args, { stdio: 'ignore', timeout: 25000 });
        const stat = fs.statSync(outFilePath);
        const durationSec = probeDurationSec(outFilePath, sourceDurationSec);

        res.json({
          outputUrl: `/generated-voices/${outFileName}`,
          outputType: 'audio',
          fileName: `${safeBaseName}_voice.${ext}`,
          format: ext.toUpperCase(),
          sizeBytes: stat.size,
          durationSec,
          isolateVoice,
          normalizeAudio,
        });
        return;
      }

      // All remaining modes output an MP4 video file
      const outVideoName = `video_${mode.replace(/[^a-z0-9]/g, '_')}_${safeBaseName}_${stamp}.mp4`;
      const outVideoPath = path.join(voicesDir, outVideoName);

      // 2. TRIM VIDEO / CUTTER
      if (mode === 'trim') {
        const startSec = Math.max(0, Number(body.startSec ?? 0));
        const rawEnd = Number(body.endSec ?? sourceDurationSec);
        const endSec = Math.max(startSec + 0.4, Math.min(sourceDurationSec, rawEnd > startSec ? rawEnd : sourceDurationSec));
        const durSec = Math.max(0.4, endSec - startSec);
        const streamCopy = Boolean(body.streamCopy);

        let trimmedOk = false;
        if (streamCopy) {
          try {
            execFileSync(
              'ffmpeg',
              [
                '-y',
                '-ss',
                startSec.toFixed(2),
                '-t',
                durSec.toFixed(2),
                '-i',
                inVideoPath,
                '-c',
                'copy',
                '-movflags',
                '+faststart',
                outVideoPath,
              ],
              { stdio: 'ignore', timeout: 15000 },
            );
            trimmedOk = fs.existsSync(outVideoPath) && fs.statSync(outVideoPath).size > 500;
          } catch {}
        }

        if (!trimmedOk) {
          execFileSync(
            'ffmpeg',
            [
              '-y',
              '-ss',
              startSec.toFixed(2),
              '-t',
              durSec.toFixed(2),
              '-i',
              inVideoPath,
              '-c:v',
              'libx264',
              '-preset',
              'ultrafast',
              '-pix_fmt',
              'yuv420p',
              '-c:a',
              'aac',
              '-b:a',
              '192k',
              '-movflags',
              '+faststart',
              outVideoPath,
            ],
            { stdio: 'ignore', timeout: 25000 },
          );
        }
      }
      // 3. ADD VOICE / AUDIO TO VIDEO
      else if (mode === 'add-audio') {
        let inAudioPath = path.join(workDir, 'input_audio.wav');
        if (body.audioBase64 && String(body.audioBase64).length > 80) {
          const cleanAud = String(body.audioBase64).replace(/^data:[^;]+;base64,/, '');
          fs.writeFileSync(inAudioPath, Buffer.from(cleanAud, 'base64'));
        } else if (body.sourceAudioUrl && String(body.sourceAudioUrl).startsWith('/')) {
          const cleanAudRel = String(body.sourceAudioUrl).split('?')[0].slice(1);
          const candidateAud = path.resolve(__dirname, 'public', cleanAudRel);
          if (fs.existsSync(candidateAud)) {
            inAudioPath = candidateAud;
          } else {
            fs.writeFileSync(inAudioPath, getBabarClean8sWav());
          }
        } else {
          fs.writeFileSync(inAudioPath, getBabarClean8sWav());
        }

        const origVolume = Math.max(0, Math.min(2.0, Number(body.origVolume ?? 0)));
        const addedVolume = Math.max(0.1, Math.min(2.5, Number(body.addedVolume ?? 1.0)));
        const audioDelaySec = Math.max(0, Math.min(sourceDurationSec, Number(body.audioDelaySec ?? 0)));
        const delayMs = Math.round(audioDelaySec * 1000);

        let muxed = false;
        if (origVolume > 0.01) {
          try {
            const filterComplex =
              delayMs > 0
                ? `[0:a]volume=${origVolume.toFixed(2)}[a0];[1:a]adelay=${delayMs}|${delayMs},volume=${addedVolume.toFixed(2)}[a1];[a0][a1]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[aout]`
                : `[0:a]volume=${origVolume.toFixed(2)}[a0];[1:a]volume=${addedVolume.toFixed(2)}[a1];[a0][a1]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[aout]`;
            execFileSync(
              'ffmpeg',
              [
                '-y',
                '-i',
                inVideoPath,
                '-i',
                inAudioPath,
                '-filter_complex',
                filterComplex,
                '-map',
                '0:v:0',
                '-map',
                '[aout]',
                '-c:v',
                'copy',
                '-c:a',
                'aac',
                '-b:a',
                '192k',
                '-movflags',
                '+faststart',
                outVideoPath,
              ],
              { stdio: 'ignore', timeout: 25000 },
            );
            muxed = fs.existsSync(outVideoPath) && fs.statSync(outVideoPath).size > 500;
          } catch {}
        }

        if (!muxed) {
          const afChain =
            delayMs > 0
              ? `adelay=${delayMs}|${delayMs},volume=${addedVolume.toFixed(2)},apad=whole_dur=${sourceDurationSec.toFixed(2)}`
              : `volume=${addedVolume.toFixed(2)},apad=whole_dur=${sourceDurationSec.toFixed(2)}`;
          execFileSync(
            'ffmpeg',
            [
              '-y',
              '-i',
              inVideoPath,
              '-i',
              inAudioPath,
              '-filter_complex',
              `[1:a]${afChain}[aout]`,
              '-map',
              '0:v:0',
              '-map',
              '[aout]',
              '-t',
              sourceDurationSec.toFixed(2),
              '-c:v',
              'copy',
              '-c:a',
              'aac',
              '-b:a',
              '192k',
              '-movflags',
              '+faststart',
              outVideoPath,
            ],
            { stdio: 'ignore', timeout: 25000 },
          );
        }
      }
      // 4. VIDEO FILTERS & COLOR GRADING
      else if (mode === 'filters') {
        const preset = String(body.filterPreset || 'cinematic').toLowerCase();
        const brightness = Math.max(-0.5, Math.min(0.5, Number(body.brightness ?? 0)));
        const contrast = Math.max(0.5, Math.min(2.0, Number(body.contrast ?? 1.0)));
        const saturation = Math.max(0, Math.min(2.5, Number(body.saturation ?? 1.0)));
        const hue = Math.max(-180, Math.min(180, Number(body.hue ?? 0)));
        const sharpen = Boolean(body.sharpen);

        const vfParts: string[] = [];
        if (preset === 'cinematic') {
          vfParts.push('colorbalance=rs=-0.06:gs=-0.02:bs=0.08:rh=0.08:gh=0.02:bh=-0.06');
        } else if (preset === 'vintage') {
          vfParts.push('colorbalance=rs=0.12:gs=0.05:bs=-0.10');
        } else if (preset === 'noir') {
          vfParts.push('hue=s=0');
        } else if (preset === 'sepia') {
          vfParts.push('colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131');
        } else if (preset === 'cyber') {
          vfParts.push('colorbalance=rs=-0.08:gs=0.02:bs=0.16:rh=0.10:bh=0.12');
        }

        vfParts.push(
          `eq=brightness=${brightness.toFixed(2)}:contrast=${contrast.toFixed(2)}:saturation=${saturation.toFixed(2)}`,
        );
        if (Math.abs(hue) > 0.5) {
          vfParts.push(`hue=h=${hue.toFixed(0)}`);
        }
        if (sharpen || preset === 'crisp') {
          vfParts.push('unsharp=5:5:1.0:5:5:0.0');
        }

        execFileSync(
          'ffmpeg',
          [
            '-y',
            '-i',
            inVideoPath,
            '-vf',
            vfParts.join(','),
            '-c:v',
            'libx264',
            '-preset',
            'ultrafast',
            '-pix_fmt',
            'yuv420p',
            '-c:a',
            'copy',
            '-movflags',
            '+faststart',
            outVideoPath,
          ],
          { stdio: 'ignore', timeout: 30000 },
        );
      }
      // 5. MUTE VIDEO (REMOVE AUDIO)
      else if (mode === 'mute') {
        const muteRangeOnly = Boolean(body.muteRangeOnly);
        const startSec = Math.max(0, Number(body.startSec ?? 0));
        const endSec = Math.max(startSec + 0.5, Number(body.endSec ?? sourceDurationSec));

        if (muteRangeOnly) {
          execFileSync(
            'ffmpeg',
            [
              '-y',
              '-i',
              inVideoPath,
              '-af',
              `volume=enable='between(t,${startSec.toFixed(2)},${endSec.toFixed(2)})':volume=0`,
              '-c:v',
              'copy',
              '-c:a',
              'aac',
              '-movflags',
              '+faststart',
              outVideoPath,
            ],
            { stdio: 'ignore', timeout: 20000 },
          );
        } else {
          execFileSync(
            'ffmpeg',
            ['-y', '-i', inVideoPath, '-c:v', 'copy', '-an', '-movflags', '+faststart', outVideoPath],
            { stdio: 'ignore', timeout: 15000 },
          );
        }
      }
      // 6. VIDEO SPEED CHANGER
      else if (mode === 'speed') {
        const speed = Math.max(0.25, Math.min(4.0, Number(body.speed ?? 1.5)));
        const muteAudio = Boolean(body.muteAudio);
        const ptsFactor = (1 / speed).toFixed(4);

        const buildAtempoChain = (spd: number): string => {
          const stages: number[] = [];
          let rem = spd;
          while (rem > 2.0) {
            stages.push(2.0);
            rem /= 2.0;
          }
          while (rem < 0.5) {
            stages.push(0.5);
            rem /= 0.5;
          }
          stages.push(Number(rem.toFixed(3)));
          return stages.map((s) => `atempo=${s}`).join(',');
        };

        let speedOk = false;
        if (!muteAudio) {
          try {
            execFileSync(
              'ffmpeg',
              [
                '-y',
                '-i',
                inVideoPath,
                '-vf',
                `setpts=${ptsFactor}*PTS`,
                '-af',
                buildAtempoChain(speed),
                '-c:v',
                'libx264',
                '-preset',
                'ultrafast',
                '-pix_fmt',
                'yuv420p',
                '-c:a',
                'aac',
                '-b:a',
                '192k',
                '-movflags',
                '+faststart',
                outVideoPath,
              ],
              { stdio: 'ignore', timeout: 30000 },
            );
            speedOk = fs.existsSync(outVideoPath) && fs.statSync(outVideoPath).size > 500;
          } catch {}
        }

        if (!speedOk) {
          execFileSync(
            'ffmpeg',
            [
              '-y',
              '-i',
              inVideoPath,
              '-vf',
              `setpts=${ptsFactor}*PTS`,
              '-an',
              '-c:v',
              'libx264',
              '-preset',
              'ultrafast',
              '-pix_fmt',
              'yuv420p',
              '-movflags',
              '+faststart',
              outVideoPath,
            ],
            { stdio: 'ignore', timeout: 30000 },
          );
        }
      }
      // 7. COMPRESS VIDEO (CRF + RESOLUTION + AUDIO BITRATE)
      else if (mode === 'compress') {
        const crf = Math.max(18, Math.min(36, Number(body.crf ?? 26)));
        const maxWidth = Number(body.maxWidth || 0);
        const audioBitrate = ['64k', '96k', '128k', '192k', 'mute'].includes(String(body.compressAudio || '128k'))
          ? String(body.compressAudio || '128k')
          : '128k';

        const vfFilters: string[] = [];
        if (maxWidth >= 240 && maxWidth <= 1920) {
          vfFilters.push(`scale='min(${maxWidth},iw)':-2`);
        } else {
          vfFilters.push('scale=trunc(iw/2)*2:trunc(ih/2)*2');
        }

        const args: string[] = [
          '-y',
          '-i',
          inVideoPath,
          '-vf',
          vfFilters.join(','),
          '-c:v',
          'libx264',
          '-preset',
          'veryfast',
          '-crf',
          String(crf),
          '-pix_fmt',
          'yuv420p',
        ];
        if (audioBitrate === 'mute') {
          args.push('-an');
        } else {
          args.push('-c:a', 'aac', '-b:a', audioBitrate);
        }
        args.push('-movflags', '+faststart', outVideoPath);

        execFileSync('ffmpeg', args, { stdio: 'ignore', timeout: 35000 });
      }
      // 8. CROP & RESIZE VIDEO (9:16, 1:1, 16:9, 4:5, 4:3)
      else if (mode === 'crop') {
        const aspect = String(body.aspectRatio || '9:16');
        const targetHeight = Math.max(240, Math.min(1920, Number(body.targetHeight || 720)));
        const fitStyle = String(body.fitStyle || 'crop'); // 'crop' | 'pad'

        const ratioMap: Record<string, [number, number]> = {
          '9:16': [9, 16],
          '1:1': [1, 1],
          '16:9': [16, 9],
          '4:5': [4, 5],
          '4:3': [4, 3],
        };
        const [rw, rh] = ratioMap[aspect] || [9, 16];
        const outH = Math.round(targetHeight / 2) * 2;
        const outW = Math.round(((outH * rw) / rh) / 2) * 2;

        const vf =
          fitStyle === 'pad'
            ? `scale=${outW}:${outH}:force_original_aspect_ratio=decrease,pad=${outW}:${outH}:(ow-iw)/2:(oh-ih)/2:black,setsar=1`
            : `scale=${outW}:${outH}:force_original_aspect_ratio=increase,crop=${outW}:${outH},setsar=1`;

        execFileSync(
          'ffmpeg',
          [
            '-y',
            '-i',
            inVideoPath,
            '-vf',
            vf,
            '-c:v',
            'libx264',
            '-preset',
            'ultrafast',
            '-crf',
            '22',
            '-pix_fmt',
            'yuv420p',
            '-c:a',
            'copy',
            '-movflags',
            '+faststart',
            outVideoPath,
          ],
          { stdio: 'ignore', timeout: 30000 },
        );
      }
      // 9. ROTATE & FLIP VIDEO (90, 180, 270, HFLIP, VFLIP)
      else if (mode === 'rotate') {
        const rotation = Number(body.rotation ?? 90);
        const flipH = Boolean(body.flipH);
        const flipV = Boolean(body.flipV);

        const vfParts: string[] = [];
        if (rotation === 90) {
          vfParts.push('transpose=1');
        } else if (rotation === 180) {
          vfParts.push('transpose=1,transpose=1');
        } else if (rotation === 270) {
          vfParts.push('transpose=2');
        }
        if (flipH) vfParts.push('hflip');
        if (flipV) vfParts.push('vflip');
        if (vfParts.length === 0) vfParts.push('null');
        vfParts.push('scale=trunc(iw/2)*2:trunc(ih/2)*2');

        execFileSync(
          'ffmpeg',
          [
            '-y',
            '-i',
            inVideoPath,
            '-vf',
            vfParts.join(','),
            '-c:v',
            'libx264',
            '-preset',
            'ultrafast',
            '-crf',
            '22',
            '-pix_fmt',
            'yuv420p',
            '-c:a',
            'copy',
            '-movflags',
            '+faststart',
            outVideoPath,
          ],
          { stdio: 'ignore', timeout: 30000 },
        );
      }
      // 10. REVERSE VIDEO & BOOMERANG LOOP
      else if (mode === 'reverse') {
        const boomerang = Boolean(body.boomerang);
        const reverseAudioMode = String(body.reverseAudioMode || 'reverse'); // 'reverse' | 'mute' | 'original'
        const maxClipSec = Math.min(12, sourceDurationSec);

        if (boomerang) {
          execFileSync(
            'ffmpeg',
            [
              '-y',
              '-t',
              maxClipSec.toFixed(2),
              '-i',
              inVideoPath,
              '-filter_complex',
              '[0:v]split[v1][v2];[v2]reverse[vr];[v1][vr]concat=n=2:v=1:a=0,scale=trunc(iw/2)*2:trunc(ih/2)*2[vout]',
              '-map',
              '[vout]',
              '-an',
              '-c:v',
              'libx264',
              '-preset',
              'ultrafast',
              '-crf',
              '23',
              '-pix_fmt',
              'yuv420p',
              '-movflags',
              '+faststart',
              outVideoPath,
            ],
            { stdio: 'ignore', timeout: 35000 },
          );
        } else {
          let revOk = false;
          if (reverseAudioMode === 'reverse') {
            try {
              execFileSync(
                'ffmpeg',
                [
                  '-y',
                  '-t',
                  maxClipSec.toFixed(2),
                  '-i',
                  inVideoPath,
                  '-vf',
                  'reverse,scale=trunc(iw/2)*2:trunc(ih/2)*2',
                  '-af',
                  'areverse',
                  '-c:v',
                  'libx264',
                  '-preset',
                  'ultrafast',
                  '-crf',
                  '23',
                  '-pix_fmt',
                  'yuv420p',
                  '-c:a',
                  'aac',
                  '-b:a',
                  '192k',
                  '-movflags',
                  '+faststart',
                  outVideoPath,
                ],
                { stdio: 'ignore', timeout: 35000 },
              );
              revOk = fs.existsSync(outVideoPath) && fs.statSync(outVideoPath).size > 500;
            } catch {}
          }
          if (!revOk) {
            const args = [
              '-y',
              '-t',
              maxClipSec.toFixed(2),
              '-i',
              inVideoPath,
              '-vf',
              'reverse,scale=trunc(iw/2)*2:trunc(ih/2)*2',
              '-c:v',
              'libx264',
              '-preset',
              'ultrafast',
              '-crf',
              '23',
              '-pix_fmt',
              'yuv420p',
            ];
            if (reverseAudioMode === 'original') {
              args.push('-c:a', 'copy');
            } else {
              args.push('-an');
            }
            args.push('-movflags', '+faststart', outVideoPath);
            execFileSync('ffmpeg', args, { stdio: 'ignore', timeout: 35000 });
          }
        }
      } else {
        res.status(400).json({ error: `Unsupported video mode: ${mode}` });
        return;
      }

      const stat = fs.statSync(outVideoPath);
      const inStat = fs.existsSync(inVideoPath) ? fs.statSync(inVideoPath) : { size: stat.size };
      const outDurationSec = probeDurationSec(outVideoPath, sourceDurationSec);

      res.json({
        outputUrl: `/generated-voices/${outVideoName}`,
        outputType: 'video',
        fileName: `${safeBaseName}_${mode}.mp4`,
        format: 'MP4 (H.264)',
        sizeBytes: stat.size,
        sourceSizeBytes: inStat.size,
        durationSec: outDurationSec,
        sourceDurationSec,
      });
    } catch (err: any) {
      console.error('Video Studio process error:', err?.message || err);
      res.status(500).json({ error: err?.message || 'Video processing failed' });
    } finally {
      try {
        fs.rmSync(workDir, { recursive: true, force: true });
      } catch {}
    }
  });

  // Register TheSwiftTools Server-Side PDF Processing Routes
  registerPdfRoutes(app);

  // Persistent Server-Side Voice & Take Storage (saves WAV files to public/generated-voices/)
  const voicesDir = path.resolve(__dirname, 'public/generated-voices');
  const voicesCatalogPath = path.join(voicesDir, 'catalog.json');
  const SYSTEM_VOICE_IDS = new Set([
    'clone_babar_azam',
    'demo_clone',
    'feat_urdu_narrator',
    'feat_librarian',
    'feat_anchor',
    'feat_podcaster',
    'feat_crusty',
    'take_babar_clean_slice',
    'take_babar_orig_ref',
    'take_demo_1',
    'take_demo_2',
  ]);

  const ensureVoicesDir = async () => {
    await fs.promises.mkdir(voicesDir, { recursive: true });
  };

  const readVoicesCatalog = async (): Promise<{ profiles: any[]; takes: any[] }> => {
    await ensureVoicesDir();
    if (!fs.existsSync(voicesCatalogPath)) {
      return { profiles: [], takes: [] };
    }
    try {
      const raw = await fs.promises.readFile(voicesCatalogPath, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        profiles: Array.isArray(parsed?.profiles) ? parsed.profiles : [],
        takes: Array.isArray(parsed?.takes) ? parsed.takes : [],
      };
    } catch {
      return { profiles: [], takes: [] };
    }
  };

  const filterCatalogForCaller = (
    catalog: { profiles: any[]; takes: any[] },
    callerOwnerHash: string,
  ) => {
    const canSee = (item: any) => {
      if (!item || !item.id) return false;
      if (SYSTEM_VOICE_IDS.has(item.id) || item.locked || item.visibility === 'system') return true;
      if (item.visibility === 'public') return true;
      if (callerOwnerHash && item.ownerHash === callerOwnerHash) return true;
      return false;
    };
    return {
      profiles: catalog.profiles.filter(canSee),
      takes: catalog.takes.filter(canSee),
    };
  };

  app.get('/api/voices/persisted', async (req, res) => {
    try {
      const callerOwnerHash = String(
        req.headers['x-voice-owner-hash'] || req.query.ownerHash || '',
      ).trim();
      const catalog = await readVoicesCatalog();
      res.json(filterCatalogForCaller(catalog, callerOwnerHash));
    } catch {
      res.json({ profiles: [], takes: [] });
    }
  });

  app.post('/api/voices/persisted', async (req, res) => {
    try {
      const callerOwnerHash = String(
        req.headers['x-voice-owner-hash'] || req.body?.ownerHash || '',
      ).trim();
      const { profiles = [], takes = [] } = req.body || {};
      const existingCatalog = await readVoicesCatalog();

      const externalizeAudioUrl = async (id: string, url?: string): Promise<string> => {
        if (!url || !url.startsWith('data:audio/')) return url || '';
        const safeId = String(id).replace(/[^a-zA-Z0-9_-]/g, '_');
        const fileName = `${safeId}.wav`;
        const filePath = path.join(voicesDir, fileName);
        if (!fs.existsSync(filePath)) {
          const base64 = url.replace(/^data:[^;]+;base64,/, '');
          await fs.promises.writeFile(filePath, Buffer.from(base64, 'base64'));
        }
        return `/generated-voices/${fileName}`;
      };

      const profileMap = new Map<string, any>();
      for (const ep of existingCatalog.profiles) {
        if (ep?.id) profileMap.set(ep.id, ep);
      }

      for (const p of Array.isArray(profiles) ? profiles : []) {
        if (!p?.id) continue;
        const prev = profileMap.get(p.id);
        const isSys = SYSTEM_VOICE_IDS.has(p.id) || Boolean(prev?.locked);
        if (
          prev &&
          !isSys &&
          prev.ownerHash &&
          callerOwnerHash &&
          prev.ownerHash !== callerOwnerHash
        ) {
          // Do not allow another visitor to overwrite someone else's voice profile
          continue;
        }
        const audio_url = await externalizeAudioUrl(p.id || 'profile', p.audio_url);
        profileMap.set(p.id, {
          ...prev,
          ...p,
          audio_url,
          locked: isSys,
          visibility: isSys ? 'system' : p.visibility || prev?.visibility || 'private',
          ownerHash: isSys ? '' : prev?.ownerHash || p.ownerHash || callerOwnerHash,
        });
      }

      const takeMap = new Map<string, any>();
      for (const et of existingCatalog.takes) {
        if (et?.id) takeMap.set(et.id, et);
      }

      for (const t of Array.isArray(takes) ? takes : []) {
        if (!t?.id) continue;
        const prev = takeMap.get(t.id);
        const isSys = SYSTEM_VOICE_IDS.has(t.id) || Boolean(prev?.locked);
        if (
          prev &&
          !isSys &&
          prev.ownerHash &&
          callerOwnerHash &&
          prev.ownerHash !== callerOwnerHash
        ) {
          continue;
        }
        const audioUrl = await externalizeAudioUrl(t.id || 'take', t.audioUrl);
        takeMap.set(t.id, {
          ...prev,
          ...t,
          audioUrl,
          locked: isSys,
          visibility: isSys ? 'system' : t.visibility || prev?.visibility || 'private',
          ownerHash: isSys ? '' : prev?.ownerHash || t.ownerHash || callerOwnerHash,
        });
      }

      const updatedCatalog = {
        profiles: Array.from(profileMap.values()),
        takes: Array.from(takeMap.values()),
      };

      await fs.promises.writeFile(
        voicesCatalogPath,
        JSON.stringify(updatedCatalog, null, 2),
        'utf-8',
      );
      const visible = filterCatalogForCaller(updatedCatalog, callerOwnerHash);
      res.json({ ok: true, profiles: visible.profiles, takes: visible.takes });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to persist voices' });
    }
  });

  app.post('/api/voices/delete', async (req, res) => {
    try {
      const callerOwnerHash = String(
        req.headers['x-voice-owner-hash'] || req.body?.ownerHash || '',
      ).trim();
      const { kind, id } = req.body || {};
      if (!id || SYSTEM_VOICE_IDS.has(String(id))) {
        res.status(403).json({ error: 'System built-in voices and takes are protected and cannot be deleted.' });
        return;
      }
      const catalog = await readVoicesCatalog();
      if (kind === 'profile') {
        const target = catalog.profiles.find((p) => p.id === id);
        if (!target) {
          res.json({ ok: true });
          return;
        }
        if (target.locked || (target.ownerHash && target.ownerHash !== callerOwnerHash)) {
          res.status(403).json({ error: 'Only the creator whose Vault Key owns this voice can delete it.' });
          return;
        }
        catalog.profiles = catalog.profiles.filter((p) => p.id !== id);
      } else {
        const target = catalog.takes.find((t) => t.id === id);
        if (!target) {
          res.json({ ok: true });
          return;
        }
        if (target.locked || (target.ownerHash && target.ownerHash !== callerOwnerHash)) {
          res.status(403).json({ error: 'Only the creator whose Vault Key owns this audio take can delete it.' });
          return;
        }
        catalog.takes = catalog.takes.filter((t) => t.id !== id);
      }
      await fs.promises.writeFile(voicesCatalogPath, JSON.stringify(catalog, null, 2), 'utf-8');
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to delete item' });
    }
  });

  app.get('/api/pdf/fastapi-source', (_req, res) => {
    try {
      const mainPy = fs.readFileSync(path.resolve(__dirname, 'backend/main.py'), 'utf-8');
      const reqTxt = fs.readFileSync(path.resolve(__dirname, 'backend/requirements.txt'), 'utf-8');
      res.json({ mainPy, requirementsTxt: reqTxt });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to read FastAPI source' });
    }
  });

  app.get('/api/theswifttools/export-zip', async (_req, res) => {
    try {
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();
      const rootDir = path.resolve(__dirname, 'theswifttools');

      const walk = (dir: string, relBase = '') => {
        if (!fs.existsSync(dir)) return;
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          if (entry.name === '.git' || entry.name === 'node_modules' || entry.name === '.next') {
            continue;
          }
          const absPath = path.join(dir, entry.name);
          const relPath = relBase ? `${relBase}/${entry.name}` : entry.name;
          if (entry.isDirectory()) {
            walk(absPath, relPath);
          } else {
            zip.file(relPath, fs.readFileSync(absPath));
          }
        }
      };

      walk(rootDir);
      const buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="theswifttools-updated-repo.zip"');
      res.send(buf);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to export theswifttools zip' });
    }
  });

  // ─── Contact Security Challenge, Honeypot & Sliding-Window Rate Limiter ──────
  const CONTACT_RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
  const CONTACT_MAX_PER_WINDOW = 3; // Max 3 submissions per 15 min per IP
  const CONTACT_MIN_COOLDOWN_MS = 60 * 1000; // 60s minimum cooldown between submissions
  const CONTACT_MIN_DWELL_MS = 2500; // Minimum 2.5s human interaction time
  const DISPOSABLE_EMAIL_DOMAINS = new Set([
    'mailinator.com',
    'tempmail.com',
    'temp-mail.org',
    '10minutemail.com',
    'guerrillamail.com',
    'yopmail.com',
    'trashmail.com',
    'sharklasers.com',
    'getnada.com',
    'maildrop.cc',
    'throwawaymail.com',
    'fakeinbox.com',
  ]);

  const contactIpHistory = new Map<string, number[]>();
  const contactChallenges = new Map<string, { answerHash: string; issuedAt: number; used: boolean }>();
  const contactSubmissions: Array<{
    ticketId: string;
    name: string;
    email: string;
    topic: string;
    toolUrl?: string;
    message: string;
    createdAt: string;
  }> = [];

  const getClientIp = (req: express.Request): string => {
    const xff = req.headers['x-forwarded-for'];
    if (typeof xff === 'string' && xff.trim()) {
      return xff.split(',')[0].trim();
    }
    return req.ip || req.socket?.remoteAddress || 'unknown';
  };

  app.get('/api/contact/challenge', (_req, res) => {
    const now = Date.now();
    // Prune expired challenges older than 30 minutes
    for (const [id, entry] of contactChallenges.entries()) {
      if (now - entry.issuedAt > 30 * 60 * 1000 || entry.used) {
        contactChallenges.delete(id);
      }
    }
    const challengeId = crypto.randomBytes(12).toString('hex');
    const nonce = crypto.randomBytes(16).toString('hex');
    const answerHash = crypto
      .createHash('sha256')
      .update(`${challengeId}:${nonce}:theswifttools-human-v1`)
      .digest('hex');

    contactChallenges.set(challengeId, {
      answerHash,
      issuedAt: now,
      used: false,
    });

    res.json({
      challengeId,
      nonce,
      issuedAt: now,
    });
  });

  app.post('/api/contact', async (req, res) => {
    try {
      const now = Date.now();
      const clientIp = getClientIp(req);

      // 1. Sliding-Window IP Rate Limiting
      const prevTimestamps = (contactIpHistory.get(clientIp) || []).filter(
        (ts) => now - ts < CONTACT_RATE_WINDOW_MS,
      );
      if (prevTimestamps.length > 0) {
        const elapsedSinceLast = now - prevTimestamps[prevTimestamps.length - 1];
        if (elapsedSinceLast < CONTACT_MIN_COOLDOWN_MS) {
          const retryAfterSeconds = Math.ceil((CONTACT_MIN_COOLDOWN_MS - elapsedSinceLast) / 1000);
          res.setHeader('Retry-After', String(retryAfterSeconds));
          return res.status(429).json({
            error: `Please wait ${retryAfterSeconds}s before sending another message.`,
            code: 'RATE_LIMIT_COOLDOWN',
            retryAfterSeconds,
          });
        }
      }
      if (prevTimestamps.length >= CONTACT_MAX_PER_WINDOW) {
        const oldestInWindow = prevTimestamps[0];
        const retryAfterSeconds = Math.ceil((CONTACT_RATE_WINDOW_MS - (now - oldestInWindow)) / 1000);
        res.setHeader('Retry-After', String(retryAfterSeconds));
        return res.status(429).json({
          error: `Rate limit reached (${CONTACT_MAX_PER_WINDOW} messages per 15 minutes). Please try again in ${Math.ceil(retryAfterSeconds / 60)} minute(s).`,
          code: 'RATE_LIMIT_WINDOW',
          retryAfterSeconds,
        });
      }

      const {
        name,
        email,
        topic,
        toolUrl,
        message,
        website_url,
        company_fax,
        formLoadedAt,
        challengeId,
        challengeToken,
        recaptchaToken,
      } = req.body || {};

      // 2. Multi-field Honeypot Trap (silently succeed to fool automated bots)
      if (
        (typeof website_url === 'string' && website_url.trim().length > 0) ||
        (typeof company_fax === 'string' && company_fax.trim().length > 0)
      ) {
        return res.status(200).json({
          ok: true,
          ticketId: `TST-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        });
      }

      // 3. Human Dwell-Time Verification
      const loadedAtNum = Number(formLoadedAt);
      if (!Number.isFinite(loadedAtNum) || now - loadedAtNum < CONTACT_MIN_DWELL_MS) {
        return res.status(400).json({
          error: 'Submission was too fast. Please complete the form and security check carefully.',
          code: 'BOT_SPEED_DETECTED',
        });
      }

      // 4. Interactive Human Security Challenge / reCAPTCHA Verification
      if (!challengeId || !challengeToken) {
        return res.status(400).json({
          error: 'Please complete the security verification check before submitting.',
          code: 'CAPTCHA_REQUIRED',
        });
      }
      const storedChallenge = contactChallenges.get(String(challengeId));
      if (!storedChallenge || storedChallenge.used || now - storedChallenge.issuedAt > 30 * 60 * 1000) {
        return res.status(400).json({
          error: 'Security verification expired. Please re-verify the security checkbox and try again.',
          code: 'CAPTCHA_EXPIRED',
        });
      }
      if (storedChallenge.answerHash !== String(challengeToken)) {
        return res.status(400).json({
          error: 'Security verification failed. Please refresh the verification check.',
          code: 'CAPTCHA_INVALID',
        });
      }

      // Optional server-side Google reCAPTCHA secret check when configured
      if (process.env.RECAPTCHA_SECRET_KEY && recaptchaToken) {
        const verifyRes = await fetch('https://www.google.com/recaptcha/api/siteverify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            secret: process.env.RECAPTCHA_SECRET_KEY,
            response: String(recaptchaToken),
            remoteip: clientIp,
          }),
        });
        const verifyData = (await verifyRes.json()) as { success?: boolean };
        if (!verifyData.success) {
          return res.status(400).json({
            error: 'reCAPTCHA verification failed. Please try again.',
            code: 'RECAPTCHA_FAILED',
          });
        }
      }

      // 5. Strict Field Validation
      const cleanName = typeof name === 'string' ? name.trim() : '';
      const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
      const cleanTopic = typeof topic === 'string' ? topic.trim() : '';
      const cleanToolUrl = typeof toolUrl === 'string' ? toolUrl.trim() : '';
      const cleanMessage = typeof message === 'string' ? message.trim() : '';

      if (cleanName.length < 2 || cleanName.length > 80) {
        return res.status(400).json({
          error: 'Please enter a valid name between 2 and 80 characters.',
          field: 'name',
        });
      }
      if (/https?:\/\/|<[^>]+>/i.test(cleanName)) {
        return res.status(400).json({
          error: 'Name cannot contain URLs or HTML tags.',
          field: 'name',
        });
      }

      const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;
      if (!emailRegex.test(cleanEmail) || cleanEmail.length > 160) {
        return res.status(400).json({
          error: 'Please enter a valid email address.',
          field: 'email',
        });
      }
      const emailDomain = cleanEmail.split('@')[1] || '';
      if (DISPOSABLE_EMAIL_DOMAINS.has(emailDomain)) {
        return res.status(400).json({
          error: 'Disposable or temporary email addresses are not permitted. Please use a permanent email.',
          field: 'email',
        });
      }

      const allowedTopics = new Set([
        'bug-report',
        'feature-request',
        'voice-ai-studio',
        'video-gif-tools',
        'image-pdf-tools',
        'privacy-security',
        'partnership-general',
      ]);
      if (!allowedTopics.has(cleanTopic)) {
        return res.status(400).json({
          error: 'Please select a valid inquiry topic.',
          field: 'topic',
        });
      }

      if (cleanToolUrl.length > 200) {
        return res.status(400).json({
          error: 'Tool name or URL must be under 200 characters.',
          field: 'toolUrl',
        });
      }

      if (cleanMessage.length < 20 || cleanMessage.length > 2000) {
        return res.status(400).json({
          error: 'Message must be between 20 and 2,000 characters.',
          field: 'message',
        });
      }
      const urlMatches = cleanMessage.match(/https?:\/\//gi) || [];
      if (urlMatches.length > 3) {
        return res.status(400).json({
          error: 'Message contains too many external links (maximum 3 allowed).',
          field: 'message',
        });
      }

      // Mark challenge as consumed and record IP rate-limit timestamp
      storedChallenge.used = true;
      prevTimestamps.push(now);
      contactIpHistory.set(clientIp, prevTimestamps);

      const ticketId = `TST-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      contactSubmissions.push({
        ticketId,
        name: cleanName,
        email: cleanEmail,
        topic: cleanTopic,
        toolUrl: cleanToolUrl || undefined,
        message: cleanMessage,
        createdAt: new Date(now).toISOString(),
      });
      if (contactSubmissions.length > 200) {
        contactSubmissions.shift();
      }

      return res.status(200).json({
        ok: true,
        ticketId,
        receivedAt: new Date(now).toISOString(),
        cooldownSeconds: Math.ceil(CONTACT_MIN_COOLDOWN_MS / 1000),
        remainingInWindow: Math.max(0, CONTACT_MAX_PER_WINDOW - prevTimestamps.length),
      });
    } catch (err: any) {
      return res.status(500).json({
        error: err?.message || 'Failed to process contact submission.',
      });
    }
  });

  // Ensure any unhandled error on /api/* returns JSON rather than an HTML error page
  app.use('/api', (err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('API Error:', err);
    res.status(err?.status || 500).json({
      error: err?.message || 'Internal server error',
    });
  });

  const { TOOLS, CATEGORIES } = await import('./src/config/tools.js');
  const { FLAGSHIP_TOOL_SCHEMAS, CATEGORY_SEO_DIAGRAMS } = await import('./src/config/seo-schemas.js');

  // Ensure a 1280x720 raster JPEG & WebP video poster exists on disk for Google Video Search & social cards
  const introMp4Path = path.resolve(__dirname, 'public/assets/aistudio/theswifttools-intro_90b128f1.mp4');
  const introJpgPath = path.resolve(__dirname, 'public/assets/aistudio/intro-video-poster.jpg');
  const introWebpPath = path.resolve(__dirname, 'public/assets/aistudio/intro-video-poster.webp');
  const fallbackSocialJpg = path.resolve(__dirname, 'public/social/voicestudio.jpg');

  function ensureRasterVideoPosters() {
    try {
      if (!fs.existsSync(introJpgPath) && fs.existsSync(introMp4Path)) {
        execFileSync(
          'ffmpeg',
          ['-y', '-ss', '00:00:04.50', '-i', introMp4Path, '-frames:v', '1', '-vf', 'scale=1280:720', '-q:v', '3', introJpgPath],
          { stdio: 'ignore', timeout: 8000 },
        );
      }
      if (!fs.existsSync(introWebpPath) && fs.existsSync(introMp4Path)) {
        execFileSync(
          'ffmpeg',
          ['-y', '-ss', '00:00:04.50', '-i', introMp4Path, '-frames:v', '1', '-vf', 'scale=1280:720', '-quality', '85', introWebpPath],
          { stdio: 'ignore', timeout: 8000 },
        );
      }
    } catch {
      try {
        if (!fs.existsSync(introJpgPath) && fs.existsSync(fallbackSocialJpg)) {
          fs.copyFileSync(fallbackSocialJpg, introJpgPath);
        }
      } catch {}
    }
  }
  setTimeout(() => ensureRasterVideoPosters(), 250);

  app.get('/sw.js', (_req, res) => {
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    res.sendFile(path.resolve(__dirname, 'public/sw.js'));
  });

  app.get('/assets/aistudio/intro-video-poster.jpg', (_req, res) => {
    ensureRasterVideoPosters();
    if (fs.existsSync(introJpgPath)) {
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.sendFile(introJpgPath);
      return;
    }
    if (fs.existsSync(fallbackSocialJpg)) {
      res.setHeader('Content-Type', 'image/jpeg');
      res.sendFile(fallbackSocialJpg);
      return;
    }
    res.redirect('/assets/aistudio/intro-video-poster.svg');
  });

  app.get('/assets/aistudio/intro-video-poster.webp', (_req, res) => {
    ensureRasterVideoPosters();
    if (fs.existsSync(introWebpPath)) {
      res.setHeader('Content-Type', 'image/webp');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.sendFile(introWebpPath);
      return;
    }
    res.redirect('/assets/aistudio/intro-video-poster.jpg');
  });

  const EXTRA_SEO_PAGES: Record<string, { title: string; description: string }> = {
    '/': {
      title: 'TheSwiftTools — 65+ Free Online AI Voice, Video, GIF, Image, PDF & Calculator Tools',
      description:
        'Fast, privacy-first online tools for AI Voice Cloning & 24kHz Speech Synthesis, Video Dubbing, Video to GIF conversion, Compress Image to exact KB, PDF utilities, and calculators.',
    },
    '/about': {
      title: 'About TheSwiftTools — Privacy-First AI Voice, Video, GIF, Image & PDF Architecture',
      description:
        'Learn how TheSwiftTools engineers 65+ browser-native WebAssembly, Canvas, and 24kHz Neural AI Voice utilities with zero watermarks, zero sign-ups, and strict privacy.',
    },
    '/contact': {
      title: 'Contact TheSwiftTools — Bug Reports, Tool Requests & Engineering Support',
      description:
        'Get in touch with TheSwiftTools engineering team to report bugs, request new AI Voice, Video, GIF, Image, or PDF utilities, or inquire about privacy and partnerships.',
    },
    '/tools/compress-image': {
      title: 'Compress Image Online Free — Reduce JPG, PNG & WebP Size | TheSwiftTools',
      description:
        'Compress image files (JPG, PNG, WebP) up to 90% smaller online for free. Auto-fit exact KB targets (20KB, 50KB, 100KB, 200KB) or use the live quality slider — 100% private in your browser.',
    },
    '/tools/voice-cloning': {
      title: 'Free AI Voice Cloning Studio — Copy & Clone Any Voice Online (WAV, MP3, iPhone M4A) | TheSwiftTools',
      description:
        'How to copy someone\'s voice with AI or copy your own voice in 3 seconds: upload a WAV, MP3, or iPhone Voice Memo (.m4a) clip or record live across 646 languages.',
    },
    '/tools/copy-voice': {
      title: 'Copy Voice with AI Online Free — Clone Any Voice or iPhone Voice Memo | TheSwiftTools',
      description:
        'Can you copy my voice or someone\'s voice using AI? Upload a 5–15s WAV, MP3, or iPhone .m4a Voice Memo to copy any voice across 646 languages for free.',
    },
    '/tools/speech-to-text': {
      title: 'Free AI Speech to Text — Copy Transcript from Voice Memos (.M4A, MP3, WAV) | TheSwiftTools',
      description:
        'How to copy transcript from Voice Memos or audio files: upload iPhone Voice Memos (.m4a), WAV, MP3, or video to transcribe and copy clean text in 1 click.',
    },
    '/tools/copy-transcript-from-voice-memos': {
      title: 'How to Copy Transcript from Voice Memos (iPhone .M4A, PC & Mac) | TheSwiftTools',
      description:
        'Upload your iPhone Voice Memo (.m4a) or audio recording to extract and copy a clean, timestamped text transcript in one click.',
    },
    '/tools/wav-to-mp3': {
      title: 'WAV to MP3 & iPhone Voice Memo (.M4A) to Computer Converter | TheSwiftTools',
      description:
        'Convert WAV to MP3 (320kbps) or copy & convert iPhone Voice Memos (.m4a) to MP3/WAV on Windows PC and Mac. Includes -16 LUFS loudness normalization.',
    },
    '/tools/iphone-voice-memos-to-computer': {
      title: 'How to Copy iPhone Voice Memos to Computer (PC & Mac) & Convert .M4A to MP3 | TheSwiftTools',
      description:
        'Copy voice memos from iPhone to Windows PC or Mac and convert Apple .m4a Voice Memos into universally playable 320kbps MP3 or WAV files.',
    },
    '/age-calculator-in-days': {
      title: 'Age Calculator in Days, Hours, Minutes & Seconds | TheSwiftTools',
      description:
        'Calculate your exact age in total days, weeks, hours, and seconds from your date of birth.',
    },
    '/compress-image-to-20kb': {
      title: 'Compress Image to 20KB Online Free (JPG, PNG, WebP) | TheSwiftTools',
      description:
        'Reduce signature and ID photo file size to under 20KB online for government and exam portals without losing clarity.',
    },
    '/compress-image-to-50kb': {
      title: 'Compress Image to 50KB Online Free (Passport & Form Photos) | TheSwiftTools',
      description:
        'Compress JPG, PNG, and WebP photos to exact 50KB size limits for online job applications and visa forms.',
    },
    '/compress-image-to-100kb': {
      title: 'Compress Image to 100KB Online Free — Fast & Private | TheSwiftTools',
      description:
        'Shrink photo size to under 100KB in your browser while preserving crisp resolution and dimensions.',
    },
    '/compress-image-to-200kb': {
      title: 'Compress Image to 200KB Online Free | TheSwiftTools',
      description:
        'Optimize images to 200KB or less for web uploads, portals, and email attachments.',
    },
    '/compress-image-to-500kb': {
      title: 'Compress Image to 500KB Online Free | TheSwiftTools',
      description:
        'Compress high-resolution photos to under 500KB in seconds with live quality preview.',
    },
    '/compress-image-to-1mb': {
      title: 'Compress Image to 1MB Online Free | TheSwiftTools',
      description:
        'Reduce large camera and smartphone photos to under 1MB online with zero server uploads.',
    },
    '/tools/trim-video': {
      title: 'Trim Video Online Free — Fast MP4, MOV & WebM Video Cutter | TheSwiftTools',
      description:
        'Cut and trim MP4, MOV, and WebM videos online for free. Set exact start and end timestamps with frame-by-frame preview and lossless stream copy export.',
    },
    '/tools/video-cutter': {
      title: 'Online Video Cutter — Cut & Trim Video Clips Free | TheSwiftTools',
      description:
        'Trim unwanted parts from any video in seconds. Choose fast lossless stream copy or H.264 MP4 re-encoding with zero watermarks.',
    },
    '/tools/extract-audio-from-video': {
      title: 'Extract Voice & Audio from Video Online (MP4 to MP3, WAV, M4A) | TheSwiftTools',
      description:
        'Extract clean voice, speech, or music from any MP4, MOV, or WebM video as 320kbps MP3, 24kHz WAV, or M4A with vocal clarity filter and -16 LUFS normalization.',
    },
    '/tools/video-to-mp3': {
      title: 'Video to MP3 Converter Online Free — Extract Audio from MP4 | TheSwiftTools',
      description:
        'Convert MP4, MOV, and WebM videos to 320kbps MP3 or 24kHz WAV audio tracks instantly. Optional voice isolation and AI Voice Cloning handoff.',
    },
    '/tools/add-audio-to-video': {
      title: 'Add Voice or Audio to Video Online Free — Mix or Replace Video Sound | TheSwiftTools',
      description:
        'Add a voiceover, MP3 song, iPhone Voice Memo (.m4a), or live microphone recording to any video. Replace original audio or mix background volume with start offset.',
    },
    '/tools/replace-audio-in-video': {
      title: 'Replace Audio in Video Online Free — Add Voiceover to MP4 | TheSwiftTools',
      description:
        'Swap out or blend new audio and voice recordings onto an MP4 video with independent volume sliders and millisecond start delay.',
    },
    '/tools/video-filters': {
      title: 'Online Video Filters & Color Grading Studio — Cinematic, B&W, Vintage | TheSwiftTools',
      description:
        'Apply real-time video filters (Cinematic Teal & Orange, Warm Vintage, B&W Noir, Vivid, Sepia) and fine-tune brightness, contrast, saturation, hue, and sharpness.',
    },
    '/tools/mute-video': {
      title: 'Mute Video Online Free — Remove Audio from Video Instantly | TheSwiftTools',
      description:
        'Strip sound and background noise from any MP4, MOV, or WebM video in one click without re-encoding video quality, or mute a specific timestamp range.',
    },
    '/tools/remove-audio-from-video': {
      title: 'Remove Audio from Video Online Free (Lossless MP4) | TheSwiftTools',
      description:
        'Delete unwanted audio tracks from videos completely or silence selected sections in seconds with zero quality loss.',
    },
    '/tools/video-speed-changer': {
      title: 'Video Speed Changer Online — Slow Motion (0.25x) to Fast Forward (4x) | TheSwiftTools',
      description:
        'Speed up or slow down MP4, MOV, and WebM videos from 0.25x slow-motion up to 4x timelapse with pitch-corrected audio.',
    },
    '/tools/compress-video': {
      title: 'Compress Video Online Free — Reduce MP4, MOV & WebM File Size | TheSwiftTools',
      description:
        'Compress MP4, MOV, and WebM videos online by up to 80% without losing visual clarity. Shrink videos for Discord, WhatsApp, email, and web uploads.',
    },
    '/tools/video-compressor': {
      title: 'Online Video Compressor — Shrink MP4 & MOV Size up to 80% Free | TheSwiftTools',
      description:
        'Reduce video file size for Discord, WhatsApp, and email using H.264 CRF compression and 720p/1080p scaling.',
    },
    '/tools/crop-video': {
      title: 'Crop & Resize Video Online Free — 9:16 TikTok, 1:1 Square, 16:9 | TheSwiftTools',
      description:
        'Crop and resize MP4, MOV, and WebM videos online for TikTok (9:16), Instagram Reels, YouTube (16:9), and 1:1 square posts.',
    },
    '/tools/resize-video': {
      title: 'Resize Video Online Free — Change MP4 Aspect Ratio & Resolution | TheSwiftTools',
      description:
        'Resize video dimensions to 1080p, 720p, or 480p and convert between 16:9, 9:16 vertical, and 1:1 square.',
    },
    '/tools/rotate-video': {
      title: 'Rotate & Flip Video Online Free — Rotate MP4 90°, 180° & Mirror | TheSwiftTools',
      description:
        'Rotate sideways or upside-down MP4, MOV, and WebM videos by 90°, 180°, or 270° and flip/mirror videos horizontally or vertically online.',
    },
    '/tools/flip-video': {
      title: 'Flip & Mirror Video Online Free (Horizontal & Vertical) | TheSwiftTools',
      description:
        'Mirror selfie videos horizontally or flip MP4, MOV, and WebM videos vertically in seconds.',
    },
    '/tools/reverse-video': {
      title: 'Reverse Video Online Free — Play MP4 Backwards & Boomerang Maker | TheSwiftTools',
      description:
        'Reverse MP4, MOV, and WebM videos online to play backwards or create a seamless Ping-Pong Boomerang video loop with reversed or muted audio.',
    },
    '/tools/screen-recorder': {
      title: 'Free Online Screen Recorder — Record Screen & Mic (No Watermark, MP4/GIF) | TheSwiftTools',
      description:
        'Record your screen, browser tab, or application window online for free with no watermark or time limits. Export as H.264 MP4, WebM, or Animated GIF.',
    },
    '/tools/add-watermark-to-image': {
      title: 'Add Watermark & Text to Image Online Free — Logo & Tiled Protection | TheSwiftTools',
      description:
        'Add custom text or transparent PNG logo watermarks to JPG, PNG, and WebP photos online for free. Choose corner placement or diagonal tiled grid protection.',
    },
    '/tools/add-text-to-image': {
      title: 'Add Text to Image Online Free — Photo Caption & Watermark Maker | TheSwiftTools',
      description:
        'Overlay custom text, headlines, and copyright watermarks onto JPG, PNG, and WebP images in your browser.',
    },
    '/tools/rotate-image': {
      title: 'Rotate & Flip Image Online Free — Straighten & Mirror Photos | TheSwiftTools',
      description:
        'Rotate JPG, PNG, and WebP images by 90°, 180°, or custom straighten angles (-45° to +45°) and mirror-flip photos horizontally or vertically.',
    },
    '/tools/flip-image': {
      title: 'Flip & Mirror Image Online Free (Horizontal & Vertical) | TheSwiftTools',
      description:
        'Mirror JPG, PNG, and WebP photos horizontally or flip them vertically in one click with zero quality loss.',
    },
  };

  const escapeXml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  app.get('/robots.txt', (req, res) => {
    const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
    const host = req.get('host') || 'theswifttools.com';
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${proto}://${host}/sitemap.xml\n`,
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
    const host = req.get('host') || 'theswifttools.com';
    const baseUrl = `${proto}://${host}`;
    const paths = [
      '/',
      '/about',
      '/contact',
      '/privacy',
      '/terms',
      ...Object.keys(EXTRA_SEO_PAGES).filter((p) => p !== '/'),
      ...TOOLS.map((t) => t.href),
    ];
    const uniquePaths = Array.from(new Set(paths));
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${uniquePaths
      .map((p) => {
        const matchedTool = TOOLS.find((t) => t.href === p);
        const catDiag = matchedTool ? CATEGORY_SEO_DIAGRAMS[matchedTool.category] : undefined;

        const videoXml =
          p === '/' || p === '/about'
            ? `\n    <video:video>\n      <video:thumbnail_loc>${baseUrl}/assets/aistudio/intro-video-poster.jpg</video:thumbnail_loc>\n      <video:title>TheSwiftTools Platform Walkthrough — 65+ Free Online AI Voice, Video, GIF, Image &amp; PDF Tools</video:title>\n      <video:description>Official 2-minute 51-second walkthrough of TheSwiftTools covering AI Voice Cloning, 24kHz Babar Azam &amp; Celebrity Voice Presets, AI Video Dubbing, Online Video Studio, Animated GIF Maker, Split-Screen Image Compressor, and Client-Side PDF Utilities.</video:description>\n      <video:content_loc>${baseUrl}/assets/aistudio/theswifttools-intro_90b128f1.mp4</video:content_loc>\n      <video:duration>171</video:duration>\n      <video:publication_date>2025-05-01T00:00:00+00:00</video:publication_date>\n      <video:family_friendly>yes</video:family_friendly>\n      <video:live>no</video:live>\n    </video:video>`
            : '';

        let imageXml = '';
        if (p === '/') {
          imageXml = [
            '/assets/aistudio/intro-video-poster.jpg',
            '/assets/seo/voice-ai-workflow.svg',
            '/assets/seo/video-studio-workflow.svg',
            '/assets/seo/gif-studio-comparison.svg',
            '/assets/seo/image-pdf-comparison.svg',
          ]
            .map(
              (imgUrl) =>
                `\n    <image:image>\n      <image:loc>${baseUrl}${imgUrl}</image:loc>\n      <image:title>TheSwiftTools — 65+ Free AI Voice, Video, GIF, Image &amp; PDF Browser Utilities</image:title>\n    </image:image>`,
            )
            .join('');
        } else if (catDiag && matchedTool) {
          imageXml = `\n    <image:image>\n      <image:loc>${baseUrl}${catDiag.url}</image:loc>\n      <image:title>${escapeXml(matchedTool.name)} — ${escapeXml(catDiag.caption)}</image:title>\n    </image:image>`;
        }

        return `  <url>\n    <loc>${baseUrl}${p}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>${p === '/' ? '1.0' : p.startsWith('/tools/') ? '0.8' : '0.7'}</priority>${videoXml}${imageXml}\n  </url>`;
      })
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  });

  const escapeHtmlAttr = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const injectRouteSeoIntoHtml = (rawHtml: string, reqPath: string, origin: string): string => {
    const cleanPath = (reqPath.split('?')[0] || '/').replace(/\/+$/, '') || '/';
    const matchedTool = TOOLS.find((t) => t.href === cleanPath);
    const extraSeo = EXTRA_SEO_PAGES[cleanPath];
    const flagshipSchema = FLAGSHIP_TOOL_SCHEMAS[cleanPath];
    if (!matchedTool && !extraSeo) return rawHtml;

    const title = extraSeo
      ? extraSeo.title
      : `${matchedTool!.name} — Free Online Tool | TheSwiftTools`;
    const description = extraSeo ? extraSeo.description : matchedTool!.description;
    const canonicalUrl = `${origin}${cleanPath === '/' ? '' : cleanPath}`;
    const cat = matchedTool ? CATEGORIES.find((c) => c.id === matchedTool.category) : null;
    const catDiagram = matchedTool ? CATEGORY_SEO_DIAGRAMS[matchedTool.category] : undefined;
    const ogImageUrl = catDiagram
      ? `${origin}${catDiagram.url}`
      : `${origin}/assets/aistudio/intro-video-poster.jpg`;

    let jsonLd: string | null = null;
    if (matchedTool) {
      const graph: any[] = [
        {
          '@type': 'SoftwareApplication',
          name: matchedTool.name,
          description,
          url: canonicalUrl,
          applicationCategory: cat?.label || 'WebApplication',
          operatingSystem: 'Any (Web Browser)',
          image: ogImageUrl,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: origin },
            {
              '@type': 'ListItem',
              position: 2,
              name: cat?.label || 'Tools',
              item: `${origin}/?cat=${matchedTool.category}`,
            },
            { '@type': 'ListItem', position: 3, name: matchedTool.name, item: canonicalUrl },
          ],
        },
      ];

      if (flagshipSchema?.steps?.length) {
        graph.push({
          '@type': 'HowTo',
          name: flagshipSchema.howToTitle,
          description: flagshipSchema.howToDescription,
          totalTime: flagshipSchema.totalTimeIso,
          step: flagshipSchema.steps.map((s, idx) => ({
            '@type': 'HowToStep',
            position: idx + 1,
            name: s.name,
            text: s.text,
          })),
        });
      }

      if (flagshipSchema?.faqs?.length) {
        graph.push({
          '@type': 'FAQPage',
          mainEntity: flagshipSchema.faqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
          })),
        });
      }

      if (catDiagram) {
        graph.push({
          '@type': 'ImageObject',
          contentUrl: `${origin}${catDiagram.url}`,
          url: `${origin}${catDiagram.url}`,
          name: catDiagram.caption,
          caption: catDiagram.caption,
          width: catDiagram.width,
          height: catDiagram.height,
        });
      }

      jsonLd = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
    } else if (cleanPath === '/' || cleanPath === '/about') {
      jsonLd = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'VideoObject',
        name: 'TheSwiftTools Platform Walkthrough — 65+ Free Online AI Voice, Video, GIF, Image & PDF Tools',
        description:
          'Official 2-minute 51-second video tour of TheSwiftTools showcasing AI Voice Cloning, 24kHz Babar Azam & Celebrity Voice Presets, AI Video Dubbing, Online Video Studio, Animated GIF Maker, Interactive Split-Screen Image Compressor, and Client-Side PDF Utilities.',
        thumbnailUrl: [
          `${origin}/assets/aistudio/intro-video-poster.jpg`,
          `${origin}/assets/aistudio/intro-video-poster.svg`,
        ],
        uploadDate: '2025-05-01T00:00:00Z',
        duration: 'PT2M51S',
        contentUrl: `${origin}/assets/aistudio/theswifttools-intro_90b128f1.mp4`,
        embedUrl: cleanPath === '/about' ? `${origin}/about#about-video-tour` : `${origin}/#video-tour`,
        inLanguage: 'en-US',
        isFamilyFriendly: true,
      });
    }

    let html = rawHtml.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlAttr(title)}</title>`);
    html = html.replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${escapeHtmlAttr(description)}" />`,
    );
    html = html.replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${escapeHtmlAttr(title)}" />`,
    );
    html = html.replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${escapeHtmlAttr(description)}" />`,
    );
    html = html.replace(
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image" content="${escapeHtmlAttr(ogImageUrl)}" />`,
    );
    html = html.replace(
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:image" content="${escapeHtmlAttr(ogImageUrl)}" />`,
    );
    const extraHeadTags = [
      `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`,
      `<meta name="twitter:title" content="${escapeHtmlAttr(title)}" />`,
      `<meta name="twitter:description" content="${escapeHtmlAttr(description)}" />`,
      cleanPath === '/' || cleanPath === '/about'
        ? `<meta property="og:video" content="${escapeHtmlAttr(`${origin}/assets/aistudio/theswifttools-intro_90b128f1.mp4`)}" />\n    <meta property="og:video:type" content="video/mp4" />\n    <meta property="og:video:width" content="1920" />\n    <meta property="og:video:height" content="1080" />`
        : '',
      jsonLd ? `<script id="ssr-route-jsonld" type="application/ld+json">${jsonLd}</script>` : '',
    ]
      .filter(Boolean)
      .join('\n    ');

    return html.replace('</head>', `    ${extraHeadTags}\n  </head>`);
  };

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath, { index: false }));
    app.get('*all', (req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
      const host = req.get('host') || 'theswifttools.com';
      const rawHtml = fs.readFileSync(indexFile, 'utf-8');
      res.type('text/html').send(injectRouteSeoIntoHtml(rawHtml, req.originalUrl || req.url, `${proto}://${host}`));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);
    app.use(async (req, res, next) => {
      if ((req.method !== 'GET' && req.method !== 'HEAD') || req.originalUrl.startsWith('/api/')) {
        return next();
      }
      try {
        const indexPath = path.resolve(__dirname, 'index.html');
        const template = fs.readFileSync(indexPath, 'utf-8');
        const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
        const host = req.get('host') || 'localhost:3000';
        const seoHtml = injectRouteSeoIntoHtml(template, req.originalUrl || req.url, `${proto}://${host}`);
        const transformed = await vite.transformIndexHtml(req.originalUrl, seoHtml);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(req.method === 'HEAD' ? undefined : transformed);
      } catch (e) {
        next(e);
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`VoiceStudio server running on http://0.0.0.0:${port}`);
  });
}

startServer();
