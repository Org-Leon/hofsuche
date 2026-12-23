import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { EmptyState } from '../../components/EmptyState';
import { Disclosure } from '../../components/Disclosure';
import { Icon } from '../../components/Icon';
import { PageCompanion } from '../../components/PageCompanion';
import { PersonBadge } from '../../components/PersonBadge';
import { PushableButton } from '../../components/PushableButton';
import { QuickAdd } from '../../components/QuickAdd';
import { completeTask, reopenTask } from '../../core/actions';
import { cheer } from '../../core/cheer';
import { addDaysIso, localDayOf, matchResponsibility } from '../../core/bubbles';
import { formatShortDay, todayIso } from '../../core/format';
import { useHousehold } from '../../core/household';
import { pushNotification } from '../../core/notifications';
import { showToast } from '../../core/toast';
import { PERSON_TONES } from '../../core/types';
import type { HouseholdMember, HouseholdTask, PersonTone, TaskFrequency } from '../../core/types';
import { db } from '../../core/db';
import { useCollection } from '../../core/useCollection';

const TASK_AREAS = [
  'Küche',
  'Bad',
  'Wohnzimmer',
  'Schlafzimmer',
  'Garten / Balkon',
  'Allgemein',
] as const;

const FREQUENCY_LABELS: Record<TaskFrequency, string> = {
  once: 'Einmalig',
  daily: 'Täglich',
  weekly: 'Wöchentlich',
  monthly: 'Monatlich',
};

type TaskView = 'open' | 'done';

/** Offene Aufgaben nach Dringlichkeit, jede Gruppe nur sichtbar, wenn sie etwas enthält */
function groupByUrgency(tasks: readonly HouseholdTask[], today: string) {
  const weekEnd = addDaysIso(today, 7);
  const groups = [
    { label: 'Überfällig', items: tasks.filter((t) => t.dueDate && t.dueDate < today) },
    { label: 'Heute', items: tasks.filter((t) => t.dueDate === today) },
    { label: 'Diese Woche', items: tasks.filter((t) => t.dueDate > today && t.dueDate <= weekEnd) },
    { label: 'Später', items: tasks.filter((t) => t.dueDate > weekEnd) },
    { label: 'Ohne Tag', items: tasks.filter((t) => !t.dueDate) },
  ];
  return groups.filter((group) => group.items.length > 0);
}

/** Personen-Filter: alle, eine Person (ID) oder unzugewiesen */
const PERSON_ALL = '__alle__';
const PERSON_OPEN = '__offen__';

/** Blase wird aus dem Wortlaut erkannt */
const BUBBLE_AUTO = '__auto__';

interface AssigneePillProps {
  member: HouseholdMember | undefined;
  size?: 'sm' | 'md';
}

function AssigneePill({ member, size = 'md' }: AssigneePillProps) {
  return (
    <span
      className={`assignee-pill assignee-pill-${size} tone-${member ? member.tone : 'person-open'}`}
    >
      <span className="assignee-avatar mono" aria-hidden="true">
        {member ? member.initials : '?'}
      </span>
      <span className="assignee-name">{member ? member.name : 'Offen'}</span>
    </span>
  );
}

