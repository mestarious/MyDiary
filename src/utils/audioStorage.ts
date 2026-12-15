import { openCacheDatabase } from './indexedDb';
const DB_NAME = 'D360AudioDB';
const STORE   = 'audio';
const DB_VER  = 1;

function openDB(): Promise<IDBDatabase> {
  return openCacheDatabase(DB_NAME, [STORE]);
}

function txPromise(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror    = () => reject(tx.error);
    tx.onabort    = () => reject(tx.error ?? new Error('IDB transaction aborted'));
  });
}

export async function saveAudio(id: number, blob: Blob): Promise<void> {
  // Convert to ArrayBuffer first — Android WebView handles it far more reliably than raw Blob
  const buffer = await blob.arrayBuffer();
  const db = await openDB();
  const tx  = db.transaction(STORE, 'readwrite');
  tx.objectStore(STORE).put({ buffer, type: blob.type }, id);
  return txPromise(tx);
}

export async function getAudioBlob(id: number): Promise<Blob | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(id);
    req.onsuccess = () => {
      const val = req.result;
      if (val instanceof Blob) resolve(val);
      else if (val?.buffer instanceof ArrayBuffer) resolve(new Blob([val.buffer], { type: val.type || 'audio/webm' }));
      else resolve(null);
    };
    req.onerror = () => reject(req.error);
  });
}

/** Returns a revocable object URL, or null if not found. Caller must revoke when done. */
export async function getAudioUrl(id: number): Promise<string | null> {
  const blob = await getAudioBlob(id);
  return blob ? URL.createObjectURL(blob) : null;
}

export async function deleteAudio(id: number): Promise<void> {
  const db = await openDB();
  const tx  = db.transaction(STORE, 'readwrite');
  tx.objectStore(STORE).delete(id);
  return txPromise(tx);
}
