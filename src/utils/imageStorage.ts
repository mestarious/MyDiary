import { openCacheDatabase } from './indexedDb';
import type { JournalEntry } from '../types';

// Photos live in IndexedDB, not localStorage: localStorage holds ~5 MB and a
// handful of photos used to fill it, after which every save failed.
// An entry's `images` holds refs like "idb:<key>". Old entries may still hold
// "data:image/..." URLs until moveImagesToDb() converts them.
const DB_NAME = 'MyDiaryImageDB';
const STORE   = 'images';
export const IMAGE_DB_NAME = DB_NAME;
export const IMG_PREFIX = 'idb:';

export const isImageRef = (s: string) => s.startsWith(IMG_PREFIX);
export const newImageKey = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

function openDB() { return openCacheDatabase(DB_NAME, [STORE]); }

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror    = () => reject(tx.error);
    tx.onabort    = () => reject(tx.error ?? new Error('IDB transaction aborted'));
  });
}

/** Saves a photo and returns the ref to keep in the entry. */
export async function saveImage(blob: Blob, key = newImageKey()): Promise<string> {
  const buffer = await blob.arrayBuffer(); // Android WebView stores ArrayBuffers more reliably than Blobs
  const db = await openDB();
  const tx = db.transaction(STORE, 'readwrite');
  tx.objectStore(STORE).put({ buffer, type: blob.type || 'image/jpeg' }, key);
  await done(tx);
  return IMG_PREFIX + key;
}

export async function getImageBlob(ref: string): Promise<Blob | null> {
  if (!isImageRef(ref)) return null;
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(ref.slice(IMG_PREFIX.length));
    req.onsuccess = () => {
      const v = req.result;
      resolve(v?.buffer instanceof ArrayBuffer ? new Blob([v.buffer], { type: v.type || 'image/jpeg' }) : null);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteImage(ref: string): Promise<void> {
  if (!isImageRef(ref)) return;
  const db = await openDB();
  const tx = db.transaction(STORE, 'readwrite');
  tx.objectStore(STORE).delete(ref.slice(IMG_PREFIX.length));
  await done(tx);
}

export const dataUrlToBlob = async (url: string) => (await fetch(url)).blob();

export const blobToDataUrl = (b: Blob) => new Promise<string>((resolve, reject) => {
  const fr = new FileReader();
  fr.onload = () => resolve(fr.result as string);
  fr.onerror = () => reject(fr.error);
  fr.readAsDataURL(b);
});

/**
 * Moves inline data-URL photos into IndexedDB and returns entries holding refs.
 * A photo whose save fails stays inline, so nothing is ever dropped.
 * Returns the same array when nothing needed moving.
 */
export async function moveImagesToDb(
  entries: JournalEntry[],
  save: (blob: Blob) => Promise<string> = saveImage,
): Promise<JournalEntry[]> {
  let changed = false;
  const out: JournalEntry[] = [];
  for (const e of entries) {
    if (!e.images?.some(s => s.startsWith('data:'))) { out.push(e); continue; }
    const images: string[] = [];
    for (const src of e.images) {
      if (!src.startsWith('data:')) { images.push(src); continue; }
      try { images.push(await save(await dataUrlToBlob(src))); changed = true; }
      catch { images.push(src); }
    }
    out.push({ ...e, images });
  }
  return changed ? out : entries;
}
