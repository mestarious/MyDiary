import type { AppState } from './types';
import { defaultState } from './state/defaultState';
import { IMG_PREFIX } from './utils/imageStorage';
import { checkWriting, type Writing } from './planner/planner';

// PIN data never goes into a backup file and is never taken from one: the
// file isn't locked, and a 4-digit PIN can be worked out from its hash.
const PIN_FIELDS = ['pin', 'pinHash', 'pinSalt', 'recovery'] as const;

const withoutPin = <T extends object>(o: T): T => {
  const c: any = { ...o };
  for (const k of PIN_FIELDS) delete c[k];
  return c;
};

/** voiceNotes: voice id -> data URL. images: image key (ref without "idb:") -> data URL. planners: "design/page" -> what is written on it. */
export function buildBackup(state: AppState, voiceNotes: Record<string, string>, images: Record<string, string>, planners: Record<string, Writing>) {
  return { ...withoutPin(state), voiceNotes, images, planners };
}

export type ParsedBackup = { data: Partial<AppState> & Pick<AppState, 'journalEntries'>; voice: Record<string, string>; images: Record<string, string>; planners: Record<string, Writing> };

/** Throws on anything that isn't a MyDiary backup. */
export function parseBackup(text: string): ParsedBackup {
  const raw = JSON.parse(text);
  const entriesOk = raw && Array.isArray(raw.journalEntries) && raw.journalEntries.every((x: any) =>
    x && typeof x.id === 'number' && typeof x.createdAt === 'string' && typeof x.body === 'string' && Array.isArray(x.tags)
    && (x.images === undefined || (Array.isArray(x.images) && x.images.every((s: any) => typeof s === 'string'))));
  const voice = raw?.voiceNotes ?? {};
  const voiceOk = typeof voice === 'object' && Object.entries(voice).every(([k, v]) => /^\d+$/.test(k) && typeof v === 'string' && v.startsWith('data:audio/'));
  const images = raw?.images ?? {};
  const imagesOk = typeof images === 'object' && !Array.isArray(images)
    && Object.entries(images).every(([k, v]) => /^[\w-]+$/.test(k) && typeof v === 'string' && v.startsWith('data:image/'));
  if (!entriesOk || !voiceOk || !imagesOk) throw new Error('invalid backup');
  const { voiceNotes: _v, images: _i, planners: written, ...rest } = raw;
  const planners = checkWriting(written);
  return {
    data: { ...withoutPin({ ...defaultState, ...rest }), theme: rest.theme === 'light' ? 'light' : 'dark' },
    voice, images, planners,
  };
}

/** Image keys an entry list refers to (refs without the "idb:" prefix). */
export const imageKeys = (state: Pick<AppState, 'journalEntries'>) =>
  [...new Set(state.journalEntries.flatMap(e => e.images ?? []).filter(s => s.startsWith(IMG_PREFIX)).map(s => s.slice(IMG_PREFIX.length)))];
