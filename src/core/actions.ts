import { computeMonthlyBudgetStatus } from '../modules/budgets/budgetMath';
import { getActiveAccountName } from './account';
import { localDayOf, nextDueDate } from './bubbles';
import type { CaptureDraft, CaptureKind } from './capture';
import { db } from './db';
import type { HaushaltDB } from './db';
import { createId, formatCurrency, formatMonthLabel, todayIso } from './format';
import { pushNotification } from './notifications';
import type { BaseRecord, HouseholdTask, IdeaItem, StoreName, StoreTypeMap, Transaction } from './types';

/** Gemeinsame Schreibvorgänge, die mehrere Bereiche gleichzeitig betreffen */

export type Undo = () => Promise<void>;

function stamp(): BaseRecord {
  const now = new Date().toISOString();
  return { id: createId(), createdAt: now, updatedAt: now };
}

async function patch<K extends StoreName>(
  store: K,
  id: string,
  changes: Partial<StoreTypeMap[K]>,
  targetDb: HaushaltDB,
): Promise<void> {
  const existing = await targetDb.get(store, id);
  if (!existing) return;
  await targetDb.put(store, { ...existing, ...changes, updatedAt: new Date().toISOString() });
}

/**
 * Hakt eine Aufgabe ab. Einmaliges ist danach erledigt, Wiederkehrendes springt
 * auf den nächsten Termin. Beides landet im Protokoll für „Hände“ und Danke.
 */
export async function completeTask(
  task: HouseholdTask,
  memberId: string | null,
  targetDb: HaushaltDB = db,
  now: Date = new Date(),
): Promise<{ undo: Undo; nextDate: string | null }> {
  const nowIso = now.toISOString();
  const recurring = task.frequency !== 'once';
  const nextDate = recurring ? nextDueDate(task.frequency, task.dueDate, todayIso(now)) : null;
  await patch(
    'tasks',
    task.id,
    recurring
      ? { done: false, dueDate: nextDate ?? '', lastCompletedAt: nowIso }
      : { done: true, lastCompletedAt: nowIso },
    targetDb,
  );
  const entry = {
    ...stamp(),
    taskId: task.id,
    title: task.title,
    area: task.area,
    memberId: memberId ?? task.assigneeId ?? null,
    doneAt: nowIso,
  };
  await targetDb.put('doneLog', entry);

  return {
    nextDate,
    undo: async () => {
      await patch(
        'tasks',
        task.id,
        { done: task.done, dueDate: task.dueDate, lastCompletedAt: task.lastCompletedAt },
        targetDb,
      );
      await targetDb.delete('doneLog', entry.id);
    },
  };
}

/** Holt eine erledigte einmalige Aufgabe zurück und entfernt den letzten Protokoll-Eintrag */
export async function reopenTask(task: HouseholdTask, targetDb: HaushaltDB = db): Promise<void> {
  await patch('tasks', task.id, { done: false, lastCompletedAt: undefined }, targetDb);
  const entries = (await targetDb.getAll('doneLog'))
    .filter((entry) => entry.taskId === task.id)
    .sort((a, b) => b.doneAt.localeCompare(a.doneAt));
  if (entries[0]) await targetDb.delete('doneLog', entries[0].id);
}

/** Altbestand: früher blieben wiederkehrende Aufgaben nach dem Abhaken für immer erledigt */
export async function reviveRecurringTasks(targetDb: HaushaltDB = db): Promise<number> {
  const stuck = (await targetDb.getAll('tasks')).filter((t) => t.done && t.frequency !== 'once');
  for (const task of stuck) {
    const completedOn = localDayOf(task.lastCompletedAt ?? task.updatedAt);
    await patch(
      'tasks',
      task.id,
      { done: false, dueDate: nextDueDate(task.frequency, task.dueDate, completedOn) },
      targetDb,
    );
  }
  return stuck.length;
}

/** Warnt, wenn eine Ausgabe ihr Monatsbudget überzieht */
export async function warnIfBudgetExceeded(tx: Transaction, targetDb: HaushaltDB = db): Promise<void> {
  if (tx.type !== 'expense') return;
  const month = tx.date.slice(0, 7);
  const [budgets, transactions] = await Promise.all([
    targetDb.getAll('budgets'),
    targetDb.getAll('transactions'),
  ]);
  for (const pot of budgets) {
    if (pot.kind !== 'monthly' || pot.category !== tx.category) continue;
    const status = computeMonthlyBudgetStatus(pot, transactions, month);
    if (status.state !== 'over') continue;
    await pushNotification(
      {
        moduleId: 'budgets',
        title: `Budget „${pot.title}“ überschritten`,
        detail: `${formatCurrency(status.spent)} von ${formatCurrency(pot.limit)} (${formatMonthLabel(month)})`,
        severity: 'warn',
        dedupeKey: `budget-over:${pot.id}:${month}`,
      },
      targetDb,
    );
  }
}

