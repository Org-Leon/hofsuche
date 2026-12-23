import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../db';
import { findHousehold, settleIn } from '../moveIn';

describe('Einziehen', () => {
  beforeEach(async () => {
    await db.clearAll();
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('offline')));
  });

  const names = async () => (await db.getAll('members')).map((m) => m.name).sort();

  it('legt bei einem leeren Haushalt beide Personen mit eigenen Farben an', async () => {
    await settleIn('Mira', ['Leon', 'Mira']);
    const members = await db.getAll('members');
    expect(await names()).toEqual(['Leon', 'Mira']);
    expect(new Set(members.map((m) => m.tone)).size).toBe(2);
    expect(members.find((m) => m.name === 'Mira')?.id).toBe('person-mira');
  });

  it('übernimmt vorhandene Personen ohne Dubletten', async () => {
    await settleIn('Leon', ['Leon', 'Mira']);
    await settleIn('mira', ['Leon', 'mira']);
    expect(await names()).toEqual(['Leon', 'Mira']);
  });

  it('ergänzt in einem bestehenden Haushalt nur die einziehende Person', async () => {
    await settleIn('Leon', ['Leon']);
    await settleIn('Kim', ['Alex', 'Kim']);
    expect(await names()).toEqual(['Kim', 'Leon']);
  });

  it('sucht ohne Server vergeblich, ohne etwas anzulegen', async () => {
    await findHousehold();
    expect(await names()).toEqual([]);
  });
});
