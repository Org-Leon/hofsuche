import { adoptMembers, buildInitials, buildMockEmail } from './account';
import { db } from './db';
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
  const missing = members.length === 0 ? household : [activeName];
  const now = new Date().toISOString();
  for (const raw of missing) {
    const name = raw.trim();
    if (!name || members.some((m) => sameName(m.name, name))) continue;
    const member: HouseholdMember = {
      // Aus dem Namen abgeleitet: Zwei frische Geräte legen dieselbe Person nur einmal an
      id: `person-${buildMockEmail(name).split('@')[0]}`,
      createdAt: now,
      updatedAt: now,
      name,
      initials: buildInitials(name),
      tone: PERSON_TONES[members.length % PERSON_TONES.length],
    };
    await db.put('members', member);
    members.push(member);
  }
  adoptMembers(members, activeName);
}
