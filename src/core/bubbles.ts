import type {
  CalendarEvent,
  DoneLogEntry,
  HouseholdMember,
  HouseholdTask,
  Responsibility,
  ShoppingItem,
  TaskFrequency,
} from './types';

/** So viele Tage voraus zählt eine offene Sache in die Blase */
export const LOAD_WINDOW_DAYS = 7;
/** Geburtstage werden früher relevant, weil Geschenke Vorlauf brauchen */
export const BIRTHDAY_WINDOW_DAYS = 14;
/** Höchstens so viele Punkte kommen durch offene Sachen zur Grundlast dazu */
export const MAX_LIVE_POINTS = 3;

/* ---------- Datums-Helfer (reine ISO-Tage, ohne Zeitzonen-Fallen) ---------- */

export function addDaysIso(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

export function diffDaysIso(fromIso: string, toIso: string): number {
  const toMs = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toMs(toIso) - toMs(fromIso)) / 86_400_000);
}

/** ISO-Zeitstempel → lokaler Kalendertag */
export function localDayOf(timestamp: string): string {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** Nächster Termin einer wiederkehrenden Aufgabe, immer nach `today` */
export function nextDueDate(frequency: TaskFrequency, dueDate: string, today: string): string {
  if (frequency === 'once') return dueDate;
  const start = dueDate || today;
  if (frequency === 'daily') return start > today ? addDaysIso(start, 1) : addDaysIso(today, 1);
  if (frequency === 'weekly') {
    const weeks = Math.max(1, Math.floor(diffDaysIso(start, today) / 7) + 1);
    return addDaysIso(start, weeks * 7);
  }
  const [y, m, d] = start.split('-').map(Number);
  for (let step = 1; ; step += 1) {
    const lastDay = new Date(Date.UTC(y, m - 1 + step + 1, 0)).getUTCDate();
    const next = new Date(Date.UTC(y, m - 1 + step, Math.min(d, lastDay)))
      .toISOString()
      .slice(0, 10);
    if (next > today) return next;
  }
}

/** Nächstes Vorkommen eines Geburtstags (Monat + Tag) ab `today` */
export function nextBirthday(dateIso: string, today: string): string {
  const monthDay = dateIso.slice(5);
  const year = Number(today.slice(0, 4));
  const thisYear = `${year}-${monthDay}`;
  return thisYear >= today ? thisYear : `${year + 1}-${monthDay}`;
}

/* ---------- Zuordnung: Welche Blase gehört zu welchem Titel? ---------- */

/** Themen verbinden Wörter aus dem Alltag mit Wörtern in Blasen-Titeln und -Notizen */
const TOPICS: readonly { item: RegExp; bubble: RegExp }[] = [
  { item: /geschenk|geburtstag|glückwunsch|einladung|karte schreiben|einpacken/, bubble: /geschenk|geburtstag/ },
  { item: /arzt|ärzt|vorsorge|impf|rezept|apotheke|physio|hno|kontrolltermin/, bubble: /arzt|gesund|vorsorge/ },
  { item: /\bauto|tüv|reifen|werkstatt|inspektion|tanken|ölwechsel/, bubble: /auto|fahrzeug/ },
  { item: /wäsche|waschen|waschmaschine|bügel|trockner|handtücher/, bubble: /wäsche/ },
  { item: /müll|tonne|altglas|altpapier|pfand|kompost|spülmaschine|küche|kühlschrank/, bubble: /müll|küche/ },
  { item: /steuer|vertr[aä]g|versicherung|strom|zähler|kündig|rechnung|überweis|bank/, bubble: /steuer|vertr[aä]g|finanz/ },
  { item: /fenster|putzen|saugen|wischen|staub|bad reinigen|aufräumen/, bubble: /fenster|putz|sauber|reinig/ },
  { item: /einkauf|essensplan|supermarkt|vorrät/, bubble: /einkauf|essensplan/ },
  { item: /backup|\bnas\b|wlan|router|drucker|update/, bubble: /backup|\bnas\b|technik|heimnetz/ },
  { item: /urlaub|reise|flug|hotel|ferienhaus/, bubble: /urlaub|reise/ },
  { item: /kita|schule|elternabend|hausaufgaben|kinder/, bubble: /kita|schule|kind/ },
  { item: /garten|balkon|blumen|gießen|rasen|pflanzen/, bubble: /garten|balkon|blumen|pflanz/ },
];

const STOP_WORDS = new Set(['und', 'der', 'die', 'das', 'den', 'für', 'mit', 'von', 'bei', 'zum', 'zur', 'neue', 'neuen', 'alle']);

function words(text: string): string[] {
  return text
    .toLocaleLowerCase('de')
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length >= 4 && !STOP_WORDS.has(word));
}

