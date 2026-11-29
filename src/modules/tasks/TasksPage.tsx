import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Icon } from '../../components/Icon';
import { SceneCompanionSlot } from '../../components/SceneCompanionSlot';
import { formatDate, todayIso } from '../../core/format';
import { useCollection } from '../../core/useCollection';
import type { TaskFrequency } from '../../core/types';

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

export function TasksPage() {
  const { items, loading, add, update, remove } = useCollection('tasks');
  const [title, setTitle] = useState('');
  const [area, setArea] = useState<string>(TASK_AREAS[0]);
  const [frequency, setFrequency] = useState<TaskFrequency>('weekly');
  const [dueDate, setDueDate] = useState(todayIso);
  const [filter, setFilter] = useState<TaskFilter>('open');

  async function handleAdd(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;

    await add({
      title: title.trim(),
      area,
      frequency,
      dueDate,
      done: false,
    });

    setTitle('');
  }

  async function handleToggle(id: string, currentlyDone: boolean) {
    await update(id, {
      done: !currentlyDone,
      lastCompletedAt: !currentlyDone ? new Date().toISOString() : undefined,
    });
  }

  const openCount = useMemo(() => items.filter((t) => !t.done).length, [items]);
  const doneCount = items.length - openCount;

  const visibleTasks = useMemo(() => {
    const base =
      filter === 'open'
        ? items.filter((t) => !t.done)
        : filter === 'done'
          ? items.filter((t) => t.done)
          : items;

    return [...base].sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99');
    });
  }, [items, filter]);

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

            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end' }}>
              <button
                type="submit"
                id="btn-add-task"
                className="btn btn-primary"
                style={{ width: '100%' }}
              >
                <Icon name="plus" size={16} />
                Hinzufügen
              </button>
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
                ['all', `Alle (${items.length})`],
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

        {loading ? (
          <div className="card muted">Lade Aufgaben …</div>
        ) : visibleTasks.length === 0 ? (
          <div className="empty-state">
            <h3>{filter === 'open' ? 'Keine offenen Aufgaben' : 'Noch keine Aufgaben angelegt'}</h3>
            <p>
              {filter === 'open'
                ? 'Alles erledigt – oder schalte oben auf „Alle“ um.'
                : 'Lege oben eine erste Haushaltsaufgabe oder Routine an.'}
            </p>
          </div>
        ) : (
          <div className="list-stack">
            {visibleTasks.map((task) => (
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
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
