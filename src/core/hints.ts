import { computeMonthlyBudgetOverview } from '../modules/budgets/budgetMath';
import { addDaysIso, diffDaysIso, nextBirthday, suggestSwap } from './bubbles';
import type { HouseholdLoad } from './bubbles';
import type {
  BudgetPot,
  CalendarEvent,
  CheckIn,
  FridgeNote,
  HouseholdMember,
  HouseholdTask,
  IdeaItem,
  ShoppingItem,
  Transaction,
} from './types';

/** Vorausdenken: aus dem Zustand des Haushalts wird ein Hinweis mit genau einer Aktion */

export type HintAction =
  | { type: 'navigate'; moduleId: string }
  | { type: 'createTask'; title: string; dueDate: string; responsibilityId: string | null; assigneeId: string | null }
  | { type: 'claimTask'; taskId: string }
  | { type: 'giveBubble'; bubbleId: string; toMemberId: string };

export interface Hint {
  id: string;
  /** Bereich, dessen Begleiter den Hinweis ausspricht */
  moduleId: string;
  text: string;
  actionLabel: string;
  action: HintAction;
}

export interface HintInput {
  today: string;
  /** Stunde 0–23, für den Feierabend-Hinweis */
  hour: number;
  me: HouseholdMember | null;
  members: readonly HouseholdMember[];
  load: HouseholdLoad;
  tasks: readonly HouseholdTask[];
  events: readonly CalendarEvent[];
  shopping: readonly ShoppingItem[];
  notes: readonly FridgeNote[];
  ideas: readonly IdeaItem[];
  checkins: readonly CheckIn[];
  budgets: readonly BudgetPot[];
  transactions: readonly Transaction[];
  homesWaiting: number;
}

function inDays(days: number): string {
  if (days === 0) return 'heute';
  if (days === 1) return 'morgen';
  return `in ${days} Tagen`;
}

function mentionsName(text: string, name: string): boolean {
  return text
    .toLocaleLowerCase('de')
    .split(/[^\p{L}\p{N}]+/u)
    .includes(name.toLocaleLowerCase('de'));
}

function birthdayHints(input: HintInput): Hint[] {
  const { events, today, me, members, load, tasks } = input;
  const hints: Hint[] = [];
  for (const event of events) {
    if (event.category !== 'birthday') continue;
    const date = nextBirthday(event.date, today);
    const days = diffDaysIso(today, date);
    if (days > 14) continue;
    // Überraschung schützen: nie der Person selbst (oder im Gast-Modus) zeigen
    const birthdayMember = members.find((m) => mentionsName(event.title, m.name));
    if (birthdayMember && (!me || birthdayMember.id === me.id)) continue;

    const gifts = event.gifts ?? [];
    if (gifts.some((g) => g.status === 'Verpackt')) continue;
    const ordered = gifts.find((g) => g.status === 'Bestellt');
    const name = event.title.replace(/\s*\(\d+\)\s*$/, '');
    const taskTitle = ordered ? `${ordered.title} für ${name} einpacken` : `Geschenk für ${name} besorgen`;
    if (tasks.some((t) => !t.done && t.title === taskTitle)) continue;

    const text = ordered
      ? `${name} hat ${inDays(days)} Geburtstag. „${ordered.title}“ ist noch nicht eingepackt.`
      : `${name} hat ${inDays(days)} Geburtstag und es gibt noch kein Geschenk.`;
    const bubble = load.bubbles.find((b) => b.items.some((i) => i.id === event.id)) ?? null;
    hints.push({
      id: `birthday:${event.id}:${date}:${ordered ? 'pack' : 'buy'}`,
      moduleId: 'calendar',
      text,
      // Bei Haushaltsmitgliedern keine Aufgabe anlegen: Die Liste sehen alle.
      actionLabel: birthdayMember ? 'Im Kalender ansehen' : 'Als Aufgabe merken',
      action: birthdayMember
        ? { type: 'navigate', moduleId: 'calendar' }
        : {
            type: 'createTask',
            title: taskTitle,
            dueDate: days > 1 ? addDaysIso(date, -1) : today,
            responsibilityId: bubble?.id ?? null,
            assigneeId: bubble?.ownerId ?? me?.id ?? null,
          },
    });
  }
  return hints;
}