/** Bereich, in dem ein abgeladener Eintrag landet */
export const CAPTURE_TARGET: Record<CaptureKind, { store: StoreName; moduleId: string }> = {
  task: { store: 'tasks', moduleId: 'tasks' },
  shopping: { store: 'shoppingItems', moduleId: 'shopping' },
  event: { store: 'calendarEvents', moduleId: 'calendar' },
  expense: { store: 'transactions', moduleId: 'finance' },
  idea: { store: 'ideas', moduleId: 'ideas' },
  note: { store: 'notes', moduleId: 'overview' },
};

function plusOneHour(time: string): string {
  const [h, m] = time.split(':').map(Number);
  return h >= 23 ? '23:59' : `${String(h + 1).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

async function saveDraft(draft: CaptureDraft, targetDb: HaushaltDB): Promise<string> {
  const base = stamp();
  const authorName = getActiveAccountName();
  switch (draft.kind) {
    case 'task':
      await targetDb.put('tasks', {
        ...base, title: draft.title, area: 'Allgemein', frequency: draft.frequency,
        dueDate: draft.date, done: false, assigneeId: draft.memberId, responsibilityId: draft.responsibilityId,
      });
      break;
    case 'shopping':
      await targetDb.put('shoppingItems', {
        ...base, name: draft.title, quantity: draft.quantity, category: draft.category, checked: false, store: '', bio: false,
      });
      break;
    case 'event':
      await targetDb.put('calendarEvents', {
        ...base, title: draft.title, date: draft.date, note: '', responsibilityId: draft.responsibilityId,
        ...(draft.birthday
          ? { allDay: true, category: 'birthday' as const, gifts: [] }
          : {
              allDay: !draft.time,
              ...(draft.time ? { start: draft.time, end: draft.endTime > draft.time ? draft.endTime : plusOneHour(draft.time) } : {}),
              category: draft.memberId ? ('member' as const) : ('shared' as const),
              memberId: draft.memberId,
            }),
      });
      break;
    case 'expense': {
      const tx: Transaction = {
        ...base, type: 'expense', title: draft.title, amount: Math.round(draft.amount * 100) / 100,
        category: draft.category, date: draft.date, recurring: false,
      };
      await targetDb.put('transactions', tx);
      await warnIfBudgetExceeded(tx, targetDb);
      break;
    }
    case 'idea':
      await targetDb.put('ideas', {
        ...base, title: draft.title.slice(0, 70), category: draft.ideaCategory, weather: draft.ideaWeather, done: false, authorName,
      });
      break;
    case 'note':
      await targetDb.put('notes', { ...base, text: draft.title, authorName });
      break;
  }
  return base.id;
}

/** Speichert alle Vorschläge an ihrem Platz; `undo` nimmt alles gemeinsam zurück */
export async function saveCapture(
  drafts: readonly CaptureDraft[],
  noteId?: string,
  targetDb: HaushaltDB = db,
): Promise<Undo> {
  const saved: { store: StoreName; id: string }[] = [];
  for (const draft of drafts) {
    saved.push({ store: CAPTURE_TARGET[draft.kind].store, id: await saveDraft(draft, targetDb) });
  }
  const note = noteId ? await targetDb.get('notes', noteId) : undefined;
  if (note) await targetDb.delete('notes', note.id);

  return async () => {
    for (const { store, id } of saved) await targetDb.delete(store, id);
    if (note) await targetDb.put('notes', { ...note, updatedAt: new Date().toISOString() });
  };
}

/** Plant eine gezogene Idee als gemeinsamen Termin und hakt den Zettel ab */
export async function planIdea(idea: IdeaItem, date: string, targetDb: HaushaltDB = db): Promise<Undo> {
  const base = stamp();
  await targetDb.put('calendarEvents', {
    ...base, title: idea.title, date, allDay: false, start: '19:00', end: '21:00',
    category: 'shared', memberId: null, note: 'Aus dem Ideen-Glas',
  });
  await patch('ideas', idea.id, { done: true, doneAt: base.createdAt }, targetDb);
  return async () => {
    await targetDb.delete('calendarEvents', base.id);
    await patch('ideas', idea.id, { done: false, doneAt: undefined }, targetDb);
  };
}
