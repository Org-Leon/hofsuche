import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { completeTask, planIdea, reviveRecurringTasks, saveCapture } from '../actions';
import { createDemoBackup } from '../backup';
import {
  computeHouseholdLoad,
  matchResponsibility,
  nextDueDate,
  nextFreeEvening,
  suggestSwap,
  toPercents,
} from '../bubbles';
import { changeDraftKind, parseCapture } from '../capture';
import type { CaptureContext } from '../capture';
import { HaushaltDB } from '../db';
import {
  buildGiftLink,
  daysUntilOpen,
  decodeGift,
  encodeGift,
  nextChristmasEve,
  normalizeGift,
  readGiftFromHash,
} from '../gift';
import { computeHints } from '../hints';
import type { HintInput } from '../hints';
import type { HouseholdMember, HouseholdTask, Responsibility } from '../types';

// Dienstag, 22.12.2026
const TODAY = '2026-12-22';
const base = { createdAt: '2026-12-01T10:00:00.000Z', updatedAt: '2026-12-01T10:00:00.000Z' };
const leon: HouseholdMember = { ...base, id: 'leon', name: 'Leon', initials: 'L', tone: 'person-1' };
const mira: HouseholdMember = { ...base, id: 'mira', name: 'Mira', initials: 'M', tone: 'person-2' };

function bubble(id: string, title: string, ownerId: string | null, mentalLoad: 1 | 2 | 3 | 4 | 5, notes = ''): Responsibility {
  return { ...base, id, title, ownerId, mentalLoad, notes, area: 'Haushalt' };
}
const bubbles = [
  bubble('muell', 'Küche & Müll', 'leon', 3),
  bubble('arzt', 'Arzt-Vorsorge', 'mira', 2),
  bubble('geschenke', 'Geschenke & Termine', 'mira', 4),
  bubble('einkauf', 'Wocheneinkauf planen', 'mira', 5),
  bubble('fenster', 'Fenster putzen', null, 2),
];
const ctx: CaptureContext = {
  today: TODAY,
  members: [leon, mira],
  responsibilities: bubbles,
  activeMemberId: 'leon',
};
const one = (text: string) => {
  const drafts = parseCapture(text, ctx);
  expect(drafts, text).toHaveLength(1);
  return drafts[0];
};

describe('Abladen (parseCapture)', () => {
  it('erkennt Termine mit Tag, Uhrzeit, Person und Blase', () => {
    expect(one('Mittwoch 15 Uhr Zahnarzt @Leon')).toMatchObject({
      kind: 'event', title: 'Zahnarzt', date: '2026-12-23', time: '15:00', memberId: 'leon', responsibilityId: 'arzt',
    });
    expect(one('Weihnachtsmarkt übermorgen 17:30-20 Uhr')).toMatchObject({
      kind: 'event', title: 'Weihnachtsmarkt', date: '2026-12-24', time: '17:30', endTime: '20:00',
    });
    expect(one('Friseur am 5.1. um 10')).toMatchObject({ kind: 'event', title: 'Friseur', date: '2027-01-05', time: '10:00' });
    expect(one('Geburtstag Hannah 14. März')).toMatchObject({ kind: 'event', birthday: true, date: '2027-03-14' });
  });

  it('erkennt einmalige und wiederkehrende Aufgaben und vergibt sie an die Blasen-Person', () => {
    expect(one('Jeden Montag Müll rausbringen')).toMatchObject({
      kind: 'task', title: 'Müll rausbringen', frequency: 'weekly', date: '2026-12-28', responsibilityId: 'muell', memberId: 'leon',
    });
    expect(one('Mira: Paket abholen morgen')).toMatchObject({ kind: 'task', title: 'Paket abholen', date: '2026-12-23', memberId: 'mira' });
    expect(one('ich muss bis Freitag die Fenster putzen')).toMatchObject({ kind: 'task', title: 'Die Fenster putzen', date: '2026-12-25', memberId: 'leon' });
    expect(one('Geschenk für Oma kaufen')).toMatchObject({ kind: 'task', responsibilityId: 'geschenke' });
    expect(one('Zahnarzttermin vereinbaren morgen')).toMatchObject({ kind: 'task', date: '2026-12-23' });
    expect(one('Eier kochen')).toMatchObject({ kind: 'task', title: 'Eier kochen' });
  });

  it('zerlegt Einkäufe in Artikel mit Menge und Warengruppe', () => {
    const drafts = parseCapture('Milch, 6 Eier, 500 g Mehl und Brot', ctx);
    expect(drafts.map((d) => [d.kind, d.title, d.quantity, d.category])).toEqual([
      ['shopping', 'Milch', '', 'Kühlregal'],
      ['shopping', 'Eier', '6', 'Kühlregal'],
      ['shopping', 'Mehl', '500 g', 'Vorrat'],
      ['shopping', 'Brot', '', 'Bäckerei'],
    ]);
    expect(one('Klopapier ist leer')).toMatchObject({ kind: 'shopping', title: 'Klopapier', category: 'Drogerie' });
    expect(one('wir brauchen Lichterkette')).toMatchObject({ kind: 'shopping', title: 'Lichterkette' });
  });

  it('erkennt Ausgaben, Ideen und lässt Unklares als Zettel', () => {
    expect(one('Tanken 62,50 €')).toMatchObject({ kind: 'expense', title: 'Tanken', amount: 62.5, category: 'Mobilität', date: TODAY });
    expect(one('Idee: Schlittschuhlaufen')).toMatchObject({ kind: 'idea', title: 'Schlittschuhlaufen', ideaWeather: 'outdoor' });
    expect(one('Lust auf Ramen kochen')).toMatchObject({ kind: 'idea', title: 'Ramen kochen', ideaCategory: 'cook' });
    expect(one('Handwerker 0171 5551234')).toMatchObject({ kind: 'note' });
    expect(one('Merken: WLAN Gäste heißt Tannenbaum')).toMatchObject({ kind: 'note', title: 'WLAN Gäste heißt Tannenbaum' });
  });

  it('verarbeitet mehrere Zeilen und Aufzählungen, ignoriert Leeres', () => {
    expect(parseCapture('- Milch kaufen\n\n• Morgen Altglas wegbringen\n   ', ctx).map((d) => d.kind)).toEqual(['shopping', 'task']);
    expect(parseCapture('  \n;\n', ctx)).toEqual([]);
  });

  it('ergänzt beim Ändern der Art, was fehlt', () => {
    const event = changeDraftKind(one('Handwerker 0171 5551234'), 'event', ctx);
    expect(event).toMatchObject({ kind: 'event', date: TODAY });
    expect(changeDraftKind(one('Tomaten'), 'task', ctx).kind).toBe('task');
  });
});

