import { addDaysIso } from './bubbles';
import { DB_SCHEMA_VERSION } from './db';
import { createId, currentMonthIso, todayIso } from './format';
import { createDemoHomes } from './homesDemo';
import { STORE_NAMES } from './types';
import type {
  AppNotification,
  BackupPayload,
  BudgetPot,
  CalendarEvent,
  ChessGameRecord,
  DoneLogEntry,
  FridgeNote,
  HouseholdMember,
  HouseholdTask,
  IdeaItem,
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

  const leonId = createId();
  const miraId = createId();

  const demoShopping: Array<
    Pick<ShoppingItem, 'name' | 'quantity' | 'category' | 'checked' | 'store' | 'bio'>
  > = [
    { name: 'Hafermilch Barista', quantity: '3×', category: 'Kühlregal', checked: false, store: 'alnatura', bio: true },
    { name: 'Dinkel-Vollkornnudeln', quantity: '500 g', category: 'Vorrat', checked: false, store: 'alnatura', bio: true },
    { name: 'Äpfel (regional)', quantity: '1,5 kg', category: 'Obst & Gemüse', checked: false, store: 'denns', bio: true },
    { name: 'Bergkäse am Stück', quantity: '250 g', category: 'Kühlregal', checked: false, store: 'denns', bio: true },
    { name: 'Spülmaschinentabs', quantity: '1 Packung', category: 'Drogerie', checked: false, store: 'dm', bio: false },
    { name: 'Kaffeebohnen Espresso', quantity: '1 kg', category: 'Vorrat', checked: false, store: 'rewe', bio: true },
    { name: 'Passierte Tomaten', quantity: '4 Dosen', category: 'Vorrat', checked: false, store: 'aldi', bio: false },
    { name: 'Sauerteigbrot', quantity: '1 Laib', category: 'Bäckerei', checked: true, store: 'bakery', bio: true },
  ];

  const shoppingItems: ShoppingItem[] = demoShopping.map((item) => ({
    id: createId(),
    ...item,
    createdAt: isoNow,
    updatedAt: isoNow,
  }));

  const tasks: HouseholdTask[] = [
    {
      id: createId(),
      title: 'Bad reinigen & Handtücher wechseln',
      area: 'Bad',
      frequency: 'weekly',
      dueDate: today,
      done: false,
      assigneeId: miraId,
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
      assigneeId: leonId,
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
      assigneeId: null,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Blumen gießen',
      area: 'Wohnzimmer',
      frequency: 'weekly',
      dueDate: addDaysIso(today, 6),
      done: false,
      lastCompletedAt: isoNow,
      assigneeId: miraId,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
  ];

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

  const offsetDate = (deltaDays: number) => {
    const base = new Date(`${today}T12:00:00`);
    base.setDate(base.getDate() + deltaDays);
    const y = base.getFullYear();
    const m = String(base.getMonth() + 1).padStart(2, '0');
    const d = String(base.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const calendarEvents: CalendarEvent[] = [
    {
      id: createId(),
      title: 'Gelbe Tonne rausstellen',
      date: today,
      allDay: false,
      start: '08:00',
      end: '08:30',
      category: 'house',
      note: 'Alle 2 Wochen',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Fokusblock Arbeit',
      date: today,
      allDay: false,
      start: '10:00',
      end: '12:00',
      category: 'work',
      note: 'Keine Meetings',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Weihnachtsmarkt',
      date: today,
      allDay: false,
      start: '17:30',
      end: '20:00',
      category: 'shared',
      note: 'Glühwein & Plätzchen',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Zahnarzt Vorsorge',
      date: offsetDate(1),
      allDay: false,
      start: '15:00',
      end: '16:00',
      category: 'member',
      memberId: leonId,
      note: 'Bonusheft mitnehmen',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Buchclub',
      date: offsetDate(-1),
      allDay: false,
      start: '19:00',
      end: '21:00',
      category: 'member',
      memberId: miraId,
      note: 'Bei Hannah',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Oma Hildegard (78)',
      date: offsetDate(3),
      allDay: true,
      category: 'birthday',
      note: 'Kaffee & Kuchen ab 15 Uhr',
      gifts: [
        { id: createId(), title: 'Fotobuch Sommerurlaub', status: 'Bestellt', price: '34 €' },
        { id: createId(), title: 'Kaschmir-Schal', status: 'Idee', price: '65 €' },
      ],
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Mira (31)',
      date: offsetDate(8),
      allDay: true,
      category: 'birthday',
      note: 'Abends schick essen gehen',
      gifts: [
        { id: createId(), title: 'Espressokocher Emaille', status: 'Verpackt', price: '49 €' },
        { id: createId(), title: 'Konzert-Tickets', status: 'Idee', price: '90 €' },
      ],
      createdAt: isoNow,
      updatedAt: isoNow,
    },
  ];

  const budgets: BudgetPot[] = [
    {
      id: createId(),
      title: 'Lebensmittel',
      kind: 'monthly',
      category: 'Lebensmittel',
      limit: 450,
      saved: 0,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Wohnen',
      kind: 'monthly',
      category: 'Wohnen',
      limit: 950,
      saved: 0,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Mobilität',
      kind: 'monthly',
      category: 'Mobilität',
      limit: 80,
      saved: 0,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Freizeit',
      kind: 'monthly',
      category: 'Freizeit',
      limit: 160,
      saved: 0,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Sommerurlaub',
      kind: 'project',
      category: 'Sparziel',
      limit: 1800,
      saved: 850,
      targetDate: `${now.getFullYear() + 1}-07-01`,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Geschenke-Topf',
      kind: 'project',
      category: 'Sparziel',
      limit: 300,
      saved: 210,
      targetDate: `${now.getFullYear()}-12-20`,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
  ];

  const chessGames: ChessGameRecord[] = [
    {
      id: createId(),
      title: 'Wohnzimmer-Brett',
      mode: 'local',
      whiteName: 'Leon',
      blackName: 'Mira',
      // Stellung nach 1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5
      fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
      moves: [
        { from: 52, to: 36, san: 'e4', playedAt: isoNow },
        { from: 12, to: 28, san: 'e5', playedAt: isoNow },
        { from: 62, to: 45, san: 'Nf3', playedAt: isoNow },
        { from: 1, to: 18, san: 'Nc6', playedAt: isoNow },
        { from: 61, to: 34, san: 'Bc4', playedAt: isoNow },
        { from: 5, to: 26, san: 'Bc5', playedAt: isoNow },
      ],
      lastMoveAt: isoNow,
      note: 'Dein Zug beim nächsten Kaffee ☕',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
  ];

  const notifications: AppNotification[] = [
    {
      id: createId(),
      moduleId: 'budgets',
      title: 'Budget „Wohnen“ überschritten',
      detail: '1.038,50 € von 950,00 € verbraucht (+88,50 € über Limit)',
      severity: 'warn',
      actorName: 'Haushaltsbuch',
      read: false,
      dedupeKey: `demo-budget-wohnen:${month}`,
      createdAt: new Date(now.getTime() - 18 * 60 * 1000).toISOString(),
      updatedAt: isoNow,
    },
    {
      id: createId(),
      moduleId: 'chess',
      title: 'Schach: Mira spielte Bc5',
      detail: 'Leon ist jetzt am Zug · „Dein Zug beim nächsten Kaffee ☕“',
      severity: 'info',
      actorName: 'Mira',
      read: false,
      createdAt: new Date(now.getTime() - 75 * 60 * 1000).toISOString(),
      updatedAt: isoNow,
    },
    {
      id: createId(),
      moduleId: 'tasks',
      title: 'Aufgabe erledigt: Blumen gießen',
      detail: 'Wohnzimmer · Wöchentlich',
      severity: 'ok',
      actorName: 'Mira',
      read: true,
      createdAt: new Date(now.getTime() - 5 * 60 * 60 * 1000).toISOString(),
      updatedAt: isoNow,
    },
  ];

  const ideas: IdeaItem[] = [
    {
      id: createId(),
      title: 'Glühwein-Spaziergang am Abend',
      category: 'date',
      weather: 'outdoor',
      done: false,
      authorName: 'Leon',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Selbstgemachte Pizza-Challenge',
      category: 'cook',
      weather: 'indoor',
      done: false,
      authorName: 'Mira',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Spieleabend ohne Handys',
      category: 'home',
      weather: 'indoor',
      done: false,
      authorName: 'Leon',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Sonnenaufgang mit Thermoskanne',
      category: 'trip',
      weather: 'outdoor',
      done: false,
      authorName: 'Mira',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Kino-Überraschung aussuchen',
      category: 'surprise',
      weather: 'indoor',
      done: false,
      authorName: 'Leon',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Flohmarkt-Bummel + Kaffee',
      category: 'trip',
      weather: 'outdoor',
      done: false,
      authorName: 'Mira',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Tapas-Abend im Wohnzimmer',
      category: 'cook',
      weather: 'indoor',
      done: false,
      authorName: 'Leon',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: createId(),
      title: 'Wohnzimmer-Picknick bei Kerzenschein',
      category: 'home',
      weather: 'indoor',
      done: true,
      doneAt: isoNow,
      authorName: 'Mira',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
  ];

  const notes: FridgeNote[] = [
    { text: 'Hannah wegen Silvester fragen', authorName: 'Mira' },
    { text: 'Paketbox klemmt', authorName: 'Leon' },
  ].map((note) => ({ id: createId(), ...note, createdAt: isoNow, updatedAt: isoNow }));

  const doneLog: DoneLogEntry[] = [
    { title: 'Blumen gießen', area: 'Wohnzimmer', memberId: miraId, daysAgo: 0 },
    { title: 'Weihnachtspost verschickt', area: 'Allgemein', memberId: miraId, daysAgo: 2 },
    { title: 'Getränkekisten geholt', area: 'Küche', memberId: leonId, daysAgo: 3 },
  ].map(({ daysAgo, ...entry }) => ({
    id: createId(),
    taskId: createId(),
    ...entry,
    doneAt: new Date(now.getTime() - daysAgo * 86_400_000).toISOString(),
    createdAt: isoNow,
    updatedAt: isoNow,
  }));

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
      calendarEvents,
      budgets,
      chessGames,
      notifications,
      ideas,
      notes,
      doneLog,
      ...createDemoHomes(isoNow, miraId),
    },
  };
}