export function TasksPage() {
  const { today, me, responsibilities, doneLog } = useHousehold();
  const { items, loading, add, update, remove } = useCollection('tasks');
  const { items: members, add: addMember } = useCollection('members');
  const [title, setTitle] = useState('');
  const [area, setArea] = useState<string>(TASK_AREAS[0]);
  const [frequency, setFrequency] = useState<TaskFrequency>('weekly');
  const [dueDate, setDueDate] = useState(todayIso);
  const [assigneeId, setAssigneeId] = useState('');
  const [responsibilityId, setResponsibilityId] = useState(BUBBLE_AUTO);
  const [view, setView] = useState<TaskView>('open');
  const [personFilter, setPersonFilter] = useState<string>(PERSON_ALL);
  const [showMemberForm, setShowMemberForm] = useState(false);
  const [memberName, setMemberName] = useState('');

  const memberById = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  /** Zuweisung nur gültig, wenn die Person noch existiert – sonst „Offen“ */
  function resolveAssignee(id: string | null | undefined): HouseholdMember | undefined {
    return id ? memberById.get(id) : undefined;
  }

  async function handleAdd(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;

    const cleanTitle = title.trim();
    const targetMember = resolveAssignee(assigneeId);
    await add({
      title: cleanTitle,
      area,
      frequency,
      dueDate,
      done: false,
      assigneeId: assigneeId || null,
      responsibilityId:
        responsibilityId === BUBBLE_AUTO
          ? (matchResponsibility(cleanTitle, responsibilities)?.id ?? null)
          : responsibilityId || null,
    });

    if (targetMember) {
      void pushNotification({
        moduleId: 'tasks',
        title: `Neue Aufgabe für ${targetMember.name}`,
        detail: `${cleanTitle} (${area})`,
        severity: 'info',
      });
    }

    setTitle('');
  }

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

  function handleRemove(task: HouseholdTask) {
    void remove(task.id);
    showToast({
      text: `Gelöscht: ${task.title}`,
      actionLabel: 'Rückgängig',
      onAction: () => void db.put('tasks', { ...task, updatedAt: new Date().toISOString() }),
    });
  }

  async function handleAddMember(event: FormEvent) {
    event.preventDefault();
    const cleaned = memberName.trim();
    if (!cleaned) return;

    const tone: PersonTone = PERSON_TONES[members.length % PERSON_TONES.length];
    const initials = cleaned
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');

    const created = await addMember({
      name: cleaned,
      initials: initials || cleaned[0].toUpperCase(),
      tone,
    });
    setMemberName('');
    setShowMemberForm(false);
    setAssigneeId(created.id);
  }

  function handlePersonFilter(key: string) {
    setPersonFilter(key);
    // Neue Aufgaben gehen automatisch an die gefilterte Person
    if (key === PERSON_OPEN) setAssigneeId('');
    else if (key !== PERSON_ALL) setAssigneeId(key);
  }

  const activePersonFilter =
    personFilter === PERSON_ALL || personFilter === PERSON_OPEN || memberById.has(personFilter)
      ? personFilter
      : PERSON_ALL;

  const personScoped = useMemo(() => {
    if (activePersonFilter === PERSON_ALL) return items;
    if (activePersonFilter === PERSON_OPEN) {
      return items.filter((t) => !t.assigneeId || !memberById.has(t.assigneeId));
    }
    return items.filter((t) => t.assigneeId === activePersonFilter);
  }, [items, activePersonFilter, memberById]);

  const openTasks = useMemo(
    () => personScoped.filter((t) => !t.done).sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [personScoped],
  );
  const groups = useMemo(() => groupByUrgency(openTasks, today), [openTasks, today]);
  const doneEntries = useMemo(
    () =>
      doneLog
        .filter(
          (entry) =>
            activePersonFilter === PERSON_ALL ||
            (activePersonFilter === PERSON_OPEN ? !entry.memberId : entry.memberId === activePersonFilter),
        )
        .sort((a, b) => b.doneAt.localeCompare(a.doneAt))
        .slice(0, 40),
    [doneLog, activePersonFilter],
  );

  /** Offene Aufgaben pro Person für die Filter-Chips */
  const openByPerson = useMemo(() => {
    const counts = new Map<string, number>();
    for (const task of items) {
      if (task.done) continue;
      const key = task.assigneeId && memberById.has(task.assigneeId) ? task.assigneeId : PERSON_OPEN;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [items, memberById]);

  return (
    <div className="stack-md">
      <header className="page-header">
        <div className="page-title-row">
          <h1>Aufgaben</h1>
          <PageCompanion slot="tasksPeek" moduleId="tasks" />
        </div>
      </header>

      <QuickAdd
        id="task-quick-add"
        kind="task"
        label="Aufgabe notieren"
        placeholder="Freitag Fenster putzen"
        preset={memberById.has(activePersonFilter) ? { memberId: activePersonFilter } : undefined}
      />

      <div className="person-filter-bar scroll-row" role="group" aria-label="Nach Person filtern">
        <button
          type="button"
          className="chip"
          aria-pressed={activePersonFilter === PERSON_ALL}
          onClick={() => handlePersonFilter(PERSON_ALL)}
        >
          Alle
        </button>
        {members.map((m) => (
          <button
            key={m.id}
            type="button"
            className="chip person-chip"
            aria-pressed={activePersonFilter === m.id}
            onClick={() => handlePersonFilter(m.id)}
          >
            <span className={`person-chip-dot mono tone-${m.tone}`} aria-hidden="true">
              {m.initials}
            </span>
            {m.name}
            {me?.id === m.id ? ' (Ich)' : ''}
            <span className="mono person-chip-count">{openByPerson.get(m.id) ?? 0}</span>
          </button>
        ))}
        <button
          type="button"
          className="chip person-chip"
          aria-pressed={activePersonFilter === PERSON_OPEN}
          onClick={() => handlePersonFilter(PERSON_OPEN)}
        >
          <span className="person-chip-dot mono tone-person-open" aria-hidden="true">
            ?
          </span>
          Offen
          <span className="mono person-chip-count">{openByPerson.get(PERSON_OPEN) ?? 0}</span>
        </button>

        {showMemberForm ? (
          <form className="person-add-form" onSubmit={(e) => void handleAddMember(e)}>
            <label htmlFor="task-member-name" className="sr-only">
              Name der Person
            </label>
            <input
              id="task-member-name"
              className="input"
              type="text"
              placeholder="Name"
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              autoFocus
              required
            />
            <PushableButton type="submit" size="sm">
              <Icon name="plus" size={14} />
              Hinzufügen
            </PushableButton>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setShowMemberForm(false);
                setMemberName('');
              }}
            >
              Abbrechen
            </button>
          </form>
        ) : (
          <button
            type="button"
            className="chip person-add-chip"
            onClick={() => setShowMemberForm(true)}
          >
            <Icon name="plus" size={14} />
            Person
          </button>
        )}
      </div>

      <div className="segmented" role="group" aria-label="Ansicht">
        <button type="button" aria-pressed={view === 'open'} onClick={() => setView('open')}>
          Offen <span className="mono">{openTasks.length}</span>
        </button>
        <button type="button" aria-pressed={view === 'done'} onClick={() => setView('done')}>
          Erledigt
        </button>
      </div>

      {loading ? (
        <div className="card muted">Lade Aufgaben …</div>
      ) : view === 'done' ? (
        doneEntries.length === 0 ? (
          <EmptyState>
            <h2>Noch nichts erledigt</h2>
          </EmptyState>
        ) : (
          <ul className="card day-list" aria-label="Erledigte Aufgaben">
            {doneEntries.map((entry) => {
              const task = items.find((t) => t.id === entry.taskId && t.done);
              return (
                <li key={entry.id} className="day-row">
                  <PersonBadge member={resolveAssignee(entry.memberId)} />
                  <span className="day-title">{entry.title}</span>
                  <span className="mono muted day-stamp">{formatShortDay(localDayOf(entry.doneAt), today)}</span>
                  {task && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      aria-label={`${entry.title} wieder öffnen`}
                      onClick={() => void reopenTask(task)}
                    >
                      <Icon name="refresh" size={16} />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )
      ) : groups.length === 0 ? (
        <EmptyState>
          <h2>Keine offenen Aufgaben</h2>
        </EmptyState>
      ) : (
        groups.map((group) => (
          <section key={group.label} className="stack-sm" aria-label={group.label}>
            <h2 className="list-group-title">
              {group.label} <span className="muted mono">{group.items.length}</span>
            </h2>
            <div className="list-stack">
              {group.items.map((task) => {
                const assignee = resolveAssignee(task.assigneeId);
                const bubble = responsibilities.find((r) => r.id === task.responsibilityId);
                return (
                  <article key={task.id} className="list-row">
                    <div className="list-row-main">
                      <button
                        type="button"
                        className="check-btn"
                        aria-label={`${task.title} erledigen`}
                        onClick={() => void handleComplete(task)}
                      />
                      <div className="list-row-content">
                        <span className="list-row-title">{task.title}</span>
                        <span className="list-row-meta">
                          {bubble && (
                            <span className="badge badge-accent">
                              <Icon name="bubbles" size={13} />
                              {bubble.title}
                            </span>
                          )}
                          {!bubble && task.area !== 'Allgemein' && (
                            <span className="badge badge-accent">{task.area}</span>
                          )}
                          {task.frequency !== 'once' && (
                            <span className="badge">{FREQUENCY_LABELS[task.frequency]}</span>
                          )}
                          {task.dueDate && task.dueDate !== today && (
                            <span className="mono">{formatShortDay(task.dueDate, today)}</span>
                          )}
                        </span>
                      </div>
                    </div>
                    <div className="list-row-end">
                      <label className="overlay-select assignee-switch">
                        <AssigneePill member={assignee} />
                        <span className="sr-only">Zuständigkeit für {task.title} ändern</span>
                        <select
                          value={assignee?.id ?? ''}
                          onChange={(e) =>
                            void update(task.id, { assigneeId: e.target.value || null })
                          }
                        >
                          <option value="">Offen</option>
                          {members.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        aria-label={`${task.title} löschen`}
                        onClick={() => handleRemove(task)}
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))
      )}

      <Disclosure title="Aufgabe mit allen Angaben" tone={3}>
        <form className="form-grid" onSubmit={(e) => void handleAdd(e)}>
          <div className="field form-wide">
            <label htmlFor="task-title">Aufgabe</label>
            <input
              id="task-title"
              className="input"
              type="text"
              placeholder="z. B. Fenster putzen, Waschmaschine entkalken …"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="task-area">Bereich</label>
            <select
              id="task-area"
              className="select"
              value={area}
              onChange={(e) => setArea(e.target.value)}
            >
              {TASK_AREAS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="task-frequency">Turnus</label>
            <select
              id="task-frequency"
              className="select"
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as TaskFrequency)}
            >
              {(Object.keys(FREQUENCY_LABELS) as TaskFrequency[]).map((key) => (
                <option key={key} value={key}>
                  {FREQUENCY_LABELS[key]}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="task-due">Fällig am (optional)</label>
            <input
              id="task-due"
              className="input"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="task-assignee">Zuständig</label>
            <select
              id="task-assignee"
              className="select"
              value={memberById.has(assigneeId) ? assigneeId : ''}
              onChange={(e) => setAssigneeId(e.target.value)}
            >
              <option value="">Offen</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="task-bubble">Blase</label>
            <select
              id="task-bubble"
              className="select"
              value={responsibilityId}
              onChange={(e) => setResponsibilityId(e.target.value)}
            >
              <option value={BUBBLE_AUTO}>Automatisch</option>
              {responsibilities.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
              <option value="">Keine</option>
            </select>
          </div>

          <div className="form-wide">
            <PushableButton type="submit" id="btn-add-task" fullWidth>
              <Icon name="plus" size={16} />
              Hinzufügen
            </PushableButton>
          </div>
        </form>
      </Disclosure>
    </div>
  );
}
