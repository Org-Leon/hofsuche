import { useMemo, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { launchFullscreenConfetti } from '../../components/AmbientConfetti';
import { Icon } from '../../components/Icon';
import { PageCompanion } from '../../components/PageCompanion';
import { PersonBadge } from '../../components/PersonBadge';
import { PushableButton } from '../../components/PushableButton';
import { RoomObjectArt } from '../../components/room/RoomObjectArt';
import { EMPTY_ROOM_STATE } from '../../components/room/roomMeta';
import { cheer } from '../../core/cheer';
import { planIdea } from '../../core/actions';
import { addDaysIso, isTaskThisWeek, localDayOf, nextBirthday, nextFreeEvening, suggestSwap } from '../../core/bubbles';
import { openCapture } from '../../core/captureSheet';
import { db } from '../../core/db';
import { createId, formatShortDay } from '../../core/format';
import { useHousehold } from '../../core/household';
import { pushNotification } from '../../core/notifications';
import { showToast } from '../../core/toast';
import type { DoneLogEntry, HouseholdMember, IdeaItem, ModulePageProps } from '../../core/types';
import { BalanceBars } from '../mentalload/BalanceBars';

const STEPS = ['Danke', 'Zettel', 'Woche', 'Balance', 'Zeit zu zweit'] as const;

export function CheckInPage({ onNavigate }: ModulePageProps) {
  const { today, me, members, memberById, tasks, events, notes, ideas, doneLog, checkins, load, loading } =
    useHousehold();
  const [step, setStep] = useState<number | null>(null);
  const [drawn, setDrawn] = useState<IdeaItem | null>(null);
  const [pickedDay, setPickedDay] = useState('');
  const [planned, setPlanned] = useState<{ title: string; date: string } | null>(null);

  const weekStart = addDaysIso(today, -7);
  const weekEnd = addDaysIso(today, 7);
  const done = useMemo(
    () =>
      doneLog
        .filter((entry) => localDayOf(entry.doneAt) > weekStart)
        .sort((a, b) => b.doneAt.localeCompare(a.doneAt)),
    [doneLog, weekStart],
  );
  const doneBy: { member: HouseholdMember | null; entries: DoneLogEntry[] }[] = [
    ...members.map((member) => ({ member, entries: done.filter((e) => e.memberId === member.id) })),
    { member: null, entries: done.filter((e) => !e.memberId || !memberById.has(e.memberId)) },
  ].filter((group) => group.entries.length > 0);

  const unclaimed = tasks.filter(
    (t) => isTaskThisWeek(t, today) && (!t.assigneeId || !memberById.has(t.assigneeId)),
  );
  const upcoming = events
    .map((event) => ({ event, day: event.category === 'birthday' ? nextBirthday(event.date, today) : event.date }))
    .filter(({ day, event }) => day >= today && day <= weekEnd && event.category !== 'work')
    .sort((a, b) => a.day.localeCompare(b.day) || (a.event.start ?? '').localeCompare(b.event.start ?? ''));
  const orphans = load.bubbles.filter((b) => !b.ownerId || !memberById.has(b.ownerId));
  const swap = suggestSwap(load);
  const jar = ideas.filter((idea) => !idea.done);
  const freeDay = nextFreeEvening(events, today);
  const history = [...checkins].sort((a, b) => b.date.localeCompare(a.date));

  async function toggleThanks(entry: DoneLogEntry) {
    await db.put('doneLog', { ...entry, thanked: !entry.thanked, updatedAt: new Date().toISOString() });
    if (!entry.thanked && entry.memberId && entry.memberId !== me?.id) {
      void pushNotification({
        moduleId: 'checkin',
        title: `Danke, ${memberById.get(entry.memberId)?.name ?? 'dir'}`,
        detail: entry.title,
        severity: 'ok',
        dedupeKey: `danke:${entry.id}`,
      });
    }
  }

  async function assignBubble(id: string, ownerId: string) {
    const bubble = await db.get('responsibilities', id);
    if (!bubble) return;
    await db.put('responsibilities', { ...bubble, ownerId, updatedAt: new Date().toISOString() });
    showToast({
      text: `„${bubble.title}“ ist jetzt bei ${memberById.get(ownerId)?.name ?? 'der anderen Person'}.`,
      actionLabel: 'Rückgängig',
      onAction: () => void db.put('responsibilities', { ...bubble, updatedAt: new Date().toISOString() }),
    });
  }

  function drawIdea() {
    const others = jar.filter((idea) => idea.id !== drawn?.id);
    const pool = others.length > 0 ? others : jar;
    setDrawn(pool[Math.floor(Math.random() * pool.length)] ?? null);
  }

  async function handlePlan() {
    if (!drawn) return;
    const date = pickedDay || freeDay;
    const undo = await planIdea(drawn, date);
    setPlanned({ title: drawn.title, date });
    setDrawn(null);
    showToast({
      text: `Im Kalender: ${drawn.title}`,
      actionLabel: 'Rückgängig',
      onAction: () => {
        void undo();
        setPlanned(null);
      },
    });
  }

  async function handleFinish(event: MouseEvent<HTMLButtonElement>) {
    launchFullscreenConfetti(event.currentTarget);
    cheer();
    const now = new Date().toISOString();
    const existing = checkins.find((c) => c.date === today);
    await db.put('checkins', {
      id: existing?.id ?? createId(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      date: today,
      shares: load.people.map((p) => ({ memberId: p.member.id, points: p.head })),
      doneCount: done.length,
      plannedIdea: planned?.title ?? existing?.plannedIdea,
    });
    setStep(null);
    setPlanned(null);
    showToast({ text: 'Runde geschafft. Bis nächste Woche!' });
  }

  function personButtons(onPick: (memberId: string) => void, label: string): ReactNode {
    return (
      <span className="person-picker" role="group" aria-label={label}>
        {members.map((m) => (
          <button key={m.id} type="button" className="person-pick" onClick={() => onPick(m.id)}>
            <PersonBadge member={m} />
          </button>
        ))}
      </span>
    );
  }

  const header = (
    <header className="page-header">
      <div className="page-title-row">
        <h1>Wochenrunde</h1>
        <PageCompanion slot="calendarHeader" moduleId="ideas" />
      </div>
    </header>
  );

  if (step === null) {
    return (
      <div className="stack-md">
        {header}
        <section className="card tone-2 checkin-start">
          <ol className="checkin-steps">
            {STEPS.map((label, index) => (
              <li key={label}>
                <span className="mono">{index + 1}</span> {label}
              </li>
            ))}
          </ol>
          <PushableButton id="btn-checkin-start" disabled={loading} onClick={() => setStep(0)}>
            <Icon name="heart" size={16} />
            {history[0]?.date === today ? 'Noch einmal öffnen' : 'Runde starten'}
          </PushableButton>
        </section>

        {history.length > 0 && (
          <section className="stack-sm" aria-labelledby="checkin-history">
            <h2 id="checkin-history">Bisherige Runden</h2>
            <ul className="card checkin-history">
              {history.slice(0, 12).map((entry) => {
                const total = entry.shares.reduce((sum, s) => sum + s.points, 0);
                return (
                  <li key={entry.id}>
                    <span className="mono checkin-date">{formatShortDay(entry.date, today)}</span>
                    <span
                      className="checkin-share"
                      role="img"
                      aria-label={entry.shares
                        .map((s) => `${memberById.get(s.memberId)?.name ?? 'Früher'} ${total ? Math.round((s.points / total) * 100) : 0} Prozent`)
                        .join(', ')}
                    >
                      {entry.shares
                        .filter((s) => s.points > 0)
                        .map((s) => (
                          <span
                            key={s.memberId}
                            className={`tone-${memberById.get(s.memberId)?.tone ?? 'person-open'}`}
                            style={{ flexGrow: s.points }}
                          />
                        ))}
                    </span>
                    <span className="mono muted">{entry.doneCount} erledigt</span>
                    {entry.plannedIdea && <span className="checkin-idea">{entry.plannedIdea}</span>}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="stack-md">
      {header}
      <div
        className="checkin-progress"
        role="progressbar"
        aria-label="Fortschritt der Runde"
        aria-valuemin={1}
        aria-valuemax={STEPS.length}
        aria-valuenow={step + 1}
      >
        {STEPS.map((label, index) => (
          <span key={label} className={index <= step ? 'is-on' : ''} />
        ))}
      </div>

      <section key={step} className={`card card-framed checkin-card tone-${((step % 3) + 1) as 1 | 2 | 3}`} aria-labelledby="checkin-step">
        <div className="card-titlebar">
          <h2 id="checkin-step">{STEPS[step]}</h2>
          <span className="mono">
            {step + 1}/{STEPS.length}
          </span>
        </div>
        <div className="card-body stack-sm">
          {step === 0 &&
            (doneBy.length === 0 ? (
              <p className="checkin-empty">Diese Woche ist noch nichts abgehakt. Sagt euch trotzdem eine Sache, die gut war.</p>
            ) : (
              doneBy.map(({ member, entries }) => (
                <div key={member?.id ?? 'offen'} className="stack-sm">
                  <h3 className="checkin-person">
                    <PersonBadge member={member} withName />
                    <span className="mono muted">{entries.length} erledigt</span>
                  </h3>
                  <ul className="day-list">
                    {entries.slice(0, 8).map((entry) => (
                      <li key={entry.id} className="day-row">
                        <span className="day-title">{entry.title}</span>
                        <button
                          type="button"
                          className="thanks-btn"
                          aria-pressed={entry.thanked === true}
                          aria-label={`Danke für ${entry.title}`}
                          onClick={() => void toggleThanks(entry)}
                        >
                          <Icon name="heart" size={18} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            ))}

          {step === 1 && (
            <>
              {notes.length === 0 ? (
                <p className="checkin-empty">Der Kühlschrank ist leer.</p>
              ) : (
                <ul className="day-list">
                  {notes.map((note) => (
                    <li key={note.id} className="day-row">
                      <span className="day-title">{note.text}</span>
                      <PushableButton size="sm" onClick={() => openCapture({ text: note.text, noteId: note.id })}>
                        Einsortieren
                      </PushableButton>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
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
                        <Icon name="trash" size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <button type="button" className="btn" onClick={() => openCapture()}>
                <Icon name="plus" size={16} />
                Noch etwas im Kopf?
              </button>
            </>
          )}

          {step === 2 && (
            <>
              <h3>Wer übernimmt das?</h3>
              {unclaimed.length === 0 ? (
                <p className="checkin-empty">Alles verteilt.</p>
              ) : (
                <ul className="day-list">
                  {unclaimed.map((task) => (
                    <li key={task.id} className="day-row">
                      <span className="day-title">
                        {task.title}
                        {task.dueDate && <span className="badge mono">{formatShortDay(task.dueDate, today)}</span>}
                      </span>
                      {personButtons(
                        (memberId) =>
                          void db.put('tasks', { ...task, assigneeId: memberId, updatedAt: new Date().toISOString() }),
                        `„${task.title}“ übernimmt`,
                      )}
                    </li>
                  ))}
                </ul>
              )}
              <h3>Das steht an</h3>
              {upcoming.length === 0 ? (
                <p className="checkin-empty">Keine Termine bis {formatShortDay(weekEnd, today)}.</p>
              ) : (
                <ul className="day-list">
                  {upcoming.map(({ event, day }) => (
                    <li key={event.id} className="day-row">
                      <span className="day-time mono checkin-day">{formatShortDay(day, today)}</span>
                      <span className="day-title">
                        {event.category === 'birthday' && '🎂 '}
                        {event.title}
                      </span>
                      {!event.allDay && event.start && <span className="mono muted day-stamp">{event.start}</span>}
                      {event.memberId && <PersonBadge member={memberById.get(event.memberId)} />}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          {step === 3 && (
            <>
              {load.bubbles.length === 0 ? (
                <button type="button" className="btn" onClick={() => onNavigate('mentalload')}>
                  <Icon name="bubbles" size={16} />
                  Erste Blasen anlegen
                </button>
              ) : (
                <BalanceBars load={load} />
              )}
              {orphans.length > 0 && (
                <ul className="day-list">
                  {orphans.map((bubble) => (
                    <li key={bubble.id} className="day-row">
                      <span className="day-title">{bubble.title}</span>
                      {personButtons((memberId) => void assignBubble(bubble.id, memberId), `„${bubble.title}“ trägt`)}
                    </li>
                  ))}
                </ul>
              )}
              {swap ? (
                <div className="hint-card hint-card-flat" role="note">
                  <p>
                    Wandert „{swap.bubble.title}“ zu {swap.to.name}, trägt {swap.from.name} noch{' '}
                    <span className="mono">{swap.percentAfter} %</span>.
                  </p>
                  <div className="hint-actions">
                    <PushableButton size="sm" onClick={() => void assignBubble(swap.bubble.id, swap.to.id)}>
                      Blase abgeben
                    </PushableButton>
                  </div>
                </div>
              ) : (
                load.bubbles.length > 0 && orphans.length === 0 && <p className="checkin-empty">Das passt so.</p>
              )}
            </>
          )}

          {step === 4 && (
            <div className="checkin-jar">
              {planned ? (
                <div className="idea-slip is-planned">
                  <strong>{planned.title}</strong>
                  <span className="mono">{formatShortDay(planned.date, today)}</span>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    id="btn-checkin-jar"
                    className="checkin-jar-btn"
                    aria-label="Zettel aus dem Glas ziehen"
                    disabled={jar.length === 0}
                    onClick={drawIdea}
                  >
                    <RoomObjectArt id="jar" state={{ ...EMPTY_ROOM_STATE, jarCount: jar.length }} />
                  </button>
                  {drawn && (
                    <div key={drawn.id} className="idea-slip">
                      <strong>{drawn.title}</strong>
                      <div className="toolbar">
                        <label className="btn btn-sm overlay-select mono">
                          <Icon name="calendar" size={15} />
                          {formatShortDay(pickedDay || freeDay, today)}
                          <span className="sr-only">Anderen Tag wählen</span>
                          <input
                            type="date"
                            min={today}
                            value={pickedDay || freeDay}
                            onClick={(e) => e.currentTarget.showPicker?.()}
                            onChange={(e) => setPickedDay(e.target.value)}
                          />
                        </label>
                        <PushableButton id="btn-checkin-plan" size="sm" onClick={() => void handlePlan()}>
                          Machen wir
                        </PushableButton>
                      </div>
                    </div>
                  )}
                  {!drawn && jar.length > 0 && <p className="checkin-empty">Zieht einen Zettel.</p>}
                  {jar.length === 0 && (
                    <button type="button" className="btn" onClick={() => openCapture({ text: 'Idee: ' })}>
                      <Icon name="plus" size={16} />
                      Zettel ins Glas werfen
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </section>

      <div className="checkin-nav">
        <button type="button" className="btn" onClick={() => setStep(step === 0 ? null : step - 1)}>
          <Icon name="chevronLeft" size={16} />
          Zurück
        </button>
        {step < STEPS.length - 1 ? (
          <PushableButton id="btn-checkin-next" onClick={() => setStep(step + 1)}>
            Weiter
            <Icon name="chevronRight" size={16} />
          </PushableButton>
        ) : (
          <PushableButton id="btn-checkin-finish" tone="warm" onClick={(event) => void handleFinish(event)}>
            <Icon name="heart" size={16} />
            Fertig
          </PushableButton>
        )}
      </div>
    </div>
  );
}
