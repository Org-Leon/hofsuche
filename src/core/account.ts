import { useCallback, useEffect, useState } from 'react';
import { db } from './db';
import { createId } from './format';
import { PERSON_TONES } from './types';
import type { HouseholdMember, PersonTone } from './types';

export type AccountRole = 'admin' | 'member';

export interface MockAccount {
  id: string;
  /** Verknüpfung zum Haushaltsmitglied im IndexedDB-Store `members` */
  memberId?: string;
  name: string;
  initials: string;
  email: string;
  role: AccountRole;
  tone: PersonTone;
  createdAt: string;
  lastLoginAt: string;
}

interface StoredAccountState {
  accounts: MockAccount[];
  activeAccountId: string | null;
  signedOut: boolean;
}

const STORAGE_KEY = 'haushaltsplaner.mockAccounts.v1';

export function buildInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return '?';
  const parts = cleaned.split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toLocaleUpperCase('de') ?? '').join('') || cleaned[0].toLocaleUpperCase('de');
}

export function buildMockEmail(name: string): string {
  const slug = name
    .trim()
    .toLocaleLowerCase('de')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '');
  return `${slug || 'mitglied'}@haushalt.local`;
}

function createDefaultState(): StoredAccountState {
  const nowIso = new Date().toISOString();
  const leon: MockAccount = {
    id: 'mock-leon',
    name: 'Leon',
    initials: 'L',
    email: 'leon@haushalt.local',
    role: 'admin',
    tone: 'person-1',
    createdAt: nowIso,
    lastLoginAt: nowIso,
  };
  const mira: MockAccount = {
    id: 'mock-mira',
    name: 'Mira',
    initials: 'M',
    email: 'mira@haushalt.local',
    role: 'member',
    tone: 'person-2',
    createdAt: nowIso,
    lastLoginAt: nowIso,
  };
  return {
    accounts: [leon, mira],
    activeAccountId: leon.id,
    signedOut: false,
  };
}

function readStoredState(): StoredAccountState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredAccountState>;
      if (Array.isArray(parsed.accounts) && parsed.accounts.length > 0) {
        return {
          accounts: parsed.accounts,
          activeAccountId:
            typeof parsed.activeAccountId === 'string' ? parsed.activeAccountId : null,
          signedOut: Boolean(parsed.signedOut),
        };
      }
    }
  } catch {
    // Fallback auf Standard-Konten
  }
  return createDefaultState();
}

function writeStoredState(state: StoredAccountState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignorieren falls Speicher gesperrt
  }
}

/** Merkt sich bis zur Antwort, dass dieses Gerät noch niemandem zugeordnet ist */
const IDENTITY_KEY = 'haushaltsplaner.identity';

function markFreshDevice(): void {
  try {
    if (localStorage.getItem(STORAGE_KEY) === null && localStorage.getItem(IDENTITY_KEY) === null) {
      localStorage.setItem(IDENTITY_KEY, 'offen');
    }
  } catch {
    // Ohne Speicher gibt es nichts zu merken
  }
}
markFreshDevice();

/** true, solange auf einem neuen Gerät niemand „Wer bist du?“ beantwortet hat */
export function needsIdentity(): boolean {
  try {
    return localStorage.getItem(IDENTITY_KEY) === 'offen';
  } catch {
    return false;
  }
}

function confirmIdentity(): void {
  try {
    localStorage.setItem(IDENTITY_KEY, 'geklärt');
  } catch {
    // ignorieren falls Speicher gesperrt
  }
}

let sharedState: StoredAccountState = readStoredState();
const listeners = new Set<() => void>();

/** Liefert den Namen des aktuell angemeldeten Mock-Kontos (oder undefined im Gast-Modus) */
export function getActiveAccountName(): string | undefined {
  if (!sharedState.activeAccountId) return undefined;
  return sharedState.accounts.find((a) => a.id === sharedState.activeAccountId)?.name;
}

function commitState(next: StoredAccountState): void {
  sharedState = next;
  writeStoredState(next);
  for (const listener of listeners) {
    listener();
  }
}

/**
 * Verknüpft bestehende Mock-Konten mit den Haushaltsmitgliedern aus IndexedDB (`members`)
 * und übernimmt neu angelegte Mitglieder automatisch als auswählbare Konten.
 */
