import { adoptMembers, buildInitials, buildMockEmail } from './account';
import { db } from './db';
import { createId } from './format';
import { homeServerSync } from './sync';
import { PERSON_TONES, STORE_NAMES } from './types';
import type { HouseholdMember } from './types';

const sameName = (a: string, b: string) => a.toLocaleLowerCase('de') === b.toLocaleLowerCase('de');

async function isFreshHousehold(): Promise<boolean> {
  for (const store of STORE_NAMES) {
    if (store !== 'notifications' && (await db.getAll(store)).length > 0) return false;
  }
  return true;
}

/**
 * Neues Gerät ohne Daten: verbindet es mit dem Home-Server, von dem die App kommt,
 * damit „Wer bist du?“ gleich die Personen aus dem Haushalt anbietet.
 */
export async function findHousehold(): Promise<void> {
  if (await isFreshHousehold()) await homeServerSync.connectSameOrigin();
}

/**
 * Richtet ein Gerät für eine Person ein. Ein leeres Gerät verbindet sich zuerst mit dem
 * Home-Server, von dem die App geladen wurde, damit vorhandene Personen nicht doppelt entstehen.
 * `household` legt bei einem neuen Haushalt Reihenfolge und Farben der Personen fest.
 */
export async function settleIn(activeName: string, household: readonly string[]): Promise<void> {
  await findHousehold();

  const members = await db.getAll('members');
  for (const name of members.length === 0 ? household : [activeName]) await addPerson(name);
  adoptMembers(await db.getAll('members'), activeName);
}

/** Legt eine Person im Haushalt an, ohne zu ihr zu wechseln. `null`, wenn es den Namen schon gibt. */
export async function addPerson(rawName: string): Promise<HouseholdMember | null> {
  const name = rawName.trim();
  const members = await db.getAll('members');
  if (!name || members.some((m) => sameName(m.name, name))) return null;
  const now = new Date().toISOString();
  // Aus dem Namen abgeleitet: Zwei frische Geräte legen dieselbe Person nur einmal an
  const id = `person-${buildMockEmail(name).split('@')[0]}`;
  const member: HouseholdMember = {
    // Nach einem Umbenennen kann die Kennung schon zu einer anderen Person gehören
    id: members.some((m) => m.id === id) ? createId() : id,
    createdAt: now,
    updatedAt: now,
    name,
    initials: buildInitials(name),
    tone: PERSON_TONES.find((tone) => members.every((m) => m.tone !== tone)) ?? PERSON_TONES[members.length % PERSON_TONES.length],
  };
  await db.put('members', member);
  return member;
}

/** Ändert nur den Namen, alles Zugeordnete bleibt. `false`, wenn der Name leer oder vergeben ist. */
export async function renamePerson(id: string, rawName: string): Promise<boolean> {
  const name = rawName.trim();
  const members = await db.getAll('members');
  const member = members.find((m) => m.id === id);
  if (!member || !name || members.some((m) => m.id !== id && sameName(m.name, name))) return false;
  await db.put('members', { ...member, name, initials: buildInitials(name), updatedAt: new Date().toISOString() });
  return true;
}