describe('Blasen', () => {
  it('berechnet den nächsten Termin auch nach langer Pause und am Monatsende', () => {
    expect(nextDueDate('weekly', '2026-12-22', TODAY)).toBe('2026-12-29');
    expect(nextDueDate('weekly', '2026-12-01', TODAY)).toBe('2026-12-29');
    expect(nextDueDate('weekly', '2026-12-25', TODAY)).toBe('2027-01-01');
    expect(nextDueDate('daily', '2026-12-01', TODAY)).toBe('2026-12-23');
    expect(nextDueDate('monthly', '2026-01-31', '2026-02-01')).toBe('2026-02-28');
    expect(nextDueDate('monthly', '2026-12-22', TODAY)).toBe('2027-01-22');
  });

  it('ordnet Titel der passenden Blase zu', () => {
    expect(matchResponsibility('Altpapier und Altglas wegbringen', bubbles)?.id).toBe('muell');
    expect(matchResponsibility('Buchclub', bubbles)).toBeNull();
  });

  it('lässt Blasen mit offenen Sachen wachsen und trennt Kopf von Händen', () => {
    const task = (id: string, title: string, dueDate: string, assigneeId: string | null): HouseholdTask => ({
      ...base, id, title, dueDate, assigneeId, area: 'Küche', frequency: 'once', done: false,
    });
    const load = computeHouseholdLoad({
      members: [leon, mira],
      responsibilities: bubbles,
      tasks: [
        task('a', 'Altglas wegbringen', TODAY, 'mira'),
        task('b', 'Müll rausbringen', '2026-12-20', 'leon'),
        task('c', 'Spülmaschine entkalken', '2027-03-01', 'leon'),
      ],
      events: [
        { ...base, id: 'oma', title: 'Oma (78)', date: '1948-12-25', allDay: true, category: 'birthday', note: '' },
      ],
      shopping: [{ ...base, id: 's', name: 'Milch', quantity: '', category: '', checked: false }],
      doneLog: [
        { ...base, id: 'd', taskId: 'x', title: 'x', area: '', memberId: 'leon', doneAt: '2026-12-21T12:00:00.000Z' },
      ],
      today: TODAY,
    });
    const points = Object.fromEntries(load.bubbles.map((b) => [b.id, b.mentalLoad]));
    expect(points).toEqual({ muell: 5, arzt: 2, geschenke: 5, einkauf: 6, fenster: 2 });
    expect(load.bubbles[0].items[0]).toMatchObject({ id: 'b', overdue: true });

    const [l, m] = load.people;
    expect([l.head, m.head]).toEqual([5, 13]);
    expect([l.hands, m.hands]).toEqual([2, 1]);
    expect(l.headPercent + m.headPercent).toBe(100);

    const swap = suggestSwap(load);
    expect(swap).toMatchObject({ from: { id: 'mira' }, to: { id: 'leon' }, bubble: { id: 'geschenke' }, percentAfter: 44 });
  });
});

