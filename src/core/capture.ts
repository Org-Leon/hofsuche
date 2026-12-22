import { addDaysIso, matchResponsibility } from './bubbles';
import type { HouseholdMember, IdeaCategory, IdeaWeather, Responsibility, TaskFrequency } from './types';

/**
 * „Abladen“: macht aus frei getippten Zeilen Vorschläge für Aufgaben, Einkauf, Termine,
 * Ausgaben, Ideen und Zettel. Läuft vollständig lokal und ohne KI-Dienst.
 */

export const CAPTURE_KINDS = ['task', 'shopping', 'event', 'expense', 'idea', 'note'] as const;
export type CaptureKind = (typeof CAPTURE_KINDS)[number];

export interface CaptureDraft {
  /** Stabil je Eingabestelle, damit Korrekturen beim Weitertippen erhalten bleiben */
  key: string;
  raw: string;
  kind: CaptureKind;
  title: string;
  date: string; // YYYY-MM-DD oder leer
  time: string; // HH:MM oder leer
  endTime: string;
  frequency: TaskFrequency;
  memberId: string | null;
  responsibilityId: string | null;
  quantity: string;
  category: string;
  amount: number;
  birthday: boolean;
  ideaCategory: IdeaCategory;
  ideaWeather: IdeaWeather;
}

export interface CaptureContext {
  today: string;
  members: readonly HouseholdMember[];
  responsibilities: readonly Responsibility[];
  /** Person für „ich“ */
  activeMemberId?: string | null;
}

const WEEKDAYS: Record<string, number> = {
  sonntag: 0, montag: 1, dienstag: 2, mittwoch: 3, donnerstag: 4, freitag: 5, samstag: 6, sonnabend: 6,
};
const WEEKDAY_PATTERN = 'montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonnabend|sonntag';
const MONTHS = ['januar', 'februar', 'märz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'];
const NUMBER_WORDS: Record<string, number> = {
  einem: 1, einer: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, zehn: 10, vierzehn: 14,
};

/** Grenzen, die auch vor und nach Umlauten funktionieren (\b kennt kein ä/ö/ü) */
const START = '(?<![\\p{L}\\p{N}])';
const END = '(?![\\p{L}\\p{N}])';
const re = (source: string) => new RegExp(`${START}(?:${source})${END}`, 'iu');

/** Warengruppen für die Einkaufsliste; Reihenfolge entscheidet bei Überschneidungen */
const GROCERIES: readonly { category: string; words: readonly string[] }[] = [
  { category: 'Bäckerei', words: ['brot', 'brötchen', 'toast', 'croissant', 'croissants', 'baguette', 'brezeln', 'kuchen'] },
  { category: 'Obst & Gemüse', words: ['apfel', 'äpfel', 'banane', 'bananen', 'tomate', 'tomaten', 'gurke', 'gurken', 'paprika', 'zwiebel', 'zwiebeln', 'knoblauch', 'kartoffeln', 'salat', 'möhren', 'karotten', 'zitrone', 'zitronen', 'orangen', 'mandarinen', 'birnen', 'trauben', 'beeren', 'avocado', 'avocados', 'brokkoli', 'spinat', 'pilze', 'champignons', 'zucchini', 'lauch', 'ingwer', 'kräuter', 'basilikum', 'obst', 'gemüse', 'rotkohl'] },
  { category: 'Kühlregal', words: ['milch', 'hafermilch', 'butter', 'käse', 'joghurt', 'quark', 'sahne', 'eier', 'ei', 'wurst', 'schinken', 'hackfleisch', 'hähnchen', 'fleisch', 'fisch', 'lachs', 'tofu', 'mozzarella', 'parmesan', 'feta', 'frischkäse', 'hefe', 'schmand', 'hummus'] },
  { category: 'Drogerie', words: ['shampoo', 'duschgel', 'zahnpasta', 'zahnbürste', 'klopapier', 'toilettenpapier', 'taschentücher', 'küchenrolle', 'spülmittel', 'spülmaschinentabs', 'waschmittel', 'seife', 'windeln', 'deo', 'creme', 'müllbeutel', 'schwämme', 'pflaster', 'kerzen', 'geschenkpapier'] },
  { category: 'Vorrat', words: ['nudeln', 'reis', 'mehl', 'zucker', 'salz', 'öl', 'olivenöl', 'essig', 'kaffee', 'kaffeebohnen', 'tee', 'müsli', 'haferflocken', 'linsen', 'bohnen', 'kichererbsen', 'honig', 'marmelade', 'schokolade', 'chips', 'kekse', 'nüsse', 'mandeln', 'wasser', 'saft', 'bier', 'wein', 'glühwein', 'cola', 'pesto', 'ketchup', 'senf', 'brühe', 'backpulver', 'eis', 'pizza', 'couscous', 'zimt'] },
];
const GROCERY_CATEGORY = new Map(
  GROCERIES.flatMap((group) => group.words.map((word) => [word, group.category] as const)),
);

