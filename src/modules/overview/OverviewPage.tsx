import { useMemo, useState } from 'react';
import { HintCard } from '../../components/HintCard';
import { Icon } from '../../components/Icon';
import { PersonBadge } from '../../components/PersonBadge';
import { PushableButton } from '../../components/PushableButton';
import { Room } from '../../components/room/Room';
import type { RoomLabel } from '../../components/room/Room';
import { ROOM_OBJECT_IDS } from '../../components/room/roomMeta';
import type { RoomObjectId } from '../../components/room/roomMeta';
import { SceneCompanionSlot } from '../../components/SceneCompanionSlot';
import { needsIdentity, useAccount } from '../../core/account';
import { completeTask } from '../../core/actions';
import { cheer } from '../../core/cheer';
import { createDemoBackup } from '../../core/backup';
import { addDaysIso, diffDaysIso, nextBirthday } from '../../core/bubbles';
import { openCapture } from '../../core/captureSheet';
import { db } from '../../core/db';
import { formatShortDay, formatTodayLong } from '../../core/format';
import { useHousehold } from '../../core/household';
import { settleIn } from '../../core/moveIn';
import { useHomeServerSync } from '../../core/sync';
import { useSkyScene } from '../../core/skyScene';
import { showToast } from '../../core/toast';
import type { HouseholdTask, ModulePageProps } from '../../core/types';
import { formatTemperature, useWeather } from '../../core/weather';
import { computeMonthlyBudgetOverview } from '../budgets/budgetMath';