describe('Aktionen über mehrere Bereiche', () => {
  let testDb: HaushaltDB;
  let counter = 0;
  const open = () => {
    counter += 1;
    testDb = new HaushaltDB(`flow-test-${counter}`);
    return testDb;
  };
  afterEach(async () => testDb.close());

  it('lässt wiederkehrende Aufgaben wiederkommen und nimmt Abhaken zurück', async () => {
    const db = open();
    const now = new Date(2026, 11, 22, 9);
    const task: HouseholdTask = { ...base, id: 't', title: 'Bad', area: 'Bad', frequency: 'weekly', dueDate: TODAY, done: false, assigneeId: 'mira' };
    await db.put('tasks', task);
    const { undo, nextDate } = await completeTask(task, 'leon', db, now);
    expect(nextDate).toBe('2026-12-29');
    expect(await db.get('tasks', 't')).toMatchObject({ done: false, dueDate: '2026-12-29' });
    expect(await db.getAll('doneLog')).toMatchObject([{ taskId: 't', memberId: 'leon' }]);
    await undo();
    expect(await db.get('tasks', 't')).toMatchObject({ done: false, dueDate: TODAY });
    expect(await db.getAll('doneLog')).toEqual([]);
  });

  it('weckt früher abgehakte wiederkehrende Aufgaben auf, einmalige nicht', async () => {
    const db = open();
    const done = { ...base, area: '', done: true, dueDate: '2026-12-01', lastCompletedAt: '2026-12-01T10:00:00.000Z' };
    await db.putMany('tasks', [
      { ...done, id: 'w', title: 'Blumen', frequency: 'weekly' },
      { ...done, id: 'o', title: 'Regal', frequency: 'once' },
    ]);
    expect(await reviveRecurringTasks(db)).toBe(1);
    expect(await db.get('tasks', 'w')).toMatchObject({ done: false, dueDate: '2026-12-08' });
    expect(await db.get('tasks', 'o')).toMatchObject({ done: true });
  });

  it('sortiert Abgeladenes in alle Bereiche ein und macht es gemeinsam rückgängig', async () => {
    const db = open();
    await db.put('notes', { ...base, id: 'zettel', text: 'alt' });
    const drafts = parseCapture(
      'Mittwoch 15 Uhr Zahnarzt\nMilch, Brot\nTanken 40 €\nIdee: Rodeln\nMorgen Müll rausbringen\nMerken: Zählernummer 123',
      ctx,
    );
    const undo = await saveCapture(drafts, 'zettel', db);
    const count = async () =>
      Promise.all((['calendarEvents', 'shoppingItems', 'transactions', 'ideas', 'tasks'] as const).map(async (s) => (await db.getAll(s)).length));
    expect(await count()).toEqual([1, 2, 1, 1, 1]);
    expect((await db.getAll('notes')).map((n) => n.text)).toEqual(['Zählernummer 123']);
    expect((await db.getAll('calendarEvents'))[0]).toMatchObject({ start: '15:00', end: '16:00', category: 'shared' });
    await undo();
    expect(await count()).toEqual([0, 0, 0, 0, 0]);
    expect((await db.getAll('notes')).map((n) => n.id)).toEqual(['zettel']);
  });
});

describe('Vorausdenken (computeHints)', () => {
  const input = (overrides: Partial<HintInput> = {}): HintInput => ({
    homesWaiting: 0,
    today: TODAY, hour: 9, me: leon, members: [leon, mira],
    load: computeHouseholdLoad({ members: [leon, mira], responsibilities: bubbles, tasks: [], events: overrides.events ?? [], shopping: [], doneLog: [], today: TODAY }),
    tasks: [], events: [], shopping: [], notes: [], ideas: [], checkins: [{ ...base, id: 'c', date: '2026-12-20', shares: [], doneCount: 0 }],
    budgets: [], transactions: [], ...overrides,
  });

  it('macht aus einem Geburtstag ohne Geschenk eine Aufgabe, aber nur einmal', () => {
    const events = [{ ...base, id: 'oma', title: 'Oma (78)', date: '1948-12-27', allDay: true, category: 'birthday' as const, note: '' }];
    const hint = computeHints(input({ events }))[0];
    expect(hint.action).toMatchObject({ type: 'createTask', title: 'Geschenk für Oma besorgen', dueDate: '2026-12-26', assigneeId: 'mira', responsibilityId: 'geschenke' });
    const tasks: HouseholdTask[] = [{ ...base, id: 't', title: 'Geschenk für Oma besorgen', area: '', frequency: 'once', dueDate: '', done: false }];
    expect(computeHints(input({ events, tasks })).some((h) => h.id.startsWith('birthday'))).toBe(false);
  });

  it('verrät niemandem das eigene Geschenk und legt dafür keine sichtbare Aufgabe an', () => {
    const events = [{
      ...base, id: 'b', title: 'Mira (31)', date: '1995-12-30', allDay: true, category: 'birthday' as const, note: '',
      gifts: [{ id: 'g', title: 'Espressokocher', status: 'Bestellt' as const }],
    }];
    const isBirthday = (h: { id: string }) => h.id.startsWith('birthday');
    expect(computeHints(input({ events, me: mira })).some(isBirthday)).toBe(false);
    expect(computeHints(input({ events, me: null })).some(isBirthday)).toBe(false);
    expect(computeHints(input({ events, me: leon })).find(isBirthday)?.action).toEqual({ type: 'navigate', moduleId: 'calendar' });
  });

  it('erinnert an die Wochenrunde, wenn die letzte sieben Tage her ist', () => {
    const has = (date: string) =>
      computeHints(input({ checkins: [{ ...base, id: 'c', date, shares: [], doneCount: 0 }] })).some((h) => h.moduleId === 'checkin');
    expect(has('2026-12-15')).toBe(true);
    expect(has('2026-12-16')).toBe(false);
  });
});

