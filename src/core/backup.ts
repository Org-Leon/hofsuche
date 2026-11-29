import { DB_SCHEMA_VERSION } from './db';
import { createId, currentMonthIso, todayIso } from './format';
import { STORE_NAMES } from './types';
import type {
  BackupPayload,
  HouseholdMember,
  HouseholdTask,
  Responsibility,
  ShoppingItem,
  StoreName,
  Transaction,
} from './types';

function isRecordObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validateBackupPayload(raw: unknown): BackupPayload {
  if (!isRecordObject(raw)) {
    throw new Error('Ungültige Datei: Erwartet wird ein JSON-Objekt.');
  }
  if (raw.app !== 'haushaltsplaner') {
    throw new Error('Ungültige Backup-Datei: Feld "app" muss "haushaltsplaner" sein.');
  }
  if (typeof raw.schemaVersion !== 'number' || raw.schemaVersion < 1) {
    throw new Error('Ungültige Backup-Datei: Schema-Version fehlt oder ist ungültig.');
  }
  if (!isRecordObject(raw.stores)) {
    throw new Error('Ungültige Backup-Datei: Bereich "stores" fehlt.');
  }

  const stores: BackupPayload['stores'] = {};
  for (const name of STORE_NAMES) {
    const entries = raw.stores[name];
    if (entries === undefined) continue;
    if (!Array.isArray(entries)) {
      throw new Error(`Ungültige Backup-Datei: Store "${name}" muss eine Liste sein.`);
    }
    for (const entry of entries) {
      if (!isRecordObject(entry) || typeof entry.id !== 'string' || !entry.id) {
        throw new Error(`Ungültiger Eintrag in "${name}": Jedes Objekt benötigt eine "id".`);
      }
    }
    stores[name as StoreName] = entries as BackupPayload['stores'][StoreName];
  }

  return {
    app: 'haushaltsplaner',
    schemaVersion: raw.schemaVersion,
    exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : new Date().toISOString(),
    stores,
  };
}

export function downloadJsonBackup(payload: BackupPayload): void {
  const filename = `haushaltsplaner-backup-${todayIso()}.json`;
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function createDemoBackup(now: Date = new Date()): BackupPayload {
  const isoNow = now.toISOString();
  const month = currentMonthIso(now);
  const today = todayIso(now);

  const transactions: Transaction[] = [
    {
      id: createId(),
      type: 'income',
      title: 'Gehalt',
      amount: 2850,
      category: 'Gehalt',
      date: `${month}-01`,
      recurring: true,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      type: 'expense',
      title: 'Warmmiete',
      amount: 920,
      category: 'Wohnen',
      date: `${month}-01`,
      recurring: true,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      type: 'expense',
      title: 'Strom & Internet',
      amount: 118.5,
      category: 'Wohnen',
      date: `${month}-03`,
      recurring: true,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      type: 'expense',
      title: 'Wocheneinkauf',
      amount: 84.3,
      category: 'Lebensmittel',
      date: today,
      recurring: false,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      type: 'expense',
      title: 'Deutschlandticket',
      amount: 58,
      category: 'Mobilität',
      date: `${month}-02`,
      recurring: true,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
  ];

  const shoppingItems: ShoppingItem[] = [
    {
      id: createId(),
      name: 'Hafermilch',
      quantity: '2 Packungen',
      category: 'Kühlregal',
      checked: false,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      name: 'Äpfel (regional)',
      quantity: '1 kg',
      category: 'Obst & Gemüse',
      checked: false,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      name: 'Spülmaschinentabs',
      quantity: '1 Packung',
      category: 'Drogerie',
      checked: false,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      name: 'Sauerteigbrot',
      quantity: '1 Laib',
      category: 'Bäckerei',
      checked: true,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
  ];

  const tasks: HouseholdTask[] = [
    {
      id: createId(),
      title: 'Bad reinigen & Handtücher wechseln',
      area: 'Bad',
      frequency: 'weekly',
      dueDate: today,
      done: false,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Altpapier und Altglas wegbringen',
      area: 'Küche',
      frequency: 'weekly',
      dueDate: today,
      done: false,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Zählerstände ablesen',
      area: 'Allgemein',
      frequency: 'monthly',
      dueDate: `${month}-28`,
      done: false,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Blumen gießen',
      area: 'Wohnzimmer',
      frequency: 'weekly',
      dueDate: today,
      done: true,
      lastCompletedAt: isoNow,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
  ];

  const leonId = createId();
  const miraId = createId();

  const members: HouseholdMember[] = [
    {
      id: leonId,
      name: 'Leon',
      initials: 'L',
      tone: 'person-1',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: miraId,
      name: 'Mira',
      initials: 'M',
      tone: 'person-2',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
  ];

  const responsibilities: Responsibility[] = [
    {
      id: createId(),
      title: 'Wocheneinkauf planen',
      area: 'Küche',
      ownerId: miraId,
      mentalLoad: 5,
      notes: 'Essensplan, Vorräte prüfen & Liste pflegen',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Steuern & Verträge',
      area: 'Finanzen',
      ownerId: leonId,
      mentalLoad: 5,
      notes: 'Fristen, Strom, Versicherungen & Steuererklärung',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Geschenke & Termine',
      area: 'Familie',
      ownerId: miraId,
      mentalLoad: 4,
      notes: 'Geburtstage, Karten & Einladungen im Blick',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Auto & Wartung',
      area: 'Haus & Technik',
      ownerId: leonId,
      mentalLoad: 4,
      notes: 'TÜV, Reifenwechsel, Inspektion',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Wäsche-Kreislauf',
      area: 'Haushalt',
      ownerId: miraId,
      mentalLoad: 4,
      notes: 'Sortieren, Waschen, Aufhängen & Zusammenlegen',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Küche & Müll',
      area: 'Küche',
      ownerId: leonId,
      mentalLoad: 3,
      notes: 'Abfuhrtage, Altglas & Spülmaschine',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Arzt-Vorsorge',
      area: 'Gesundheit',
      ownerId: miraId,
      mentalLoad: 2,
      notes: 'Kontrolltermine & Hausapotheke',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'NAS & Backups',
      area: 'Haus & Technik',
      ownerId: leonId,
      mentalLoad: 2,
      notes: 'Datensicherung & Heimnetz',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Fenster putzen',
      area: 'Haushalt',
      ownerId: null,
      mentalLoad: 2,
      notes: 'Noch offen zu verteilen',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
  ];

  return {
    app: 'haushaltsplaner',
    schemaVersion: DB_SCHEMA_VERSION,
    exportedAt: isoNow,
    stores: {
      transactions,
      shoppingItems,
      tasks,
      members,
      responsibilities,
    },
  };
}
