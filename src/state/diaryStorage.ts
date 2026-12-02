import type { AppState } from '../types';
import { openCacheDatabase } from '../utils/indexedDb';
import { defaultState } from './defaultState';

const DATABASE = 'D360AudioDB';
const STORE = 'diary';
const LEGACY_AUDIO = 'audio';
const LEGACY_STATE = 'mydiary_state';
const BACKUP_FORMAT = 'mydiary-backup';
const ITERATIONS = 600_000;

type Snapshot = { version: 1; kind: 'plain'; state: AppState } | {
  version: 1; kind: 'encrypted'; salt: string; iv: string; data: string;
};

export type SavedDiary = { revision: number; snapshot: Snapshot };
export type DiaryKey = { key: CryptoKey; salt: string };
export const MIN_PASSPHRASE_LENGTH = 12;

const encode = new TextEncoder();
const decode = new TextDecoder();

function toBase64(bytes: Uint8Array): string {
  const chunks: string[] = [];
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + 8192)));
  }
  return btoa(chunks.join(''));
}

function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(value), c => c.charCodeAt(0));
}

export async function createDiaryKey(passphrase: string, salt = toBase64(crypto.getRandomValues(new Uint8Array(16)))): Promise<DiaryKey> {
  if (!crypto.subtle) throw new Error('Open MyDiary over HTTPS to use passphrase protection.');
  const material = await crypto.subtle.importKey('raw', encode.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: fromBase64(salt), iterations: ITERATIONS, hash: 'SHA-256' },
    material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
  );
  return { key, salt };
}

export async function makeSnapshot(state: AppState, protection?: DiaryKey): Promise<Snapshot> {
  if (!protection) return { version: 1, kind: 'plain', state };
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, protection.key, encode.encode(JSON.stringify(state)));
  return { version: 1, kind: 'encrypted', salt: protection.salt, iv: toBase64(iv), data: toBase64(new Uint8Array(data)) };
}

export async function openSnapshot(snapshot: Snapshot, passphrase: string) {
  if (snapshot.kind === 'plain') return { state: validateState(snapshot.state), protection: undefined };
  if (!crypto.subtle) throw new Error('Open MyDiary over HTTPS to unlock this diary.');
  try {
    const protection = await createDiaryKey(passphrase, snapshot.salt);
    const bytes = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: fromBase64(snapshot.iv) }, protection.key, fromBase64(snapshot.data),
    );
    return { state: validateState(JSON.parse(decode.decode(bytes))), protection };
  } catch {
    throw new Error('Could not unlock this diary. Check the passphrase and try again.');
  }
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function strings(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(item => typeof item === 'string');
}

function validDate(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

function validateState(value: unknown): AppState {
  if (!object(value) || (value.theme !== 'light' && value.theme !== 'dark') ||
    (value.name !== undefined && typeof value.name !== 'string') ||
    !strings(value.journalFolders) || !Array.isArray(value.journalEntries) ||
    !Array.isArray(value.todos) || !Array.isArray(value.todoLists)) {
    throw new Error('This file contains invalid diary data.');
  }
  const ids = new Set<number>();
  for (const entry of value.journalEntries) {
    if (!object(entry) || typeof entry.id !== 'number' || !Number.isFinite(entry.id) || ids.has(entry.id) ||
      typeof entry.title !== 'string' || typeof entry.body !== 'string' || !strings(entry.tags) ||
      typeof entry.wordCount !== 'number' || !validDate(entry.createdAt) || !validDate(entry.updatedAt) ||
      (entry.images !== undefined && (!strings(entry.images) ||
        !entry.images.every(image => /^data:image\/(?:jpeg|png|webp);base64,/.test(image)))) ||
      (entry.voiceNote !== undefined && (!object(entry.voiceNote) || !validAudioType(entry.voiceNote.type) ||
        typeof entry.voiceNote.data !== 'string' || !/^[A-Za-z0-9+/]*={0,2}$/.test(entry.voiceNote.data) ||
        entry.voiceNote.data.length % 4 !== 0))) {
      throw new Error('This file contains an invalid diary entry.');
    }
    ids.add(entry.id);
  }
  if (value.todos.some(todo => !object(todo) || typeof todo.text !== 'string' || typeof todo.id !== 'number') ||
    value.todoLists.some(list => !object(list) || typeof list.id !== 'string' || typeof list.name !== 'string')) {
    throw new Error('This file contains invalid tasks.');
  }
  if (value.reminderTime !== undefined &&
    (typeof value.reminderTime !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value.reminderTime))) {
    throw new Error('This file contains an invalid reminder time.');
  }
  const { pin: _legacyPin, ...state } = value;
  return state as unknown as AppState;
}