export function syncAccountsWithMembers(members: readonly HouseholdMember[]): void {
  if (members.length === 0) return;

  let changed = false;
  const nextAccounts = sharedState.accounts.map((acc) => {
    const match =
      members.find((m) => m.id === acc.memberId) ??
      members.find((m) => m.name.toLocaleLowerCase('de') === acc.name.toLocaleLowerCase('de'));
    if (!match) return acc;
    if (acc.memberId === match.id && acc.name === match.name && acc.tone === match.tone && acc.initials === match.initials) {
      return acc;
    }
    changed = true;
    return {
      ...acc,
      memberId: match.id,
      // Umbenennungen von anderen Geräten übernehmen
      name: match.name,
      tone: match.tone,
      initials: match.initials,
    };
  });

  // Weitere Haushaltsmitglieder ohne Konto automatisch ergänzen
  const nowIso = new Date().toISOString();
  for (const member of members) {
    const exists = nextAccounts.some(
      (acc) =>
        acc.memberId === member.id ||
        acc.name.toLocaleLowerCase('de') === member.name.toLocaleLowerCase('de'),
    );
    if (!exists) {
      changed = true;
      nextAccounts.push({
        id: `mock-member-${member.id}`,
        memberId: member.id,
        name: member.name,
        initials: member.initials,
        email: buildMockEmail(member.name),
        role: 'member',
        tone: member.tone,
        createdAt: nowIso,
        lastLoginAt: nowIso,
      });
    }
  }

  if (changed) {
    commitState({ ...sharedState, accounts: nextAccounts });
  }
}

/** Setzt die Konten auf genau diese Haushaltsmitglieder und meldet eine Person an */
export function adoptMembers(members: readonly HouseholdMember[], activeName: string): void {
  confirmIdentity();
  const nowIso = new Date().toISOString();
  const key = (name: string) => name.trim().toLocaleLowerCase('de');
  const accounts = members.map((member, index): MockAccount => {
    const known = sharedState.accounts.find((account) => key(account.name) === key(member.name));
    return {
      id: known?.id ?? `mock-member-${member.id}`,
      memberId: member.id,
      name: member.name,
      initials: member.initials,
      email: known?.email ?? buildMockEmail(member.name),
      role: known?.role ?? (index === 0 ? 'admin' : 'member'),
      tone: member.tone,
      createdAt: known?.createdAt ?? nowIso,
      lastLoginAt: nowIso,
    };
  });
  const active = accounts.find((account) => key(account.name) === key(activeName)) ?? accounts[0];
  if (active) commitState({ accounts, activeAccountId: active.id, signedOut: false });
}

export interface CreateMockAccountInput {
  name: string;
  email?: string;
  role?: AccountRole;
  tone?: PersonTone;
}

export interface AccountHookState {
  accounts: readonly MockAccount[];
  activeAccount: MockAccount | null;
  signedOut: boolean;
  switchAccount: (accountId: string) => void;
  signInWithEmail: (email: string) => { account: MockAccount; created: boolean };
  createAccount: (input: CreateMockAccountInput) => Promise<MockAccount>;
  updateAccountRole: (accountId: string, role: AccountRole) => void;
  removeAccount: (accountId: string) => void;
  signOut: () => void;
  continueAsGuest: () => void;
}

/** Reine Hilfsfunktion zum Anmelden per E-Mail (auch direkt testbar) */
export function resolveMockSignIn(
  state: StoredAccountState,
  rawEmail: string,
  nowIso: string = new Date().toISOString(),
): { nextState: StoredAccountState; account: MockAccount; created: boolean } {
  const cleanedEmail = rawEmail.trim().toLocaleLowerCase('de');
  const existing = state.accounts.find(
    (acc) =>
      acc.email.toLocaleLowerCase('de') === cleanedEmail ||
      acc.name.toLocaleLowerCase('de') === cleanedEmail,
  );

  if (existing) {
    const updated: MockAccount = { ...existing, lastLoginAt: nowIso };
    return {
      account: updated,
      created: false,
      nextState: {
        accounts: state.accounts.map((a) => (a.id === updated.id ? updated : a)),
        activeAccountId: updated.id,
        signedOut: false,
      },
    };
  }

  const namePart = (cleanedEmail.split('@')[0] || 'Mitglied')
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toLocaleUpperCase('de'));
  const tone = PERSON_TONES[state.accounts.length % PERSON_TONES.length];
  const email = cleanedEmail.includes('@') ? cleanedEmail : buildMockEmail(namePart);
  const fresh: MockAccount = {
    id: createId(),
    name: namePart,
    initials: buildInitials(namePart),
    email,
    role: 'member',
    tone,
    createdAt: nowIso,
    lastLoginAt: nowIso,
  };

  return {
    account: fresh,
    created: true,
    nextState: {
      accounts: [...state.accounts, fresh],
      activeAccountId: fresh.id,
      signedOut: false,
    },
  };
}