const EXPENSE_CATEGORIES: readonly { category: string; pattern: RegExp }[] = [
  { category: 'Lebensmittel', pattern: /einkauf|bäcker|supermarkt|rewe|edeka|aldi|lidl|penny|netto|alnatura|denns|markt|lebensmittel/i },
  { category: 'Mobilität', pattern: /tank|bahn|ticket|taxi|bus|parken|fahrrad|sprit|werkstatt/i },
  { category: 'Freizeit', pattern: /kino|restaurant|essen gehen|café|cafe|konzert|bar\b|theater|museum|pizzeria|imbiss/i },
  { category: 'Wohnen', pattern: /miete|strom|gas\b|internet|möbel|ikea|baumarkt/i },
];

const EVENT_WORDS = /arzt|ärzt|termin|treffen|besuch|friseur|elternabend|konzert|party|feier|kino|theater|hochzeit|meeting|essen (?:bei|mit)|abendessen|frühstück mit|brunch|training|kurs|physio|abholung|handwerker|übergabe|einladung/iu;
const IDEA_WORDS = re('wir könnten(?: mal)?|lust auf|mal wieder|irgendwann(?: mal)?|wäre schön|wollten? (?:wir )?(?:schon )?(?:immer )?mal');
const SHOPPING_VERBS = re('einkaufen|kaufen|mitbringen|nachkaufen|brauchen wir|wir brauchen|brauchen|fehlt|fehlen|ist leer|sind leer|ist alle|sind alle|leer');
const NOT_GROCERY = /geschenk(?!papier)|ticket|karte|auto|möbel|gutschein/iu;
const QUANTITY = /^(\d+(?:[.,]\d+)?\s*(?:x|×|kg|g|l|ml|liter|stück|packung(?:en)?|pkg|dosen?|flaschen?|gläser|glas|bund|netz|kasten|beutel|tafeln?)?)\s+(?=\p{L})/iu;

function weekdayDate(name: string, today: string): string {
  const [y, m, d] = today.split('-').map(Number);
  const current = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const delta = (WEEKDAYS[name.toLocaleLowerCase('de')] - current + 7) % 7;
  return addDaysIso(today, delta === 0 ? 7 : delta);
}

function validDate(year: number, month: number, day: number): string | null {
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.toISOString().slice(0, 10);
}

/** Datum ohne Jahr: das nächste Vorkommen ab heute */
function upcomingDate(month: number, day: number, today: string): string | null {
  const year = Number(today.slice(0, 4));
  const candidate = validDate(year, month, day);
  if (candidate && candidate >= today) return candidate;
  return validDate(year + 1, month, day) ?? candidate;
}