describe('Geschenk', () => {
  const gift = {
    to: 'Mira', from: 'Leon', message: 'Für dich 🎄\nmit „Anführungszeichen“ & Ümläuten',
    openFrom: '2026-12-24', slips: ['Rodeln', 'Käsefondue'],
  };

  it('übersteht den Weg durch den Link unverändert', () => {
    const link = buildGiftLink(gift, 'https://haushalt.example/#tasks');
    expect(link).toMatch(/^https:\/\/haushalt\.example\/#geschenk=[\w-]+$/);
    expect(readGiftFromHash(new URL(link).hash)).toEqual(gift);
    expect(decodeGift(encodeGift({ ...gift, slips: [] }))?.slips).toEqual([]);
  });

  it('weist kaputte Links ab und kürzt überlange Inhalte', () => {
    expect(readGiftFromHash('#geschenk=%%%')).toBeNull();
    expect(readGiftFromHash('#tasks')).toBeNull();
    expect(normalizeGift({ to: '  ' })).toBeNull();
    expect(normalizeGift({ to: 'x'.repeat(99), message: 'y'.repeat(999), slips: ['1', '2', '3', '4'], openFrom: 'bald' })).toMatchObject({
      to: 'x'.repeat(30), message: 'y'.repeat(600), slips: ['1', '2', '3'], openFrom: '',
    });
  });

  it('sperrt bis zum gewählten Tag', () => {
    expect(daysUntilOpen(gift, TODAY)).toBe(2);
    expect(daysUntilOpen(gift, '2026-12-24')).toBe(0);
    expect(nextChristmasEve('2026-12-26')).toBe('2027-12-24');
  });
});

describe('Beispieldaten', () => {
  it('füllen auch Kühlschrank, Protokoll und Wochenrunde', () => {
    const { stores } = createDemoBackup(new Date(2026, 11, 22, 10));
    expect(stores.notes?.length).toBeGreaterThan(0);
    expect(stores.doneLog?.length).toBeGreaterThan(0);
    expect((stores.tasks as HouseholdTask[]).some((t) => t.done && t.frequency !== 'once')).toBe(false);
  });
});

describe('Anteile und freie Abende', () => {
  it('rundet Anteile immer auf genau 100 %', () => {
    expect(toPercents([3, 5])).toEqual([38, 62]);
    expect(toPercents([1, 1, 1]).reduce((a, b) => a + b, 0)).toBe(100);
    expect(toPercents([0, 0])).toEqual([0, 0]);
  });

  it('plant eine Idee auf den nächsten freien Abend und nimmt sie zurück', async () => {
    const db = new HaushaltDB(`plan-${Math.random()}`);
    const base = { id: 'x', createdAt: '', updatedAt: '' };
    const busy = { ...base, title: 'Kino', date: '2026-12-22', allDay: false, start: '19:00', end: '22:00', category: 'shared' as const, note: '' };
    expect(nextFreeEvening([busy], '2026-12-22')).toBe('2026-12-23');

    const idea = { ...base, id: 'i1', title: 'Ramen kochen', category: 'cook' as const, weather: 'any' as const, done: false };
    await db.put('ideas', idea);
    const undo = await planIdea(idea, '2026-12-23', db);
    expect((await db.getAll('calendarEvents'))[0]).toMatchObject({ title: 'Ramen kochen', date: '2026-12-23' });
    expect((await db.get('ideas', 'i1'))?.done).toBe(true);
    await undo();
    expect(await db.getAll('calendarEvents')).toHaveLength(0);
    expect((await db.get('ideas', 'i1'))?.done).toBe(false);
  });
});
