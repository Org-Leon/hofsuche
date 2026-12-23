import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getActiveAccountName } from '../account';
import { db } from '../db';
import { addPerson, findHousehold, renamePerson, settleIn } from '../moveIn';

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

  it('fügt später jemanden hinzu, ohne die angemeldete Person zu wechseln', async () => {
    await settleIn('Toni', ['Toni']);
    expect((await addPerson(' Sascha '))?.id).toBe('person-sascha');
    expect(await addPerson('sascha')).toBeNull();
    expect(await names()).toEqual(['Sascha', 'Toni']);
    expect(getActiveAccountName()).toBe('Toni');
  });

  it('benennt um, ohne Personen zu verwechseln', async () => {
    await settleIn('Toni', ['Toni', 'Sasha']);
    expect(await renamePerson('person-sasha', 'Toni')).toBe(false);
    expect(await renamePerson('person-sasha', 'Sascha')).toBe(true);
    // Der alte Name ist wieder frei und überschreibt niemanden
    await addPerson('Sasha');
    expect(await names()).toEqual(['Sascha', 'Sasha', 'Toni']);
  });
});
