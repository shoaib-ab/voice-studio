import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  initializeFirestore,
  query,
  setDoc,
  where,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { GenerationTake, VoiceProfile } from './types/voicestudio';
import {
  computeOwnerBadge,
  computeOwnerHash,
  computeVaultWorkspaceId,
  getOrCreateVaultKey,
  isOwnedByVault,
  isSystemVoiceProfile,
  isSystemVoiceTake,
} from './utils/voiceVault';

const app = initializeApp(firebaseConfig);

function createFirestoreInstance(): Firestore {
  try {
    return initializeFirestore(
      app,
      {
        experimentalAutoDetectLongPolling: true,
        ...({ useFetchStreams: false } as Record<string, unknown>),
      },
      firebaseConfig.firestoreDatabaseId,
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestoreInstance();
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

function isBenignAbortError(error: unknown): boolean {
  if (!error) return false;
  if (error instanceof Error) {
    if (error.name === 'AbortError') return true;
    const msg = error.message || '';
    if (msg.includes('signal is aborted') || msg.includes('The user aborted a request')) {
      return true;
    }
  }
  const str = String(error);
  return str.includes('AbortError') || str.includes('signal is aborted');
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
) {
  if (isBenignAbortError(error)) {
    return;
  }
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
    if (isBenignAbortError(error)) return;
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

export async function fetchPersistedVoicesFromFirestore(vaultKey?: string): Promise<{
  profiles: VoiceProfile[];
  takes: GenerationTake[];
}> {
  const activeKey = vaultKey || getOrCreateVaultKey();
  const privateWorkspaceId = computeVaultWorkspaceId(activeKey);
  const profilesMap = new Map<string, VoiceProfile>();
  const takesMap = new Map<string, GenerationTake>();

  const workspacesToQuery = [WORKSPACE_ID, privateWorkspaceId];

  for (const wsId of workspacesToQuery) {
    try {
      const profSnap = await getDocs(
        query(collection(db, 'voiceProfiles'), where('workspaceId', '==', wsId)),
      );
      profSnap.forEach((docSnap) => {
        const d = docSnap.data();
        const isSys = isSystemVoiceProfile({ id: d.id, locked: d.locked, visibility: d.visibility });
        profilesMap.set(d.id, {
          id: d.id,
          name: d.name,
          kind: d.kind === 'design' ? 'design' : 'clone',
          language: d.language,
          instruct: d.instruct || '',
          ref_text: d.ref_text || '',
          audio_url: d.audio_url || '',
          starred: Boolean(d.starred),
          locked: isSys || Boolean(d.locked),
          visibility: isSys
            ? 'system'
            : d.visibility || (wsId.startsWith('vault_') ? 'private' : 'public'),
          ownerHash: d.ownerHash || '',
          ownerBadge: isSys ? 'Built-in Studio' : d.ownerBadge || 'Community',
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
        query(collection(db, 'voiceTakes'), where('workspaceId', '==', wsId)),
      );
      takeSnap.forEach((docSnap) => {
        const d = docSnap.data();
        const isSys = isSystemVoiceTake({ id: d.id, locked: d.locked, visibility: d.visibility });
        takesMap.set(d.id, {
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
          locked: isSys || Boolean(d.locked),
          visibility: isSys
            ? 'system'
            : d.visibility || (wsId.startsWith('vault_') ? 'private' : 'public'),
          ownerHash: d.ownerHash || '',
          ownerBadge: isSys ? 'Built-in Studio' : d.ownerBadge || 'Community',
          createdAt: d.createdAt || new Date().toISOString(),
          peaks: [],
        });
      });
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.LIST, 'voiceTakes');
      } catch {}
    }
  }

  return {
    profiles: Array.from(profilesMap.values()),
    takes: Array.from(takesMap.values()),
  };
}

export async function upsertVoiceProfileInFirestore(
  profile: VoiceProfile,
  vaultKey?: string,
): Promise<void> {
  const activeKey = vaultKey || getOrCreateVaultKey();
  const callerOwnerHash = computeOwnerHash(activeKey);
  const isSys = isSystemVoiceProfile(profile);

  if (!isSys && profile.ownerHash && profile.ownerHash !== callerOwnerHash) {
    // Prevent non-owner from overwriting another user's voice profile
    return;
  }

  const docId = sanitizeId(profile.id);
  const visibility: 'private' | 'public' | 'system' = isSys
    ? 'system'
    : profile.visibility === 'public'
      ? 'public'
      : 'private';
  const targetWorkspaceId =
    visibility === 'private' ? computeVaultWorkspaceId(activeKey) : WORKSPACE_ID;

  const audioUrl =
    profile.audio_url && profile.audio_url.length <= 800000 ? profile.audio_url : '';
  const payload = {
    id: docId,
    workspaceId: targetWorkspaceId,
    name: String(profile.name || 'Custom Voice').slice(0, 200),
    kind: ['clone', 'design', 'preset'].includes(profile.kind) ? profile.kind : 'clone',
    language: String(profile.language || 'Urdu').slice(0, 80),
    engine: 'omnivoice',
    instruct: String(profile.instruct || '').slice(0, 1000),
    ref_text: String(profile.ref_text || '').slice(0, 4000),
    audio_url: audioUrl,
    starred: Boolean(profile.starred),
    locked: isSys || Boolean(profile.locked),
    visibility,
    ownerHash: isSys ? '' : profile.ownerHash || callerOwnerHash,
    ownerBadge: isSys
      ? 'Built-in Studio'
      : String(profile.ownerBadge || computeOwnerBadge(activeKey)).slice(0, 64),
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

export async function removeVoiceProfileFromFirestore(
  profileOrId: VoiceProfile | string,
  vaultKey?: string,
): Promise<boolean> {
  const activeKey = vaultKey || getOrCreateVaultKey();
  const callerOwnerHash = computeOwnerHash(activeKey);
  const profileObj = typeof profileOrId === 'string' ? { id: profileOrId } : profileOrId;

  if (isSystemVoiceProfile(profileObj)) {
    return false;
  }
  if (!isOwnedByVault(profileObj, callerOwnerHash)) {
    return false;
  }

  const docId = sanitizeId(profileObj.id);
  try {
    // If the profile was shared publicly in default-studio, move it into the owner's private vault first
    // (satisfying firestore.rules ownerHash check) before deleting.
    if (typeof profileOrId !== 'string' && profileOrId.visibility === 'public') {
      await upsertVoiceProfileInFirestore({ ...profileOrId, visibility: 'private' }, activeKey);
    }
    await deleteDoc(doc(db, 'voiceProfiles', docId));
    return true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, `voiceProfiles/${docId}`);
    } catch {}
    return false;
  }
}

export async function upsertVoiceTakeInFirestore(
  take: GenerationTake,
  vaultKey?: string,
): Promise<void> {
  if (!take.audioUrl || take.audioUrl.startsWith('blob:')) return;
  const activeKey = vaultKey || getOrCreateVaultKey();
  const callerOwnerHash = computeOwnerHash(activeKey);
  const isSys = isSystemVoiceTake(take);

  if (!isSys && take.ownerHash && take.ownerHash !== callerOwnerHash) {
    return;
  }

  const docId = sanitizeId(take.id);
  const safeAudioUrl = take.audioUrl.length <= 800000 ? take.audioUrl : '';
  if (!safeAudioUrl) return;

  const visibility: 'private' | 'public' | 'system' = isSys
    ? 'system'
    : take.visibility === 'public'
      ? 'public'
      : 'private';
  const targetWorkspaceId =
    visibility === 'private' ? computeVaultWorkspaceId(activeKey) : WORKSPACE_ID;

  const payload = {
    id: docId,
    workspaceId: targetWorkspaceId,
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
    locked: isSys || Boolean(take.locked),
    visibility,
    ownerHash: isSys ? '' : take.ownerHash || callerOwnerHash,
    ownerBadge: isSys
      ? 'Built-in Studio'
      : String(take.ownerBadge || computeOwnerBadge(activeKey)).slice(0, 64),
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

export async function removeVoiceTakeFromFirestore(
  takeOrId: GenerationTake | string,
  vaultKey?: string,
): Promise<boolean> {
  const activeKey = vaultKey || getOrCreateVaultKey();
  const callerOwnerHash = computeOwnerHash(activeKey);
  const takeObj = typeof takeOrId === 'string' ? { id: takeOrId } : takeOrId;

  if (isSystemVoiceTake(takeObj)) {
    return false;
  }
  if (!isOwnedByVault(takeObj, callerOwnerHash)) {
    return false;
  }

  const docId = sanitizeId(takeObj.id);
  try {
    if (typeof takeOrId !== 'string' && takeOrId.visibility === 'public') {
      await upsertVoiceTakeInFirestore({ ...takeOrId, visibility: 'private' }, activeKey);
    }
    await deleteDoc(doc(db, 'voiceTakes', docId));
    return true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, `voiceTakes/${docId}`);
    } catch {}
    return false;
  }
}
