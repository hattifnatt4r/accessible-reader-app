export type StoreName = 'cache' | 'outbox' | 'media';

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (!dbPromise) {
    dbPromise = new Promise(resolve => {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      const req = indexedDB.open('eazyread-offline', 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        db.createObjectStore('cache');
        db.createObjectStore('outbox', { keyPath: 'id', autoIncrement: true });
        db.createObjectStore('media');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    });
  }
  return dbPromise;
}

async function run<T>(store: StoreName, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T | undefined> {
  const db = await openDb();
  if (!db) return undefined;
  return new Promise(resolve => {
    try {
      const req = fn(db.transaction(store, mode).objectStore(store));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  });
}

export const idbGet = <T>(store: StoreName, key: IDBValidKey) =>
  run<T>(store, 'readonly', s => s.get(key));

export const idbGetAll = <T>(store: StoreName) =>
  run<T[]>(store, 'readonly', s => s.getAll());

export const idbPut = (store: StoreName, value: any, key?: IDBValidKey) =>
  run<IDBValidKey>(store, 'readwrite', s => key === undefined ? s.put(value) : s.put(value, key));

export const idbDelete = (store: StoreName, key: IDBValidKey) =>
  run(store, 'readwrite', s => s.delete(key));

export const idbClear = (store: StoreName) =>
  run(store, 'readwrite', s => s.clear());