function clockTime(hour: string, minute?: string): string | null {
  const h = Number(hour);
  const m = Number(minute ?? 0);
  if (h > 23 || m > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Zieht einen Treffer aus dem Text heraus und liefert die Fundgruppen */
function take(state: { text: string }, pattern: RegExp): RegExpExecArray | null {
  const match = pattern.exec(state.text);
  if (!match) return null;
  state.text = `${state.text.slice(0, match.index)} ${state.text.slice(match.index + match[0].length)}`
    .replace(/\s+/g, ' ')
    .trim();
  return match;
}

function takeMember(state: { text: string }, ctx: CaptureContext): string | null {
  for (const member of ctx.members) {
    const name = member.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (take(state, new RegExp(`@${name}${END}`, 'iu'))) return member.id;
    if (take(state, new RegExp(`^${name}\\s*(?::|soll(?:te)?${END}|muss${END}|macht${END}|kümmert sich um${END})\\s*`, 'iu'))) {
      return member.id;
    }
  }
  if (ctx.activeMemberId && take(state, /^ich (?:muss|soll(?:te)?|mache?|will)(?![\p{L}\p{N}])\s*/iu)) {
    return ctx.activeMemberId;
  }
  return null;
}

function takeRecurrence(state: { text: string }, today: string): { frequency: TaskFrequency; date: string } | null {
  const everyDay = take(state, re(`(?:jeden|jede) (${WEEKDAY_PATTERN})|(${WEEKDAY_PATTERN})s`));
  if (everyDay) return { frequency: 'weekly', date: weekdayDate(everyDay[1] ?? everyDay[2], today) };
  if (take(state, re('täglich|jeden tag'))) return { frequency: 'daily', date: today };
  if (take(state, re('wöchentlich|jede woche'))) return { frequency: 'weekly', date: '' };
  if (take(state, re('monatlich|jeden monat'))) return { frequency: 'monthly', date: '' };
  return null;
}

function takeDate(state: { text: string }, today: string): string {
  const numeric = take(state, /(?<![\d.,])(?:am |bis (?:zum )?)?(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})?(?![\d€])/iu);
  if (numeric) {
    const [, day, month, year] = numeric;
    const resolved = year
      ? validDate(Number(year.length === 2 ? `20${year}` : year), Number(month), Number(day))
      : upcomingDate(Number(month), Number(day), today);
    if (resolved) return resolved;
  }
  const named = take(state, re(`(?:am |bis (?:zum )?)?(\\d{1,2})\\.? (${MONTHS.join('|')})(?: (\\d{4}))?`));
  if (named) {
    const month = MONTHS.indexOf(named[2].toLocaleLowerCase('de')) + 1;
    const resolved = named[3]
      ? validDate(Number(named[3]), month, Number(named[1]))
      : upcomingDate(month, Number(named[1]), today);
    if (resolved) return resolved;
  }
  if (take(state, re('(?:bis )?übermorgen'))) return addDaysIso(today, 2);
  if (take(state, re('(?:bis )?morgen(?! früh)'))) return addDaysIso(today, 1);
  if (take(state, re('morgen früh'))) return addDaysIso(today, 1);
  if (take(state, re('(?:bis )?heute(?: abend| nachmittag| mittag| noch)?'))) return today;
  const relative = take(state, re('in (\\d{1,2}|einem|einer|zwei|drei|vier|fünf|sechs|sieben|acht|zehn|vierzehn) (tag|tagen|woche|wochen)'));
  if (relative) {
    const amount = NUMBER_WORDS[relative[1].toLocaleLowerCase('de')] ?? Number(relative[1]);
    return addDaysIso(today, /^woche/i.test(relative[2]) ? amount * 7 : amount);
  }
  if (take(state, re('nächste woche'))) return addDaysIso(weekdayDate('montag', today), 0);
  if (take(state, re('am wochenende|dieses wochenende'))) return weekdayDate('samstag', today);
  const weekday = take(state, re(`(?:am |bis |nächsten |kommenden |diesen )*(${WEEKDAY_PATTERN})`));
  if (weekday) return weekdayDate(weekday[1], today);
  return '';
}

function takeTime(state: { text: string }): { start: string; end: string } {
  const range = take(state, /(?<!\d)(?:von )?(\d{1,2})(?:[:.](\d{2}))?\s*(?:uhr)?\s*(?:-|–|bis)\s*(\d{1,2})(?:[:.](\d{2}))?\s*uhr/iu);
  if (range) {
    const start = clockTime(range[1], range[2]);
    const end = clockTime(range[3], range[4]);
    if (start && end) return { start, end };
  }
  const single =
    take(state, /(?<!\d)(?:um |ab |gegen )?(\d{1,2})[:.](\d{2})\s*uhr/iu) ??
    take(state, /(?<!\d)(?:um |ab |gegen )?(\d{1,2})\s*uhr(?: (\d{2}))?/iu) ??
    take(state, /(?<![\d.,])(?:um |ab |gegen )?(\d{1,2}):(\d{2})(?!\d)/iu) ??
    take(state, /(?<![\p{L}\d])um (\d{1,2})(?![\d.,])/iu);
  const start = single ? clockTime(single[1], single[2]) : null;
  return { start: start ?? '', end: '' };
}

function tidyTitle(text: string): string {
  const cleaned = text
    .replace(/\s+([,.!?])/g, '$1')
    .replace(/^[\s,;:.\-–•*]+|[\s,;:\-–]+$/g, '')
    .replace(/^(?:wir müssen|ich muss|muss(?:en)?|bitte|noch)\s+/i, '')
    .replace(/\s+(?:muss|müssen)$/i, '')
    .replace(/\s+(?:am|um|bis|ab)$/i, '')
    .trim();
  return cleaned ? cleaned[0].toLocaleUpperCase('de') + cleaned.slice(1) : '';
}

function groceryCategory(text: string): string | null {
  for (const word of text.toLocaleLowerCase('de').split(/[^\p{L}]+/u)) {
    const hit = GROCERY_CATEGORY.get(word);
    if (hit) return hit;
  }
  return null;
}

/** Kurzer Eintrag mit bekanntem Lebensmittel, aber kein Tun-Wort wie „Eier kochen“ */
function isGrocery(part: string): boolean {
  const name = part.replace(QUANTITY, '');
  if (name.split(/\s+/).length > 3 || !groceryCategory(name)) return false;
  return !/\s\p{Ll}+(?:en|ern|eln)$/u.test(name);
}

function splitGroceries(text: string): string[] {
  return text.split(/\s*(?:,(?!\d)|\+|&|(?<![\p{L}])und(?![\p{L}]))\s*/iu).map((part) => part.trim()).filter(Boolean);
}

function emptyDraft(raw: string, key: string): CaptureDraft {
  return {
    key, raw, kind: 'note', title: tidyTitle(raw), date: '', time: '', endTime: '', frequency: 'once',
    memberId: null, responsibilityId: null, quantity: '', category: 'Sonstiges', amount: 0,
    birthday: false, ideaCategory: 'date', ideaWeather: 'any',
  };
}

function guessIdeaCategory(text: string): IdeaCategory {
  if (/koch|back|pizza|essen|ramen|tapas/i.test(text)) return 'cook';
  if (/ausflug|wander|see|berg|fahren|stadt|markt|zoo|reise/i.test(text)) return 'trip';
  if (/spiel|film|serie|sofa|zuhause|puzzle/i.test(text)) return 'home';
  return 'date';
}

function guessIdeaWeather(text: string): IdeaWeather {
  if (/wander|spazier|see|berg|picknick|draußen|schlitt|rodel|grill|zoo/i.test(text)) return 'outdoor';
  if (/film|serie|sofa|koch|back|spiel|kino|museum|puzzle/i.test(text)) return 'indoor';
  return 'any';
}

function shoppingDrafts(parts: readonly string[], draft: CaptureDraft): CaptureDraft[] {
  return parts.map((part, partIndex) => {
    const quantity = QUANTITY.exec(part);
    return {
      ...draft,
      key: `${draft.key}.${partIndex}`,
      raw: part,
      kind: 'shopping' as const,
      title: tidyTitle(quantity ? part.slice(quantity[0].length) : part),
      quantity: quantity ? quantity[1].trim() : '',
      category: groceryCategory(part) ?? 'Sonstiges',
    };
  });
}

/** Reine Einkaufsliste: jeder Teil wird ein Artikel, auch unbekannte Waren */
export function parseShoppingList(text: string): CaptureDraft[] {
  return shoppingDrafts(splitGroceries(text), emptyDraft(text, '0')).filter((draft) => draft.title);
}

export function parseCaptureLine(line: string, index: number, ctx: CaptureContext): CaptureDraft[] {
  const raw = line.replace(/^\s*(?:[-–•*]|\[ ?\])\s+/, '').trim();
  if (!raw) return [];
  const draft = emptyDraft(raw, `${index}`);

  const noteMatch = /^(?:notiz|merken|zettel|info)\s*:\s*/i.exec(raw);
  if (noteMatch) return [{ ...draft, title: tidyTitle(raw.slice(noteMatch[0].length)) }];

  const ideaMatch = /^(?:idee|glas)\s*:\s*/i.exec(raw);
  if (ideaMatch || IDEA_WORDS.test(raw)) {
    const title = tidyTitle(ideaMatch ? raw.slice(ideaMatch[0].length) : raw.replace(IDEA_WORDS, ' ').replace(/\s+/g, ' '));
    return [{ ...draft, kind: 'idea', title: title || tidyTitle(raw), ideaCategory: guessIdeaCategory(raw), ideaWeather: guessIdeaWeather(raw) }];
  }

  const state = { text: raw };
  const memberId = takeMember(state, ctx);

  const money = take(state, /(?:für )?(\d{1,6}(?:[.,]\d{1,2})?)\s*(?:€|euro(?![\p{L}]))/iu);
  if (money) {
    const amount = Number(money[1].replace(',', '.'));
    const date = takeDate(state, ctx.today);
    const title = tidyTitle(state.text) || 'Ausgabe';
    return [{
      ...draft, kind: 'expense', title, amount, memberId,
      // Eine Ausgabe liegt nie in der Zukunft
      date: date && date <= ctx.today ? date : ctx.today,
      category: EXPENSE_CATEGORIES.find((c) => c.pattern.test(raw))?.category ?? 'Sonstiges',
    }];
  }

  const recurrence = takeRecurrence(state, ctx.today);
  const time = takeTime(state);
  let date = recurrence?.date || takeDate(state, ctx.today);
  const frequency = recurrence?.frequency ?? 'once';

  const hasShoppingVerb = SHOPPING_VERBS.test(state.text) && !NOT_GROCERY.test(state.text);
  const listText = hasShoppingVerb
    ? state.text.replace(SHOPPING_VERBS, ' ').replace(/^(?:der|die|das|wir)\s+/i, '').replace(/\s+/g, ' ').trim()
    : state.text;
  const parts = splitGroceries(listText);
  const allGroceries = parts.length > 0 && parts.every(isGrocery);
  if (!time.start && !recurrence && listText && (hasShoppingVerb || allGroceries)) {
    return shoppingDrafts(parts, draft);
  }

  const title = tidyTitle(state.text) || tidyTitle(raw);
  const bubble = matchResponsibility(title, ctx.responsibilities);
  const shared = { ...draft, title, date, memberId, responsibilityId: bubble?.id ?? null };

  if (/geburtstag/i.test(raw) && date && !/geschenk|kaufen|karte|besorgen|planen/i.test(raw)) {
    return [{ ...shared, kind: 'event', birthday: true, time: '', endTime: '' }];
  }
  if (!recurrence && (time.start || (date && EVENT_WORDS.test(title) && !/(?:vereinbaren|ausmachen|absagen|anrufen|buchen|planen|kaufen)$/i.test(title)))) {
    if (!date) date = ctx.today;
    return [{ ...shared, kind: 'event', date, time: time.start, endTime: time.end }];
  }

  const lastWord = title.split(/\s+/).at(-1) ?? '';
  const soundsLikeTask = /^\p{Ll}.*(?:en|ern|eln)$/u.test(lastWord) && title.includes(' ');
  if (recurrence || date || memberId || soundsLikeTask) {
    return [{
      ...shared, kind: 'task', frequency,
      date: date || (recurrence ? ctx.today : ''),
      memberId: memberId ?? bubble?.ownerId ?? null,
    }];
  }
  return [draft];
}

export function parseCapture(text: string, ctx: CaptureContext): CaptureDraft[] {
  return text
    .split(/\r?\n|;/)
    .flatMap((line, index) => parseCaptureLine(line, index, ctx))
    .filter((draft) => draft.title);
}

/** Ändert die Art eines Vorschlags und ergänzt, was die neue Art braucht */
export function changeDraftKind(draft: CaptureDraft, kind: CaptureKind, ctx: CaptureContext): CaptureDraft {
  const next: CaptureDraft = { ...draft, kind };
  if (kind === 'event' && !next.date) next.date = ctx.today;
  if (kind === 'expense') next.date = next.date && next.date <= ctx.today ? next.date : ctx.today;
  if (kind === 'shopping') next.category = groceryCategory(next.title) ?? 'Sonstiges';
  if (kind === 'expense') next.category = EXPENSE_CATEGORIES.find((c) => c.pattern.test(next.title))?.category ?? 'Sonstiges';
  if (kind === 'idea') {
    next.ideaCategory = guessIdeaCategory(next.title);
    next.ideaWeather = guessIdeaWeather(next.title);
  }
  if (kind === 'task' || kind === 'event') {
    const bubble = matchResponsibility(next.title, ctx.responsibilities);
    next.responsibilityId = next.responsibilityId ?? bubble?.id ?? null;
    if (kind === 'task') next.memberId = next.memberId ?? bubble?.ownerId ?? null;
  }
  return next;
}
