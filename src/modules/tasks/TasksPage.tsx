import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Icon } from '../../components/Icon';
import { PushableButton } from '../../components/PushableButton';
import { SceneCompanionSlot } from '../../components/SceneCompanionSlot';
import { useAccount } from '../../core/account';
import { formatDate, todayIso } from '../../core/format';
import { pushNotification } from '../../core/notifications';
import { PERSON_TONES } from '../../core/types';
import type { HouseholdMember, PersonTone, TaskFrequency } from '../../core/types';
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

type TaskFilter = 'open' | 'all' | 'done';

/** Personen-Filter: alle, eine Person (ID) oder unzugewiesen */
const PERSON_ALL = '__alle__';
const PERSON_OPEN = '__offen__';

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
  const { activeAccount } = useAccount();
  const { items, loading, add, update, remove } = useCollection('tasks');
  const { items: members, add: addMember } = useCollection('members');
  const [title, setTitle] = useState('');
  const [area, setArea] = useState<string>(TASK_AREAS[0]);
  const [frequency, setFrequency] = useState<TaskFrequency>('weekly');
  const [dueDate, setDueDate] = useState(todayIso);
  const [assigneeId, setAssigneeId] = useState('');
  const [filter, setFilter] = useState<TaskFilter>('open');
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

  async function handleToggle(id: string, currentlyDone: boolean) {
    const task = items.find((t) => t.id === id);
    await update(id, {
      done: !currentlyDone,
      lastCompletedAt: !currentlyDone ? new Date().toISOString() : undefined,
    });
    if (!currentlyDone && task) {
      void pushNotification({
        moduleId: 'tasks',
        title: `Aufgabe erledigt: ${task.title}`,
        detail: `${task.area} · ${FREQUENCY_LABELS[task.frequency]}`,
        severity: 'ok',
      });
    }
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

  const openCount = useMemo(() => personScoped.filter((t) => !t.done).length, [personScoped]);
  const doneCount = personScoped.length - openCount;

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

  const visibleTasks = useMemo(() => {
    const base =
      filter === 'open'
        ? personScoped.filter((t) => !t.done)
        : filter === 'done'
          ? personScoped.filter((t) => t.done)
          : personScoped;

    return [...base].sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99');
    });
  }, [personScoped, filter]);

  return (
    <div className="stack-md">
      <header className="page-header">
        <div className="page-title-row">
          <div>
            <div className="page-eyebrow">Organisation</div>
            <h1>Aufgaben</h1>
          </div>
          <SceneCompanionSlot slot="tasksPeek" size="md" />
        </div>
      </header>

      <section className="card card-framed tone-3" aria-label="Neue Aufgabe">
        <div className="card-titlebar">
          <h2>Aufgabe anlegen</h2>
          <span className="mono" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
            {openCount} offen
          </span>
        </div>
        <div className="card-body">
          <form className="form-grid" onSubmit={(e) => void handleAdd(e)}>
            <div className="field" style={{ gridColumn: '1 / -1' }}>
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

            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end' }}>
              <PushableButton type="submit" id="btn-add-task" fullWidth>
                <Icon name="plus" size={16} />
                Hinzufügen
              </PushableButton>
            </div>
          </form>
        </div>
      </section>

      <section className="stack-sm" aria-label="Aufgabenliste">
        <div className="row-between">
          <h2>
            Aufgaben <span className="muted mono">({openCount} offen)</span>
          </h2>
          <div className="toolbar" role="group" aria-label="Aufgaben filtern">
            {(
              [
                ['open', `Offen (${openCount})`],
                ['all', `Alle (${personScoped.length})`],
                ['done', `Erledigt (${doneCount})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className="chip"
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="person-filter-bar" role="group" aria-label="Nach Person filtern">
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
              {activeAccount?.memberId === m.id ? ' (Ich)' : ''}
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
              <button type="submit" className="btn btn-primary btn-sm">
                <Icon name="plus" size={14} />
                Hinzufügen
              </button>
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

        {loading ? (
          <div className="card muted">Lade Aufgaben …</div>
        ) : visibleTasks.length === 0 ? (
          <div className="empty-state">
            <h3>{filter === 'open' ? 'Keine offenen Aufgaben' : 'Noch keine Aufgaben angelegt'}</h3>
          </div>
        ) : (
          <div className="list-stack">
            {visibleTasks.map((task) => {
              const assignee = resolveAssignee(task.assigneeId);
              return (
                <article key={task.id} className={`list-row ${task.done ? 'is-done' : ''}`}>
                  <div className="list-row-main">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={task.done}
                      aria-label={`${task.title} als erledigt markieren`}
                      className="check-btn"
                      onClick={() => void handleToggle(task.id, task.done)}
                    >
                      {task.done ? '✓' : ''}
                    </button>
                    <div className="list-row-content">
                      <span className="list-row-title">{task.title}</span>
                      <span className="list-row-meta">
                        <span className="badge badge-accent">{task.area}</span>
                        <span className="badge">{FREQUENCY_LABELS[task.frequency]}</span>
                        {task.dueDate && (
                          <span className="mono">Fällig: {formatDate(task.dueDate)}</span>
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
                      onClick={() => void remove(task.id)}
                    >
                      <Icon name="trash" size={16} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
