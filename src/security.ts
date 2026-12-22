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

// ── Wrong-guess limit ───────────────────────────────────────────────────
// After 5 wrong PINs (or recovery answers) each further try waits longer:
// 30 s, 1 min, 2 min … up to 1 hour. Kept in its own key so a restart
// doesn't reset it.
const GUARD_KEY = 'mydiary_pin_guard';
const FREE_TRIES = 5;
type Guard = { fails: number; until: number };

function readGuard(): Guard {
  try { const g = JSON.parse(globalThis.localStorage?.getItem(GUARD_KEY) || ''); if (typeof g?.fails === 'number') return g; } catch {}
  return { fails: 0, until: 0 };
}
function writeGuard(g: Guard) { try { globalThis.localStorage?.setItem(GUARD_KEY, JSON.stringify(g)); } catch {} }

/** Milliseconds left before another PIN try is allowed (0 = allowed now). */
export const pinWaitMs = (now = Date.now()) => Math.max(0, readGuard().until - now);

export const waitText = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `Too many wrong tries. Try again in ${s < 60 ? `${s} seconds` : `${Math.ceil(s / 60)} min`}.`;
};

async function guarded(check: () => Promise<boolean>, now = Date.now()): Promise<boolean> {
  if (pinWaitMs(now) > 0) return false;
  if (await check()) { writeGuard({ fails: 0, until: 0 }); return true; }
  const fails = readGuard().fails + 1;
  const wait = fails < FREE_TRIES ? 0 : Math.min(3_600_000, 30_000 * 2 ** (fails - FREE_TRIES));
  writeGuard({ fails, until: now + wait });
  return false;
}

export const checkPinGuarded = (s: AppState, pin: string, now?: number) => guarded(() => checkPin(s, pin), now);
export const checkRecoveryGuarded = (s: AppState, answers: string[], now?: number) => guarded(() => checkRecovery(s, answers), now);

export const clearedPin: Partial<AppState> = { pin: undefined, pinHash: undefined, pinSalt: undefined, recovery: undefined };

// Only this app's keys and databases, in case the diary shares a WebView
// origin with another app.
const LOCAL_KEYS = ['mydiary_state', GUARD_KEY, 'journal_bg', 'journal_stats_open', 'journal_bg_sound'];
const DB_NAMES = ['D360AudioDB', 'MyDiaryImageDB', 'planner'];

export async function wipeAllData() {
  for (const k of LOCAL_KEYS) { try { localStorage.removeItem(k); } catch {} }
  await Promise.all(DB_NAMES.map(name => new Promise(r => { const q = indexedDB.deleteDatabase(name); q.onsuccess = q.onerror = q.onblocked = r; })));
  location.reload();
}