export function useAccount(): AccountHookState {
  const [state, setState] = useState<StoredAccountState>(sharedState);

  useEffect(() => {
    const sync = () => setState(sharedState);
    listeners.add(sync);
    return () => {
      listeners.delete(sync);
    };
  }, []);

  const switchAccount = useCallback((accountId: string) => {
    const nowIso = new Date().toISOString();
    const target = sharedState.accounts.find((a) => a.id === accountId);
    if (!target) return;
    confirmIdentity();
    commitState({
      accounts: sharedState.accounts.map((a) =>
        a.id === accountId ? { ...a, lastLoginAt: nowIso } : a,
      ),
      activeAccountId: accountId,
      signedOut: false,
    });
  }, []);

  const signInWithEmail = useCallback((email: string) => {
    const { nextState, account, created } = resolveMockSignIn(sharedState, email);
    confirmIdentity();
    commitState(nextState);
    return { account, created };
  }, []);

  const createAccount = useCallback(async (input: CreateMockAccountInput) => {
    confirmIdentity();
    const name = input.name.trim();
    const nowIso = new Date().toISOString();
    const tone: PersonTone = input.tone ?? PERSON_TONES[sharedState.accounts.length % PERSON_TONES.length];
    const initials = buildInitials(name);
    const email = input.email?.trim() ? input.email.trim().toLocaleLowerCase('de') : buildMockEmail(name);

    // Direkt als Haushaltsmitglied in IndexedDB anlegen, damit Aufgaben, Kalender & Mental Load synchron bleiben
    let memberId: string | undefined;
    try {
      const existingMembers = await db.getAll('members');
      const found = existingMembers.find(
        (m) => m.name.toLocaleLowerCase('de') === name.toLocaleLowerCase('de'),
      );
      if (found) {
        memberId = found.id;
      } else {
        const newMember: HouseholdMember = {
          id: createId(),
          name,
          initials,
          tone,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        await db.put('members', newMember);
        memberId = newMember.id;
      }
    } catch {
      // Falls IndexedDB nicht verfügbar, läuft das Mock-Konto trotzdem lokal
    }

    const account: MockAccount = {
      id: createId(),
      memberId,
      name,
      initials,
      email,
      role: input.role ?? 'member',
      tone,
      createdAt: nowIso,
      lastLoginAt: nowIso,
    };

    commitState({
      accounts: [...sharedState.accounts, account],
      activeAccountId: account.id,
      signedOut: false,
    });
    return account;
  }, []);

  const updateAccountRole = useCallback((accountId: string, role: AccountRole) => {
    commitState({
      ...sharedState,
      accounts: sharedState.accounts.map((a) => (a.id === accountId ? { ...a, role } : a)),
    });
  }, []);

  const removeAccount = useCallback((accountId: string) => {
    const remaining = sharedState.accounts.filter((a) => a.id !== accountId);
    if (remaining.length === 0) return;
    const nextActive =
      sharedState.activeAccountId === accountId ? remaining[0].id : sharedState.activeAccountId;
    commitState({
      ...sharedState,
      accounts: remaining,
      activeAccountId: nextActive,
    });
  }, []);

  const signOut = useCallback(() => {
    commitState({
      ...sharedState,
      activeAccountId: null,
      signedOut: true,
    });
  }, []);

  const continueAsGuest = useCallback(() => {
    commitState({
      ...sharedState,
      activeAccountId: null,
      signedOut: false,
    });
  }, []);

  const activeAccount =
    state.activeAccountId !== null
      ? (state.accounts.find((a) => a.id === state.activeAccountId) ?? null)
      : null;

  return {
    accounts: state.accounts,
    activeAccount,
    signedOut: state.signedOut,
    switchAccount,
    signInWithEmail,
    createAccount,
    updateAccountRole,
    removeAccount,
    signOut,
    continueAsGuest,
  };
}