export function computeHints(input: HintInput): Hint[] {
  const { today, hour, me, members, load, tasks, events, shopping, notes, ideas, checkins } = input;
  const hints: Hint[] = birthdayHints(input);
  const memberIds = new Set(members.map((m) => m.id));

  if (me) {
    const unclaimed = tasks
      .filter((t) => !t.done && t.dueDate && t.dueDate <= addDaysIso(today, 7))
      .filter((t) => !t.assigneeId || !memberIds.has(t.assigneeId))
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
    if (unclaimed) {
      hints.push({
        id: `unclaimed:${unclaimed.id}:${unclaimed.dueDate}`,
        moduleId: 'tasks',
        text: `„${unclaimed.title}“ steht an, aber niemand hat es übernommen.`,
        actionLabel: 'Ich mach das',
        action: { type: 'claimTask', taskId: unclaimed.id },
      });
    }
  }

  const swap = suggestSwap(load);
  if (swap) {
    hints.push({
      id: `swap:${swap.bubble.id}:${swap.to.id}`,
      moduleId: 'mentalload',
      text: `${swap.from.name} trägt gerade ${load.people.find((p) => p.member.id === swap.from.id)?.headPercent} % im Kopf. „${swap.bubble.title}“ könnte zu ${swap.to.name}.`,
      actionLabel: 'Blase abgeben',
      action: { type: 'giveBubble', bubbleId: swap.bubble.id, toMemberId: swap.to.id },
    });
  }

  const orphan = load.bubbles.find((b) => !b.ownerId || !memberIds.has(b.ownerId));
  if (orphan && members.length > 0) {
    hints.push({
      id: `orphan:${orphan.id}`,
      moduleId: 'mentalload',
      text: `Um „${orphan.title}“ kümmert sich noch niemand.`,
      actionLabel: 'Verteilen',
      action: { type: 'navigate', moduleId: 'mentalload' },
    });
  }

  const month = today.slice(0, 7);
  const over = computeMonthlyBudgetOverview(input.budgets, input.transactions, month).items.find(
    (item) => item.state === 'over',
  );
  if (over) {
    hints.push({
      id: `budget:${over.pot.id}:${month}`,
      moduleId: 'finance',
      text: `Das Budget „${over.pot.title}“ ist diesen Monat überzogen.`,
      actionLabel: 'Budgets öffnen',
      action: { type: 'navigate', moduleId: 'budgets' },
    });
  }

  const openShopping = shopping.filter((item) => !item.checked).length;
  const shoppingPlanned =
    tasks.some((t) => !t.done && /einkauf/i.test(t.title)) ||
    events.some((e) => e.date >= today && e.date <= addDaysIso(today, 3) && /einkauf/i.test(e.title));
  if (openShopping >= 5 && !shoppingPlanned) {
    const owner = load.bubbles.find((b) => b.items.some((i) => i.kind === 'shopping'));
    hints.push({
      id: `shopping:${today}`,
      moduleId: 'shopping',
      text: `${openShopping} Artikel warten auf der Einkaufsliste, aber kein Einkauf ist geplant.`,
      actionLabel: 'Für morgen einplanen',
      action: {
        type: 'createTask',
        title: 'Einkaufen gehen',
        dueDate: addDaysIso(today, 1),
        responsibilityId: owner?.id ?? null,
        assigneeId: me?.id ?? null,
      },
    });
  }

  const lastCheckin = checkins.map((c) => c.date).sort().at(-1);
  const checkinDue = !lastCheckin || diffDaysIso(lastCheckin, today) >= 7;
  if (members.length > 1 && load.bubbles.length > 0 && checkinDue) {
    hints.push({
      id: `checkin:${today}`,
      moduleId: 'checkin',
      text:
        notes.length > 0
          ? `Zeit für eure Wochenrunde. ${notes.length === 1 ? 'Ein Zettel hängt' : `${notes.length} Zettel hängen`} noch am Kühlschrank.`
          : 'Zeit für eure Wochenrunde.',
      actionLabel: 'Wochenrunde starten',
      action: { type: 'navigate', moduleId: 'checkin' },
    });
  }

  if (me && input.homesWaiting > 0) {
    hints.push({
      id: `homes:${today}`,
      moduleId: 'homes',
      text: input.homesWaiting === 1 ? 'Ein Hof möchte dich kennenlernen.' : `${input.homesWaiting} Höfe möchten dich kennenlernen.`,
      actionLabel: 'Loswischen',
      action: { type: 'navigate', moduleId: 'homes' },
    });
  }

  const eveningBusy = events.some(
    (e) => e.date === today && e.category !== 'work' && !e.allDay && (e.end ?? e.start ?? '') > '18:00',
  );
  if (hour >= 14 && !eveningBusy && ideas.some((idea) => !idea.done)) {
    hints.push({
      id: `evening:${today}`,
      moduleId: 'ideas',
      text: 'Heute Abend ist noch frei.',
      actionLabel: 'Zettel aus dem Glas ziehen',
      action: { type: 'navigate', moduleId: 'ideas' },
    });
  }

  return hints;
}

/* ---------- „Später“: Hinweise auf diesem Gerät zurückstellen ---------- */

const SNOOZE_KEY = 'haushaltsplaner.hints.snoozed';
const SNOOZE_DAYS = 2;

export function readSnoozedHints(today: string): Record<string, string> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(SNOOZE_KEY) ?? '{}');
    if (typeof parsed !== 'object' || parsed === null) return {};
    return Object.fromEntries(
      Object.entries(parsed as Record<string, string>).filter(([, until]) => until > today),
    );
  } catch {
    return {};
  }
}

export function snoozeHint(id: string, today: string): Record<string, string> {
  const next = { ...readSnoozedHints(today), [id]: addDaysIso(today, SNOOZE_DAYS) };
  try {
    localStorage.setItem(SNOOZE_KEY, JSON.stringify(next));
  } catch {
    // Ohne Speicher gilt „Später“ nur bis zum Neuladen
  }
  return next;
}
