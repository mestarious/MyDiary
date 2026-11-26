const connections = new Map<string, Promise<IDBDatabase>>();

export function openCacheDatabase(name: string, stores: readonly string[], version = 1): Promise<IDBDatabase> {
  const key = `${name}:${version}`;
  const existing = connections.get(key);
  if (existing) return existing;
  const pending: Promise<IDBDatabase> = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(name, version);
    let blocked = false;
    request.onblocked = () => {
      blocked = true;
      reject(new Error('Offline storage is busy in another app window. Please reopen this screen.'));
    };
    request.onupgradeneeded = () => {
      for (const store of stores) {
        if (!request.result.objectStoreNames.contains(store)) request.result.createObjectStore(store);
      }
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      // An old tab can release its connection after we already rejected.
      // Do not leak that late handle or cache a rejected open forever.
      if (blocked) { db.close(); return; }
      const invalidate = () => { if (connections.get(key) === pending) connections.delete(key); };
      db.onversionchange = () => { invalidate(); db.close(); };
      db.onclose = invalidate;
      resolve(db);
    };
  });
  connections.set(key, pending);
  void pending.catch(() => { if (connections.get(key) === pending) connections.delete(key); });
  return pending;
}
