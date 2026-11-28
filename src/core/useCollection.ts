import { useCallback, useEffect, useState } from 'react';
import { db } from './db';
import { createId } from './format';
import type { BaseRecord, StoreName, StoreTypeMap } from './types';

type NewRecordInput<T extends BaseRecord> = Omit<T, 'id' | 'createdAt' | 'updatedAt'>;
type PatchRecordInput<T extends BaseRecord> = Partial<Omit<T, 'id' | 'createdAt' | 'updatedAt'>>;

export interface UseCollectionResult<T extends BaseRecord> {
  items: T[];
  loading: boolean;
  error: string | null;
  add: (input: NewRecordInput<T>) => Promise<T>;
  update: (id: string, patch: PatchRecordInput<T>) => Promise<T | null>;
  remove: (id: string) => Promise<void>;
  clear: () => Promise<void>;
  reload: () => Promise<void>;
}

export function useCollection<K extends StoreName>(
  storeName: K,
): UseCollectionResult<StoreTypeMap[K]> {
  type T = StoreTypeMap[K];

  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const rows = await db.getAll(storeName);
      setItems(rows);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Daten konnten nicht geladen werden.');
    } finally {
      setLoading(false);
    }
  }, [storeName]);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const rows = await db.getAll(storeName);
        if (!active) return;
        setItems(rows);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Daten konnten nicht geladen werden.');
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    const unsubscribe = db.subscribe(storeName, () => {
      void load();
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [storeName]);

  const add = useCallback(
    async (input: NewRecordInput<T>): Promise<T> => {
      const now = new Date().toISOString();
      const record = {
        ...input,
        id: createId(),
        createdAt: now,
        updatedAt: now,
      } as T;
      await db.put(storeName, record);
      return record;
    },
    [storeName],
  );

  const update = useCallback(
    async (id: string, patch: PatchRecordInput<T>): Promise<T | null> => {
      const existing = await db.get(storeName, id);
      if (!existing) return null;
      const updated = {
        ...existing,
        ...patch,
        updatedAt: new Date().toISOString(),
      } as T;
      await db.put(storeName, updated);
      return updated;
    },
    [storeName],
  );

  const remove = useCallback(
    async (id: string): Promise<void> => {
      await db.delete(storeName, id);
    },
    [storeName],
  );

  const clear = useCallback(async (): Promise<void> => {
    await db.clear(storeName);
  }, [storeName]);

  return { items, loading, error, add, update, remove, clear, reload };
}
