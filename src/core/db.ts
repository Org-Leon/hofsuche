import { STORE_NAMES } from './types';
import type { BackupPayload, BaseRecord, StoreName, StoreTypeMap } from './types';

export const DEFAULT_DB_NAME = 'haushaltsplaner-db';
export const DB_SCHEMA_VERSION = 3;

type StoreListener = () => void;

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB-Anfrage fehlgeschlagen'));
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB-Transaktion fehlgeschlagen'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB-Transaktion abgebrochen'));
  });
}

export class HaushaltDB {
  private readonly dbName: string;
  private readonly version: number;
  private dbPromise: Promise<IDBDatabase> | null = null;
  private readonly listeners = new Map<StoreName, Set<StoreListener>>();

  constructor(dbName: string = DEFAULT_DB_NAME, version: number = DB_SCHEMA_VERSION) {
    this.dbName = dbName;
    this.version = version;
  }

  private open(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB ist in dieser Umgebung nicht verfügbar.'));
        return;
      }

      const req = indexedDB.open(this.dbName, this.version);

      req.onupgradeneeded = () => {
        const database = req.result;
        for (const storeName of STORE_NAMES) {
          if (!database.objectStoreNames.contains(storeName)) {
            database.createObjectStore(storeName, { keyPath: 'id' });
          }
        }
      };

      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        this.dbPromise = null;
        reject(req.error ?? new Error('Datenbank konnte nicht geöffnet werden.'));
      };
    });

    return this.dbPromise;
  }

  subscribe(store: StoreName, listener: StoreListener): () => void {
    let set = this.listeners.get(store);
    if (!set) {
      set = new Set();
      this.listeners.set(store, set);
    }
    set.add(listener);
    return () => {
      set?.delete(listener);
    };
  }

  private notify(store: StoreName): void {
    const set = this.listeners.get(store);
    if (!set) return;
    for (const listener of set) {
      listener();
    }
  }

  private notifyAll(): void {
    for (const store of STORE_NAMES) {
      this.notify(store);
    }
  }

  async getAll<K extends StoreName>(store: K): Promise<StoreTypeMap[K][]> {
    const database = await this.open();
    const tx = database.transaction(store, 'readonly');
    const result = await requestToPromise(tx.objectStore(store).getAll());
    return result as StoreTypeMap[K][];
  }

  async get<K extends StoreName>(store: K, id: string): Promise<StoreTypeMap[K] | undefined> {
    const database = await this.open();
    const tx = database.transaction(store, 'readonly');
    const result = await requestToPromise(tx.objectStore(store).get(id));
    return result as StoreTypeMap[K] | undefined;
  }

  async put<K extends StoreName>(store: K, item: StoreTypeMap[K]): Promise<void> {
    const database = await this.open();
    const tx = database.transaction(store, 'readwrite');
    tx.objectStore(store).put(item);
    await transactionDone(tx);
    this.notify(store);
  }

  async putMany<K extends StoreName>(store: K, items: StoreTypeMap[K][]): Promise<void> {
    if (items.length === 0) return;
    const database = await this.open();
    const tx = database.transaction(store, 'readwrite');
    const objectStore = tx.objectStore(store);
    for (const item of items) {
      objectStore.put(item);
    }
    await transactionDone(tx);
    this.notify(store);
  }

  async delete(store: StoreName, id: string): Promise<void> {
    const database = await this.open();
    const tx = database.transaction(store, 'readwrite');
    tx.objectStore(store).delete(id);
    await transactionDone(tx);
    this.notify(store);
  }

  async clear(store: StoreName): Promise<void> {
    const database = await this.open();
    const tx = database.transaction(store, 'readwrite');
    tx.objectStore(store).clear();
    await transactionDone(tx);
    this.notify(store);
  }

  async clearAll(): Promise<void> {
    const database = await this.open();
    const tx = database.transaction([...STORE_NAMES], 'readwrite');
    for (const store of STORE_NAMES) {
      tx.objectStore(store).clear();
    }
    await transactionDone(tx);
    this.notifyAll();
  }

  async exportAll(): Promise<BackupPayload> {
    const stores: Partial<Record<StoreName, BaseRecord[]>> = {};
    for (const store of STORE_NAMES) {
      stores[store] = await this.getAll(store);
    }
    return {
      app: 'haushaltsplaner',
      schemaVersion: this.version,
      exportedAt: new Date().toISOString(),
      stores,
    };
  }

  async importAll(payload: BackupPayload, mode: 'replace' | 'merge' = 'replace'): Promise<number> {
    const database = await this.open();
    const tx = database.transaction([...STORE_NAMES], 'readwrite');
    let importedCount = 0;

    for (const store of STORE_NAMES) {
      const objectStore = tx.objectStore(store);
      if (mode === 'replace') {
        objectStore.clear();
      }
      const records = payload.stores[store];
      if (Array.isArray(records)) {
        for (const record of records) {
          objectStore.put(record);
          importedCount += 1;
        }
      }
    }

    await transactionDone(tx);
    this.notifyAll();
    return importedCount;
  }

  async close(): Promise<void> {
    if (!this.dbPromise) return;
    const database = await this.dbPromise;
    database.close();
    this.dbPromise = null;
  }
}

export const db = new HaushaltDB();
