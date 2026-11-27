const VAULT_STORAGE_KEY = 'voicestudio.vault_key.v1';
const HIDDEN_IDS_STORAGE_KEY = 'voicestudio.hidden_public_ids.v1';

export const SYSTEM_PROFILE_IDS = new Set<string>([
  'clone_babar_azam',
  'demo_clone',
  'feat_urdu_narrator',
  'feat_librarian',
  'feat_anchor',
  'feat_podcaster',
  'feat_crusty',
]);

export const SYSTEM_TAKE_IDS = new Set<string>([
  'take_babar_clean_slice',
  'take_babar_orig_ref',
  'take_demo_1',
  'take_demo_2',
]);

function randomHexSegment(len: number): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const bytes = new Uint8Array(len);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < len; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

export function generateVaultKey(): string {
  return `VST-${randomHexSegment(4)}-${randomHexSegment(4)}-${randomHexSegment(4)}`;
}

export function normalizeVaultKey(raw: string): string {
  const cleaned = String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (cleaned.startsWith('VST') && cleaned.length >= 11) {
    const body = cleaned.slice(3, 15);
    const p1 = body.slice(0, 4);
    const p2 = body.slice(4, 8);
    const p3 = body.slice(8, 12);
    return ['VST', p1, p2, p3].filter(Boolean).join('-');
  }
  if (cleaned.length >= 8) {
    const p1 = cleaned.slice(0, 4);
    const p2 = cleaned.slice(4, 8);
    const p3 = cleaned.slice(8, 12);
    return ['VST', p1, p2, p3].filter(Boolean).join('-');
  }
  return '';
}

export function getOrCreateVaultKey(): string {
  if (typeof window === 'undefined') {
    return 'VST-LOCAL-SSR0-0000';
  }
  try {
    const existing = window.localStorage.getItem(VAULT_STORAGE_KEY);
    if (existing && normalizeVaultKey(existing).length >= 12) {
      return normalizeVaultKey(existing);
    }
    const created = generateVaultKey();
    window.localStorage.setItem(VAULT_STORAGE_KEY, created);
    return created;
  } catch {
    return 'VST-TEMP-0000-0000';
  }
}

export function saveVaultKey(newKey: string): string {
  const normalized = normalizeVaultKey(newKey);
  if (!normalized || normalized.length < 12) {
    throw new Error('Invalid Vault Key format. Expected format like VST-XXXX-XXXX-XXXX.');
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(VAULT_STORAGE_KEY, normalized);
    } catch {}
  }
  return normalized;
}

/**
 * Deterministic 64-character hex digest computed synchronously so it works identically
 * in browser and Node.js without async WebCrypto latency.
 */
export function computeDeterministicHexHash(input: string, salt = 'tst-voice-vault-v1'): string {
  const str = `${salt}:${input}`;
  const seeds = [
    0x811c9dc5, 0x01000193, 0x9e3779b9, 0x85ebca6b,
    0xc2b2ae35, 0x27d4eb2f, 0x165667b1, 0xd3a2646c,
  ];
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    for (let s = 0; s < seeds.length; s++) {
      let h = seeds[s] ^ (code + s * 31 + i * 17);
      h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
      h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
      seeds[s] = (h ^ (h >>> 16)) >>> 0;
    }
  }
  return seeds.map((n) => n.toString(16).padStart(8, '0')).join('');
}

export function computeOwnerHash(vaultKey: string): string {
  const norm = normalizeVaultKey(vaultKey) || vaultKey;
  return computeDeterministicHexHash(norm, 'tst-owner-hash-v1');
}

export function computeVaultWorkspaceId(vaultKey: string): string {
  const norm = normalizeVaultKey(vaultKey) || vaultKey;
  const hash = computeDeterministicHexHash(norm, 'tst-private-workspace-v1').slice(0, 24);
  return `vault_${hash}`;
}

export function computeOwnerBadge(vaultKey: string): string {
  const norm = normalizeVaultKey(vaultKey) || vaultKey;
  const hash = computeDeterministicHexHash(norm, 'tst-public-badge-v1').slice(0, 4).toUpperCase();
  return `Creator #${hash}`;
}

export function isSystemVoiceProfile(
  profileOrId:
    | string
    | { id?: string; locked?: boolean; visibility?: string }
    | null
    | undefined,
): boolean {
  if (!profileOrId) return false;
  if (typeof profileOrId === 'string') {
    const id = profileOrId;
    return (
      SYSTEM_PROFILE_IDS.has(id) ||
      id.startsWith('feat_') ||
      id === 'demo_clone' ||
      id === 'clone_babar_azam'
    );
  }
  const id = String(profileOrId.id || '');
  return (
    SYSTEM_PROFILE_IDS.has(id) ||
    profileOrId.locked === true ||
    profileOrId.visibility === 'system' ||
    id.startsWith('feat_') ||
    id === 'demo_clone' ||
    id === 'clone_babar_azam'
  );
}

export function isSystemVoiceTake(
  takeOrId:
    | string
    | { id?: string; locked?: boolean; visibility?: string }
    | null
    | undefined,
): boolean {
  if (!takeOrId) return false;
  if (typeof takeOrId === 'string') {
    const id = takeOrId;
    return (
      SYSTEM_TAKE_IDS.has(id) ||
      id.startsWith('take_demo_') ||
      id.startsWith('take_babar_')
    );
  }
  const id = String(takeOrId.id || '');
  return (
    SYSTEM_TAKE_IDS.has(id) ||
    takeOrId.locked === true ||
    takeOrId.visibility === 'system' ||
    id.startsWith('take_demo_') ||
    id.startsWith('take_babar_')
  );
}

export function isOwnedByVault(
  item: { id?: string; ownerHash?: string; locked?: boolean; visibility?: string } | null | undefined,
  currentOwnerHash: string,
): boolean {
  if (!item) return false;
  if (isSystemVoiceProfile(item) || isSystemVoiceTake(item)) {
    return false;
  }
  if (!item.ownerHash) {
    // Legacy locally created item with no ownerHash yet -> belongs to current browser if not system
    return true;
  }
  return item.ownerHash === currentOwnerHash;
}

export function loadHiddenPublicIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(HIDDEN_IDS_STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

export function saveHiddenPublicIds(ids: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HIDDEN_IDS_STORAGE_KEY, JSON.stringify(Array.from(ids)));
  } catch {}
}
