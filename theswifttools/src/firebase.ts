import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { GenerationTake, VoiceProfile } from './types/voicestudio';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const WORKSPACE_ID = 'default-studio';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

function sanitizeId(rawId: string): string {
  return String(rawId || 'item')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 120);
}

export async function fetchPersistedVoicesFromFirestore(): Promise<{
  profiles: VoiceProfile[];
  takes: GenerationTake[];
}> {
  const profiles: VoiceProfile[] = [];
  const takes: GenerationTake[] = [];

  try {
    const profSnap = await getDocs(
      query(collection(db, 'voiceProfiles'), where('workspaceId', '==', WORKSPACE_ID)),
    );
    profSnap.forEach((docSnap) => {
      const d = docSnap.data();
      profiles.push({
        id: d.id,
        name: d.name,
        kind: d.kind,
        language: d.language,
        instruct: d.instruct || '',
        ref_text: d.ref_text || '',
        audio_url: d.audio_url || '',
        starred: Boolean(d.starred),
        created_at: d.created_at || new Date().toISOString(),
      });
    });
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.LIST, 'voiceProfiles');
    } catch {}
  }

  try {
    const takeSnap = await getDocs(
      query(collection(db, 'voiceTakes'), where('workspaceId', '==', WORKSPACE_ID)),
    );
    takeSnap.forEach((docSnap) => {
      const d = docSnap.data();
      takes.push({
        id: d.id,
        title: d.title,
        text: d.text,
        voiceId: d.voiceId,
        voiceName: d.voiceName,
        kind: d.kind,
        language: d.language,
        engine: d.engine,
        instruct: d.instruct || '',
        speed: Number(d.speed) || 1.0,
        steps: 16,
        guidance: 2.2,
        seed: 42,
        watermarked: false,
        durationSec: Number(d.durationSec) || 5.0,
        audioUrl: d.audioUrl || '',
        starred: Boolean(d.starred),
        createdAt: d.createdAt || new Date().toISOString(),
        peaks: [],
      });
    });
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.LIST, 'voiceTakes');
    } catch {}
  }

  return { profiles, takes };
}

export async function upsertVoiceProfileInFirestore(profile: VoiceProfile): Promise<void> {
  const docId = sanitizeId(profile.id);
  const audioUrl =
    profile.audio_url && profile.audio_url.length <= 800000 ? profile.audio_url : '';
  const payload = {
    id: docId,
    workspaceId: WORKSPACE_ID,
    name: String(profile.name || 'Custom Voice').slice(0, 200),
    kind: ['clone', 'design', 'preset'].includes(profile.kind) ? profile.kind : 'clone',
    language: String(profile.language || 'Urdu').slice(0, 80),
    engine: 'omnivoice',
    instruct: String(profile.instruct || '').slice(0, 1000),
    ref_text: String(profile.ref_text || '').slice(0, 4000),
    audio_url: audioUrl,
    starred: Boolean(profile.starred),
    created_at: String(profile.created_at || new Date().toISOString()).slice(0, 64),
  };
  try {
    await setDoc(doc(db, 'voiceProfiles', docId), payload);
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, `voiceProfiles/${docId}`);
    } catch {}
  }
}

export async function removeVoiceProfileFromFirestore(profileId: string): Promise<void> {
  const docId = sanitizeId(profileId);
  try {
    await deleteDoc(doc(db, 'voiceProfiles', docId));
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, `voiceProfiles/${docId}`);
    } catch {}
  }
}

export async function upsertVoiceTakeInFirestore(take: GenerationTake): Promise<void> {
  if (!take.audioUrl || take.audioUrl.startsWith('blob:')) return;
  const docId = sanitizeId(take.id);
  // Keep payload within Firestore 1MB document limit (800KB max for audioUrl)
  const safeAudioUrl = take.audioUrl.length <= 800000 ? take.audioUrl : '';
  if (!safeAudioUrl) return;

  const payload = {
    id: docId,
    workspaceId: WORKSPACE_ID,
    title: String(take.title || 'Generated Voice Take').slice(0, 300),
    text: String(take.text || '').slice(0, 8000),
    voiceId: String(take.voiceId || 'clone_babar_azam').slice(0, 128),
    voiceName: String(take.voiceName || 'Babar Azam').slice(0, 200),
    kind: ['clone', 'design', 'preset', 'dub'].includes(take.kind) ? take.kind : 'clone',
    language: String(take.language || 'Urdu').slice(0, 80),
    engine: String(take.engine || 'omnivoice').slice(0, 120),
    instruct: String(take.instruct || '').slice(0, 1000),
    speed: Number(take.speed) || 1.0,
    durationSec: Number(take.durationSec) || 5.0,
    audioUrl: safeAudioUrl,
    starred: Boolean(take.starred),
    createdAt: String(take.createdAt || new Date().toISOString()).slice(0, 64),
  };

  try {
    await setDoc(doc(db, 'voiceTakes', docId), payload);
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, `voiceTakes/${docId}`);
    } catch {}
  }
}

export async function removeVoiceTakeFromFirestore(takeId: string): Promise<void> {
  const docId = sanitizeId(takeId);
  try {
    await deleteDoc(doc(db, 'voiceTakes', docId));
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, `voiceTakes/${docId}`);
    } catch {}
  }
}