export function OverviewPage({ onNavigate }: ModulePageProps) {
  const household = useHousehold();
  const { today, me, members, memberById, tasks, events, shopping, ideas, notes, load, hints, loading } = household;
  const { accounts, activeAccount } = useAccount();
  const { status: syncStatus } = useHomeServerSync();
  const { snapshot } = useWeather();
  const { resolved: scene } = useSkyScene();
  const [seeding, setSeeding] = useState(false);

  const openShopping = shopping.filter((item) => !item.checked).length;
  const jarCount = ideas.filter((idea) => !idea.done).length;
  const tomorrow = addDaysIso(today, 1);
  const dueTasks = useMemo(
    () =>
      tasks
        .filter((t) => !t.done && t.dueDate && t.dueDate <= today)
        // Eigenes zuerst, dann nach Fälligkeit
        .sort(
          (a, b) =>
            Number(b.assigneeId === me?.id) - Number(a.assigneeId === me?.id) ||
            a.dueDate.localeCompare(b.dueDate),
        ),
    [tasks, today, me],
  );
  const eventsOn = (day: string) =>
    events
      .filter((e) => (e.category === 'birthday' ? nextBirthday(e.date, today) === day : e.date === day))
      .sort((a, b) => (a.start ?? '').localeCompare(b.start ?? ''));
  const todayEvents = eventsOn(today);
  const tomorrowEvents = eventsOn(tomorrow);
  const over = computeMonthlyBudgetOverview(
    household.budgets,
    household.transactions,
    today.slice(0, 7),
  ).overCount;

  const isEmpty =
    !loading &&
    [tasks, events, shopping, household.responsibilities, household.transactions, notes, ideas].every(
      (list) => list.length === 0,
    );

  const labels: Partial<Record<RoomObjectId, RoomLabel>> = {
    fridge: { value: openShopping ? String(openShopping) : undefined, description: `${openShopping} offene Artikel` },
    laundry: {
      value: dueTasks.length ? String(dueTasks.length) : undefined,
      description: `${dueTasks.length} heute fällig`,
      alert: dueTasks.some((t) => t.dueDate < today),
    },
    jar: { value: jarCount ? String(jarCount) : undefined, description: `${jarCount} Zettel im Glas` },
    homes: { value: household.homesWaiting ? String(household.homesWaiting) : undefined, description: `${household.homesWaiting} Höfe warten` },
    window: { value: snapshot ? formatTemperature(snapshot.current.temperature) : undefined },
    calendar: { description: `${todayEvents.length} Termine heute` },
    mobile: {
      description: load.people.map((p) => `${p.member.name} ${p.headPercent} Prozent`).join(', '),
    },
    piggy: { description: over ? `${over} Budget überzogen` : undefined, alert: over > 0 },
  };

  async function handleComplete(task: HouseholdTask) {
    const { undo, nextDate } = await completeTask(task, me?.id ?? null);
    cheer();
    showToast({
      text: nextDate
        ? `Erledigt. „${task.title}“ kommt ${formatShortDay(nextDate, today)} wieder.`
        : `Erledigt: ${task.title}`,
      actionLabel: 'Rückgängig',
      onAction: () => void undo(),
    });
  }

  async function handleLoadDemo() {
    setSeeding(true);
    try {
      await db.importAll(createDemoBackup(), 'replace');
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="stack-md">
      <header className="home-head">
        <div className="page-eyebrow">{formatTodayLong()}</div>
        <h1>{activeAccount ? `Hallo, ${activeAccount.name}` : 'Zuhause'}</h1>
      </header>

      {needsIdentity() && (
        <section className="card identity-card" aria-labelledby="identity-title">
          <h2 id="identity-title">Wer bist du?</h2>
          <div className="toolbar">
            {accounts.map((account) => (
              <button
                key={account.id}
                type="button"
                className="chip person-chip"
                aria-pressed={account.id === activeAccount?.id}
                onClick={() => void settleIn(account.name, accounts.map((other) => other.name))}
              >
                <span className={`person-chip-dot mono tone-${account.tone}`} aria-hidden="true">
                  {account.initials}
                </span>
                {account.name}
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="home-grid">
        <div className="home-stage">
          <Room
            state={{
              scene,
              day: Number(today.slice(8)),
              openShopping,
              notes: notes.length,
              openTasks: tasks.filter((t) => !t.done && t.dueDate && t.dueDate <= addDaysIso(today, 7)).length,
              jarCount,
              budgetOver: over > 0,
              people: load.people,
            }}
            objects={ROOM_OBJECT_IDS}
            labels={labels}
            onSelect={onNavigate}
          >
            <span className="room-roommate">
              <SceneCompanionSlot slot="overviewHeader" size="md" />
            </span>
          </Room>
          {hints[0] && <HintCard key={hints[0].id} hint={hints[0]} more={hints.length - 1} />}
        </div>

        <div className="stack-md">
          {isEmpty ? (
            <section className="card stack-sm" aria-label="Loslegen">
              <h2>Noch ganz leer hier</h2>
              <div className="toolbar">
                <PushableButton id="btn-first-capture" onClick={() => openCapture()}>
                  <Icon name="plus" size={16} />
                  Ersten Gedanken abladen
                </PushableButton>
                {/* Mit Home-Server würden Beispiele im gemeinsamen Haushalt landen */}
                {syncStatus === 'disabled' && (
                  <button
                    type="button"
                    id="btn-load-demo-overview"
                    className="btn"
                    disabled={seeding}
                    onClick={() => void handleLoadDemo()}
                  >
                    {seeding ? 'Lade Beispiele …' : 'Beispieldaten laden'}
                  </button>
                )}
              </div>
            </section>
          ) : (
            <section className="card card-framed tone-1" aria-label="Heute">
              <div className="card-titlebar">
                <h2>Heute</h2>
                <span className="mono home-count">
                  {dueTasks.length + todayEvents.length === 0 ? 'frei' : dueTasks.length + todayEvents.length}
                </span>
              </div>
              <div className="card-body">
                {dueTasks.length + todayEvents.length === 0 && (
                  <div className="home-free">
                    <strong>Alles raus aus dem Kopf.</strong>
                    {jarCount > 0 && (
                      <PushableButton size="sm" tone="warm" onClick={() => onNavigate('ideas')}>
                        Zettel aus dem Glas ziehen
                      </PushableButton>
                    )}
                  </div>
                )}
                <ul className="day-list">
                  {todayEvents.map((event) => (
                    <li key={event.id}>
                      <button type="button" className="day-row" onClick={() => onNavigate('calendar')}>
                        <span className="day-time mono">
                          {event.category === 'birthday' ? '🎂' : event.allDay ? 'Tag' : event.start}
                        </span>
                        <span className="day-title">{event.title}</span>
                        {event.memberId && <PersonBadge member={memberById.get(event.memberId)} />}
                      </button>
                    </li>
                  ))}
                  {dueTasks.map((task) => (
                    <li key={task.id} className="day-row">
                      <button
                        type="button"
                        className="check-btn"
                        aria-label={`${task.title} erledigen`}
                        onClick={() => void handleComplete(task)}
                      />
                      <span className="day-title">
                        {task.title}
                        {task.dueDate < today && (
                          <span className="badge badge-warn mono">
                            seit {diffDaysIso(task.dueDate, today)} {diffDaysIso(task.dueDate, today) === 1 ? 'Tag' : 'Tagen'}
                          </span>
                        )}
                      </span>
                      <PersonBadge member={task.assigneeId ? memberById.get(task.assigneeId) : null} />
                    </li>
                  ))}
                </ul>
                {tomorrowEvents.length > 0 && (
                  <>
                    <h3 className="day-divider">Morgen</h3>
                    <ul className="day-list">
                      {tomorrowEvents.map((event) => (
                        <li key={event.id}>
                          <button type="button" className="day-row" onClick={() => onNavigate('calendar')}>
                            <span className="day-time mono">
                              {event.category === 'birthday' ? '🎂' : event.allDay ? 'Tag' : event.start}
                            </span>
                            <span className="day-title">{event.title}</span>
                            {event.memberId && <PersonBadge member={memberById.get(event.memberId)} />}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </section>
          )}

          {notes.length > 0 && (
            <section className="stack-sm" aria-labelledby="notes-title">
              <h2 id="notes-title">Am Kühlschrank</h2>
              <ul className="sticky-board">
                {notes.map((note) => (
                  <li key={note.id} className="sticky-note">
                    <button
                      type="button"
                      className="sticky-open"
                      aria-label={`Zettel einsortieren: ${note.text}`}
                      onClick={() => openCapture({ text: note.text, noteId: note.id })}
                    >
                      <span>{note.text}</span>
                      {note.authorName && members.length > 1 && <span className="sticky-author">{note.authorName}</span>}
                    </button>
                    <button
                      type="button"
                      className="sticky-remove"
                      aria-label={`Zettel wegwerfen: ${note.text}`}
                      onClick={() => {
                        void db.delete('notes', note.id);
                        showToast({
                          text: 'Zettel weggeworfen.',
                          actionLabel: 'Rückgängig',
                          onAction: () => void db.put('notes', { ...note, updatedAt: new Date().toISOString() }),
                        });
                      }}
                    >
                      <Icon name="close" size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