/** Findet die passende Blase zu einem Titel; `null`, wenn nichts eindeutig passt */
export function matchResponsibility<T extends Pick<Responsibility, 'id' | 'title' | 'notes'>>(
  title: string,
  responsibilities: readonly T[],
): T | null {
  const itemText = title.toLocaleLowerCase('de');
  const itemWords = words(title);
  let best: T | null = null;
  let bestScore = 0;

  for (const bubble of responsibilities) {
    const bubbleTitle = bubble.title.toLocaleLowerCase('de');
    const bubbleText = `${bubbleTitle} ${bubble.notes.toLocaleLowerCase('de')}`;
    let score = 0;
    for (const topic of TOPICS) {
      if (!topic.item.test(itemText)) continue;
      if (topic.bubble.test(bubbleTitle)) score += 4;
      else if (topic.bubble.test(bubbleText)) score += 2;
    }
    const titleWords = words(bubble.title);
    const noteWords = words(bubble.notes);
    for (const word of itemWords) {
      if (titleWords.includes(word)) score += 3;
      else if (noteWords.includes(word)) score += 1.5;
    }
    if (score > bestScore) {
      best = bubble;
      bestScore = score;
    }
  }
  return bestScore >= 1.5 ? best : null;
}

/* ---------- Lebende Last ---------- */

export type BubbleItemKind = 'task' | 'event' | 'birthday' | 'shopping';

export interface BubbleItem {
  id: string;
  kind: BubbleItemKind;
  title: string;
  /** Fälligkeit bzw. Termin (YYYY-MM-DD) oder leer */
  date: string;
  overdue: boolean;
  memberId: string | null;
}

export type LivingResponsibility = Omit<Responsibility, 'mentalLoad'> & {
  /** Grundlast + offene Sachen */
  mentalLoad: number;
  base: number;
  items: BubbleItem[];
};

export interface PersonLoad {
  member: HouseholdMember;
  /** Punkte aller getragenen Blasen */
  head: number;
  headPercent: number;
  /** Offene Aufgaben dieser Woche + erledigte der letzten 7 Tage */
  hands: number;
  handsPercent: number;
  handsOpen: number;
  handsDone: number;
}

export interface HouseholdLoad {
  bubbles: LivingResponsibility[];
  people: PersonLoad[];
  headTotal: number;
  /** Punkte in Blasen ohne Person */
  openHead: number;
}

export interface LoadInput {
  members: readonly HouseholdMember[];
  responsibilities: readonly Responsibility[];
  tasks: readonly HouseholdTask[];
  events: readonly CalendarEvent[];
  shopping: readonly ShoppingItem[];
  doneLog: readonly DoneLogEntry[];
  today: string;
}

/** Offene Aufgabe, die in den nächsten 7 Tagen ansteht (ohne Datum = jederzeit) */
export function isTaskThisWeek(task: HouseholdTask, today: string): boolean {
  if (task.done) return false;
  return !task.dueDate || task.dueDate <= addDaysIso(today, LOAD_WINDOW_DAYS);
}

/** Rundet Anteile so, dass sie zusammen genau 100 % ergeben */
export function toPercents(values: readonly number[]): number[] {
  const total = values.reduce((sum, value) => sum + value, 0);
  if (total === 0) return values.map(() => 0);
  const exact = values.map((value) => (value / total) * 100);
  const result = exact.map(Math.floor);
  const missing = 100 - result.reduce((sum, value) => sum + value, 0);
  exact
    .map((value, index) => ({ index, rest: value - Math.floor(value) }))
    .sort((a, b) => b.rest - a.rest)
    .slice(0, missing)
    .forEach(({ index }) => {
      result[index] += 1;
    });
  return result;
}