function openDatabase() {
  return openCacheDatabase(DATABASE, [LEGACY_AUDIO, STORE], 2);
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function readDiary(): Promise<SavedDiary | undefined> {
  const db = await openDatabase();
  return requestResult(db.transaction(STORE).objectStore(STORE).get('current'));
}

export async function writeDiary(snapshot: Snapshot, expectedRevision: number, migration = false): Promise<SavedDiary> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(migration ? [STORE, LEGACY_AUDIO] : STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const record = { revision: expectedRevision + 1, snapshot };
    let conflict = false;
    tx.oncomplete = () => resolve(record);
    tx.onabort = () => reject(conflict
      ? new Error('Another tab saved a newer version. Copy any unsaved text, then reload this tab.')
      : new Error('The diary could not be saved. Check your available browser storage and try again.'));
    const request = store.get('current');
    request.onsuccess = () => {
      if ((request.result?.revision ?? 0) !== expectedRevision) {
        conflict = true;
        tx.abort();
        return;
      }
      try {
        store.put(record, 'current');
        if (migration) tx.objectStore(LEGACY_AUDIO).clear();
      } catch {
        tx.abort();
      }
    };
  });
}

export type LegacyDiary = { state: AppState; pin?: string };

export function readLegacyDiary(): LegacyDiary {
  const raw = localStorage.getItem(LEGACY_STATE);
  if (!raw) return { state: defaultState };
  const parsed = JSON.parse(raw);
  if (!object(parsed)) throw new Error('The existing diary could not be read.');
  return {
    state: validateState({ ...defaultState, ...parsed }),
    pin: typeof parsed.pin === 'string' && parsed.pin ? parsed.pin : undefined,
  };
}

export function removeLegacyState() {
  localStorage.removeItem(LEGACY_STATE);
}

export async function migrateDiary(state: AppState, protection?: DiaryKey) {
  const db = await openDatabase();
  const journalEntries = await Promise.all(state.journalEntries.map(async entry => {
    if (entry.voiceNoteId == null) return entry;
    const { voiceNoteId, ...rest } = entry;
    const audio = await requestResult(db.transaction(LEGACY_AUDIO).objectStore(LEGACY_AUDIO).get(voiceNoteId));
    if (audio instanceof Blob) return { ...rest, voiceNote: await encodeVoiceNote(audio) };
    if (audio?.buffer instanceof ArrayBuffer) {
      return { ...rest, voiceNote: await encodeVoiceNote(new Blob([audio.buffer], { type: audio.type })) };
    }
    return rest;
  }));
  const migrated = { ...state, journalEntries };
  const saved = await writeDiary(await makeSnapshot(migrated, protection), 0, true);
  removeLegacyState();
  return { state: migrated, saved, protection };
}

function validAudioType(value: unknown): value is string {
  return typeof value === 'string' && /^audio\/[\w.+-]+(?:;[\w=., +"-]+)?$/i.test(value);
}

export async function encodeVoiceNote(blob: Blob) {
  return {
    data: toBase64(new Uint8Array(await blob.arrayBuffer())),
    type: validAudioType(blob.type) ? blob.type : 'audio/webm',
  };
}

export function voiceNoteBlob(note: NonNullable<AppState['journalEntries'][number]['voiceNote']>): Blob {
  return new Blob([fromBase64(note.data)], { type: note.type });
}

export function downloadBackup(snapshot: Snapshot) {
  const blob = new Blob([JSON.stringify({ format: BACKUP_FORMAT, snapshot })], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `MyDiary-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function readBackup(file: File): Promise<Snapshot> {
  const parsed: unknown = await file.text().then(text => JSON.parse(text)).catch(() => null);
  if (!object(parsed) || parsed.format !== BACKUP_FORMAT || !object(parsed.snapshot) || parsed.snapshot.version !== 1) {
    throw new Error('Choose a valid MyDiary backup file.');
  }
  const snapshot = parsed.snapshot;
  if (snapshot.kind === 'plain') return { version: 1, kind: 'plain', state: validateState(snapshot.state) };
  if (snapshot.kind === 'encrypted' && typeof snapshot.salt === 'string' && typeof snapshot.iv === 'string' &&
    typeof snapshot.data === 'string' && snapshot.salt.length === 24 && snapshot.iv.length === 16) {
    return { version: 1, kind: 'encrypted', salt: snapshot.salt, iv: snapshot.iv, data: snapshot.data };
  }
  throw new Error('Choose a valid MyDiary backup file.');
}
