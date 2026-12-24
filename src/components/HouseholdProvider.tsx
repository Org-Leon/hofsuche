import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useAccount } from '../core/account';
import { reviveRecurringTasks } from '../core/actions';
import { computeHouseholdLoad } from '../core/bubbles';
import { db } from '../core/db';
import { createId, todayIso } from '../core/format';
import { computeHints, readSnoozedHints, snoozeHint as persistSnooze } from '../core/hints';
import type { Hint } from '../core/hints';
import { normalizeCriteria, rateHomes, swipeDeck } from '../core/homes';
import { HouseholdContext } from '../core/household';
import type { HouseholdState } from '../core/household';
import { showToast } from '../core/toast';
import { useCollection } from '../core/useCollection';

interface HouseholdProviderProps {
  onNavigate: (moduleId: string) => void;
  children: ReactNode;
}

/** Aktuelle Zeit mit Minuten-Takt, damit „Heute“ auch über Mitternacht stimmt */
function useClock(): { today: string; hour: number } {
  const [clock, setClock] = useState(() => ({ today: todayIso(), hour: new Date().getHours() }));
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const next = { today: todayIso(now), hour: now.getHours() };
      setClock((prev) => (prev.today === next.today && prev.hour === next.hour ? prev : next));
    };
    const timer = window.setInterval(tick, 60_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return clock;
}

export function HouseholdProvider({ onNavigate, children }: HouseholdProviderProps) {
  const { today, hour } = useClock();
  const { activeAccount } = useAccount();
  const members = useCollection('members');
  const tasks = useCollection('tasks');
  const events = useCollection('calendarEvents');
  const shopping = useCollection('shoppingItems');
  const responsibilities = useCollection('responsibilities');
  const ideas = useCollection('ideas');
  const notes = useCollection('notes');
  const doneLog = useCollection('doneLog');
  const checkins = useCollection('checkins');
  const budgets = useCollection('budgets');
  const transactions = useCollection('transactions');
  const homes = useCollection('homes');
  const homeVotes = useCollection('homeVotes');
  const homeCriteria = useCollection('homeCriteria');
  const homeSearch = useCollection('homeSearch');
  const [snoozed, setSnoozed] = useState(() => readSnoozedHints(today));

  const hasStuckRecurring = tasks.items.some((t) => t.done && t.frequency !== 'once');
  useEffect(() => {
    if (hasStuckRecurring) void reviveRecurringTasks();
  }, [hasStuckRecurring]);

  const loading = [
    members, tasks, events, shopping, responsibilities, ideas, notes, doneLog, checkins, budgets, transactions,
    homes, homeVotes, homeCriteria, homeSearch,
  ].some((collection) => collection.loading);

  const memberById = useMemo(() => new Map(members.items.map((m) => [m.id, m])), [members.items]);
  const me = (activeAccount?.memberId && memberById.get(activeAccount.memberId)) || null;

  const load = useMemo(
    () =>
      computeHouseholdLoad({
        members: members.items,
        responsibilities: responsibilities.items,
        tasks: tasks.items,
        events: events.items,
        shopping: shopping.items,
        doneLog: doneLog.items,
        today,
      }),
    [members.items, responsibilities.items, tasks.items, events.items, shopping.items, doneLog.items, today],
  );

  const myId = me?.id;
  const criteria = useMemo(() => normalizeCriteria(homeCriteria.items[0]), [homeCriteria.items]);
  const homesWaiting = useMemo(
    () => (myId ? swipeDeck(rateHomes(homes.items, criteria), homeVotes.items, myId).length : 0),
    [homes.items, criteria, homeVotes.items, myId],
  );

  const allHints = useMemo(
    () =>
      loading
        ? []
        : computeHints({
            today,
            hour,
            me,
            members: members.items,
            load,
            tasks: tasks.items,
            events: events.items,
            shopping: shopping.items,
            notes: notes.items,
            ideas: ideas.items,
            checkins: checkins.items,
            budgets: budgets.items,
            transactions: transactions.items,
            homesWaiting,
          }),
    [
      loading, today, hour, me, members.items, load, tasks.items, events.items, shopping.items,
      notes.items, ideas.items, checkins.items, budgets.items, transactions.items, homesWaiting,
    ],
  );
  const hints = useMemo(
    () => allHints.filter((hint) => !snoozed[hint.id] || snoozed[hint.id] <= today),
    [allHints, snoozed, today],
  );

  const snoozeHint = useCallback((id: string) => setSnoozed(persistSnooze(id, today)), [today]);

  const runHint = useCallback(
    async (hint: Hint) => {
      const { action } = hint;
      const now = new Date().toISOString();
      if (action.type === 'navigate') {
        onNavigate(action.moduleId);
        return;
      }
      if (action.type === 'createTask') {
        const id = createId();
        await db.put('tasks', {
          id, createdAt: now, updatedAt: now, title: action.title, area: 'Allgemein', frequency: 'once',
          dueDate: action.dueDate, done: false, assigneeId: action.assigneeId, responsibilityId: action.responsibilityId,
        });
        const who = action.assigneeId ? memberById.get(action.assigneeId)?.name : undefined;
        showToast({
          text: `Notiert${who ? ` für ${who}` : ''}: ${action.title}`,
          actionLabel: 'Rückgängig',
          onAction: () => void db.delete('tasks', id),
        });
        return;
      }
      if (action.type === 'claimTask') {
        const task = await db.get('tasks', action.taskId);
        if (!task || !me) return;
        await db.put('tasks', { ...task, assigneeId: me.id, updatedAt: now });
        showToast({
          text: `„${task.title}“ gehört jetzt dir.`,
          actionLabel: 'Rückgängig',
          onAction: () => void db.put('tasks', { ...task, updatedAt: new Date().toISOString() }),
        });
        return;
      }
      const bubble = await db.get('responsibilities', action.bubbleId);
      if (!bubble) return;
      await db.put('responsibilities', { ...bubble, ownerId: action.toMemberId, updatedAt: now });
      showToast({
        text: `„${bubble.title}“ ist jetzt bei ${memberById.get(action.toMemberId)?.name ?? 'der anderen Person'}.`,
        actionLabel: 'Rückgängig',
        onAction: () =>
          void db.put('responsibilities', { ...bubble, updatedAt: new Date().toISOString() }),
      });
    },
    [me, memberById, onNavigate],
  );

  const value: HouseholdState = {
    loading, today, me, memberById, load, hints, snoozeHint, runHint,
    members: members.items,
    tasks: tasks.items,
    events: events.items,
    shopping: shopping.items,
    responsibilities: responsibilities.items,
    ideas: ideas.items,
    notes: notes.items,
    doneLog: doneLog.items,
    checkins: checkins.items,
    budgets: budgets.items,
    transactions: transactions.items,
    homes: homes.items,
    homeVotes: homeVotes.items,
    homeCriteria: criteria,
    homeSearch: homeSearch.items[0] ?? null,
    homesWaiting,
  };

  return <HouseholdContext.Provider value={value}>{children}</HouseholdContext.Provider>;
}