export function computeHouseholdLoad(input: LoadInput): HouseholdLoad {
  const { members, responsibilities, tasks, events, shopping, doneLog, today } = input;
  const horizon = addDaysIso(today, LOAD_WINDOW_DAYS);
  const memberIds = new Set(members.map((m) => m.id));
  const itemsByBubble = new Map<string, BubbleItem[]>(responsibilities.map((r) => [r.id, []]));

  const place = (explicitId: string | null | undefined, matchText: string, item: BubbleItem) => {
    const target =
      explicitId && itemsByBubble.has(explicitId)
        ? explicitId
        : matchResponsibility(matchText, responsibilities)?.id;
    if (target) itemsByBubble.get(target)?.push(item);
  };

  for (const task of tasks) {
    if (!isTaskThisWeek(task, today)) continue;
    place(task.responsibilityId, task.title, {
      id: task.id,
      kind: 'task',
      title: task.title,
      date: task.dueDate,
      overdue: Boolean(task.dueDate) && task.dueDate < today,
      memberId: task.assigneeId ?? null,
    });
  }

  for (const event of events) {
    if (event.category === 'birthday') {
      const date = nextBirthday(event.date, today);
      if (date > addDaysIso(today, BIRTHDAY_WINDOW_DAYS)) continue;
      if ((event.gifts ?? []).some((gift) => gift.status === 'Verpackt')) continue;
      place(event.responsibilityId, 'Geburtstag Geschenk', {
        id: event.id,
        kind: 'birthday',
        title: event.title,
        date,
        overdue: false,
        memberId: null,
      });
      continue;
    }
    if (event.category === 'work' || event.date < today || event.date > horizon) continue;
    place(event.responsibilityId, event.title, {
      id: event.id,
      kind: 'event',
      title: event.title,
      date: event.date,
      overdue: false,
      memberId: event.memberId ?? null,
    });
  }

  const openShopping = shopping.filter((item) => !item.checked).length;
  if (openShopping > 0) {
    place(null, 'Einkauf', {
      id: 'shopping-list',
      kind: 'shopping',
      title: `${openShopping} Artikel auf der Einkaufsliste`,
      date: '',
      overdue: false,
      memberId: null,
    });
  }

  const bubbles: LivingResponsibility[] = responsibilities.map((bubble) => {
    const items = (itemsByBubble.get(bubble.id) ?? []).sort((a, b) =>
      (a.date || '9999').localeCompare(b.date || '9999'),
    );
    return {
      ...bubble,
      base: bubble.mentalLoad,
      mentalLoad: bubble.mentalLoad + Math.min(MAX_LIVE_POINTS, items.length),
      items,
    };
  });

  const since = addDaysIso(today, -LOAD_WINDOW_DAYS + 1);
  const headTotal = bubbles.reduce((sum, b) => sum + b.mentalLoad, 0);
  const raw = members.map((member) => {
    const head = bubbles
      .filter((b) => b.ownerId === member.id)
      .reduce((sum, b) => sum + b.mentalLoad, 0);
    const handsOpen = tasks.filter(
      (t) => t.assigneeId === member.id && isTaskThisWeek(t, today),
    ).length;
    const handsDone = doneLog.filter(
      (entry) => entry.memberId === member.id && localDayOf(entry.doneAt) >= since,
    ).length;
    return { member, head, handsOpen, handsDone, hands: handsOpen + handsDone };
  });
  const headPercents = toPercents(raw.map((p) => p.head));
  const handsPercents = toPercents(raw.map((p) => p.hands));

  return {
    bubbles,
    headTotal,
    openHead: bubbles
      .filter((b) => !b.ownerId || !memberIds.has(b.ownerId))
      .reduce((sum, b) => sum + b.mentalLoad, 0),
    people: raw.map((p, index) => ({
      ...p,
      headPercent: headPercents[index],
      handsPercent: handsPercents[index],
    })),
  };
}

export interface SwapSuggestion {
  bubble: LivingResponsibility;
  from: HouseholdMember;
  to: HouseholdMember;
  /** Anteil der abgebenden Person danach */
  percentAfter: number;
}

/** Schlägt genau eine Blase vor, deren Abgabe die Kopf-Verteilung am besten ausgleicht */
export function suggestSwap(load: HouseholdLoad, minGapPercent = 10): SwapSuggestion | null {
  if (load.people.length < 2) return null;
  const sorted = [...load.people].sort((a, b) => b.head - a.head);
  const heavy = sorted[0];
  const light = sorted[sorted.length - 1];
  if (heavy.headPercent - light.headPercent < minGapPercent) return null;

  const gap = heavy.head - light.head;
  const candidates = load.bubbles
    .filter((b) => b.ownerId === heavy.member.id)
    .map((bubble) => ({ bubble, rest: Math.abs(gap - 2 * bubble.mentalLoad) }))
    .filter((c) => c.rest < gap)
    .sort((a, b) => a.rest - b.rest || a.bubble.title.localeCompare(b.bubble.title, 'de'));
  const best = candidates[0]?.bubble;
  if (!best) return null;

  const carried = load.people.reduce((sum, p) => sum + p.head, 0);
  return {
    bubble: best,
    from: heavy.member,
    to: light.member,
    percentAfter: Math.round(((heavy.head - best.mentalLoad) / carried) * 100),
  };
}

/** Nächster Abend ohne Termin nach 18 Uhr; Fallback ist heute in einer Woche */
export function nextFreeEvening(events: readonly CalendarEvent[], today: string): string {
  for (let offset = 0; offset < 7; offset += 1) {
    const day = addDaysIso(today, offset);
    const busy = events.some(
      (e) => e.date === day && e.category !== 'birthday' && !e.allDay && (e.end ?? e.start ?? '') > '18:00',
    );
    if (!busy) return day;
  }
  return addDaysIso(today, 7);
}
