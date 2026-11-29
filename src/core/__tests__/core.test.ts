import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDemoBackup, validateBackupPayload } from '../backup';
import { HaushaltDB } from '../db';
import { formatDate, shiftMonth } from '../format';
import { getModuleById, registerModules } from '../registry';
import { resolveAutoScene, SKY_SCENES } from '../skyScene';
import type { AppModule, Transaction } from '../types';

const openedDbs: HaushaltDB[] = [];

function createTestDb(suffix: string): HaushaltDB {
  const instance = new HaushaltDB(`haushaltsplaner-test-${suffix}-${Date.now()}`);
  openedDbs.push(instance);
  return instance;
}

afterEach(async () => {
  while (openedDbs.length > 0) {
    const db = openedDbs.pop();
    if (db) await db.close();
  }
});

describe('HaushaltDB (IndexedDB)', () => {
  it('speichert, liest, aktualisiert und löscht Einträge und benachrichtigt Subscriber', async () => {
    const db = createTestDb('crud');
    const listener = vi.fn();
    const unsubscribe = db.subscribe('transactions', listener);

    const tx: Transaction = {
      id: 'tx-1',
      type: 'expense',
      title: 'Wocheneinkauf',
      amount: 64.5,
      category: 'Lebensmittel',
      date: '2026-11-15',
      recurring: false,
      createdAt: '2026-11-15T10:00:00.000Z',
      updatedAt: '2026-11-15T10:00:00.000Z',
    };

    await db.put('transactions', tx);
    expect(listener).toHaveBeenCalledTimes(1);

    const loaded = await db.get('transactions', 'tx-1');
    expect(loaded).toEqual(tx);

    const all = await db.getAll('transactions');
    expect(all).toHaveLength(1);

    await db.delete('transactions', 'tx-1');
    expect(listener).toHaveBeenCalledTimes(2);
    expect(await db.getAll('transactions')).toHaveLength(0);

    unsubscribe();
  });

  it('exportiert und importiert komplette Backups im Replace- und Merge-Modus', async () => {
    const db = createTestDb('backup');
    const demo = createDemoBackup(new Date('2026-11-28T12:00:00Z'));

    const importedCount = await db.importAll(demo, 'replace');
    expect(importedCount).toBeGreaterThan(5);

    const exported = await db.exportAll();
    const validated = validateBackupPayload(exported);
    expect(validated.stores.transactions?.length).toBe(demo.stores.transactions?.length);
    expect(validated.stores.shoppingItems?.length).toBe(demo.stores.shoppingItems?.length);
    expect(validated.stores.tasks?.length).toBe(demo.stores.tasks?.length);

    // Zusätzlichen Eintrag im Merge-Modus hinzufügen
    await db.importAll(
      {
        app: 'haushaltsplaner',
        schemaVersion: 1,
        exportedAt: '2026-11-28T13:00:00.000Z',
        stores: {
          shoppingItems: [
            {
              id: 'merge-item-1',
              name: 'Kaffeebohnen',
              quantity: '500 g',
              category: 'Vorrat',
              checked: false,
              createdAt: '2026-11-28T13:00:00.000Z',
              updatedAt: '2026-11-28T13:00:00.000Z',
            } as unknown as Transaction,
          ],
        },
      },
      'merge',
    );

    const mergedShopping = await db.getAll('shoppingItems');
    expect(mergedShopping.length).toBe((demo.stores.shoppingItems?.length ?? 0) + 1);
  });
});

describe('validateBackupPayload', () => {
  it('lehnt ungültige Backups mit verständlichen Fehlermeldungen ab', () => {
    expect(() => validateBackupPayload(null)).toThrow(/JSON-Objekt/);
    expect(() => validateBackupPayload({ app: 'anderes-tool' })).toThrow(/haushaltsplaner/);
    expect(() =>
      validateBackupPayload({ app: 'haushaltsplaner', schemaVersion: 1, stores: { tasks: 'kaputt' } }),
    ).toThrow(/Liste/);
    expect(() =>
      validateBackupPayload({ app: 'haushaltsplaner', schemaVersion: 1, stores: { tasks: [{}] } }),
    ).toThrow(/id/);
  });
});

describe('Formatierungs- und Registry-Helfer', () => {
  it('verschiebt Monate über Jahresgrenzen korrekt', () => {
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
  });

  it('formatiert ISO-Daten deutsch', () => {
    expect(formatDate('2026-11-28')).toBe('28.11.2026');
    expect(formatDate('')).toBe('–');
  });

  it('sortiert registrierte Module nach order und findet sie per ID', () => {
    const Dummy = () => null;
    const mods: AppModule[] = [
      {
        id: 'b',
        title: 'B',
        shortTitle: 'B',
        description: '',
        icon: 'settings',
        order: 20,
        navGroup: 'system',
        component: Dummy,
      },
      {
        id: 'a',
        title: 'A',
        shortTitle: 'A',
        description: '',
        icon: 'home',
        order: 1,
        navGroup: 'main',
        component: Dummy,
      },
    ];
    const sorted = registerModules(mods);
    expect(sorted.map((m) => m.id)).toEqual(['a', 'b']);
    expect(getModuleById('a')?.title).toBe('A');
  });

  it('wählt die automatische Himmel-Szene passend zu Datum und Tageszeit', () => {
    expect(resolveAutoScene(new Date(2026, 11, 24, 14, 0))).toBe('christmas');
    expect(resolveAutoScene(new Date(2026, 9, 15, 17, 30))).toBe('autumn');
    expect(resolveAutoScene(new Date(2026, 5, 10, 12, 0))).toBe('sunny');
    expect(SKY_SCENES.christmas.darkSky).toBe(true);
    expect(SKY_SCENES.sunny.darkSky).toBe(false);
  });
});
