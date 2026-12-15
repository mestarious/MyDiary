import type { AppState } from './types';

export const RECOVERY_QUESTIONS = [
  'Your favourite food?',
  'Your favourite colour?',
  'Your favourite movie?',
  'Your favourite book?',
  'Your favourite animal?',
  'Your favourite place to visit?',
  'Your favourite song?',
  'Your favourite childhood game?',
  'Your favourite teacher\'s name?',
  'Your favourite sport or team?',
];

export type RecoveryItem = { q: string; hash: string };

const toHex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export const normalizeAnswer = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
export const newSalt = () => toHex(crypto.getRandomValues(new Uint8Array(16)));

// PBKDF2 makes each guess slow; a 4-digit PIN is still guessable by someone with the device's storage.
export async function hashSecret(salt: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(value), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 150_000, hash: 'SHA-256' }, key, 256);
  return toHex(bits);
}

export const hasPin = (s: AppState) => !!(s.pinHash || s.pin);

export async function checkPin(s: AppState, pin: string): Promise<boolean> {
  if (s.pinHash && s.pinSalt) return (await hashSecret(s.pinSalt, pin)) === s.pinHash;
  return !!s.pin && pin === s.pin; // legacy plain PIN, migrated on next launch
}

export async function pinFields(pin: string, salt: string): Promise<Partial<AppState>> {
  return { pin: undefined, pinSalt: salt, pinHash: await hashSecret(salt, pin) };
}

export async function hashRecovery(salt: string, items: { q: string; answer: string }[]): Promise<RecoveryItem[]> {
  return Promise.all(items.map(async it => ({ q: it.q, hash: await hashSecret(salt, 'recovery:' + normalizeAnswer(it.answer)) })));
}

export async function checkRecovery(s: AppState, answers: string[]): Promise<boolean> {
  if (!s.recovery?.length || !s.pinSalt || answers.length !== s.recovery.length) return false;
  const got = await hashRecovery(s.pinSalt, s.recovery.map((r, i) => ({ q: r.q, answer: answers[i] })));
  return got.every((g, i) => g.hash === s.recovery![i].hash);
}

export const clearedPin: Partial<AppState> = { pin: undefined, pinHash: undefined, pinSalt: undefined, recovery: undefined };

export async function wipeAllData() {
  localStorage.clear();
  const dbs = await indexedDB.databases?.().catch(() => []) ?? [];
  await Promise.all(dbs.map(d => d.name && new Promise(r => { const q = indexedDB.deleteDatabase(d.name!); q.onsuccess = q.onerror = q.onblocked = r; })));
  location.reload();
}
