import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Disclosure } from '../../components/Disclosure';
import { Icon } from '../../components/Icon';
import { PageCompanion } from '../../components/PageCompanion';
import { PersonBadge } from '../../components/PersonBadge';
import { PushableButton } from '../../components/PushableButton';
import { QuickAdd } from '../../components/QuickAdd';
import { completeTask } from '../../core/actions';
import { cheer } from '../../core/cheer';
import { suggestSwap } from '../../core/bubbles';
import type { BubbleItem } from '../../core/bubbles';
import { formatShortDay } from '../../core/format';
import { useHousehold } from '../../core/household';
import { showToast } from '../../core/toast';
import { PERSON_TONES } from '../../core/types';
import type { MentalLoadScore, ModulePageProps, PersonTone } from '../../core/types';
import { useCollection } from '../../core/useCollection';
import { BalanceBars } from './BalanceBars';
import { computeMentalLoadSummary } from './bubbleLayout';
import { MentalLoadBubbles } from './MentalLoadBubbles';

const AREAS = [
  'Küche',
  'Haushalt',
  'Finanzen',
  'Familie',
  'Gesundheit',
  'Haus & Technik',
  'Sonstiges',
] as const;

const QUICK_TEMPLATES: readonly { title: string; area: string; mentalLoad: MentalLoadScore }[] = [
  { title: 'Wocheneinkauf planen', area: 'Küche', mentalLoad: 5 },
  { title: 'Steuern & Verträge', area: 'Finanzen', mentalLoad: 5 },
  { title: 'Geschenke & Geburtstage', area: 'Familie', mentalLoad: 4 },
  { title: 'Wäsche-Kreislauf', area: 'Haushalt', mentalLoad: 4 },
  { title: 'Arzt-Vorsorge', area: 'Gesundheit', mentalLoad: 3 },
  { title: 'Auto & Wartung', area: 'Haus & Technik', mentalLoad: 3 },
  { title: 'Küche & Müll', area: 'Küche', mentalLoad: 3 },
];

const SCORES: readonly MentalLoadScore[] = [1, 2, 3, 4, 5];

const ITEM_TARGET: Record<BubbleItem['kind'], string> = {
  task: 'tasks',
  event: 'calendar',
  birthday: 'calendar',
  shopping: 'shopping',
};

export function MentalLoadPage({ onNavigate }: ModulePageProps) {
  const { load, today, me, tasks, memberById, loading } = useHousehold();
  const { items: members, add: addMember, remove: removeMember } = useCollection('members');
  const {
    items: responsibilities,
    add: addResponsibility,
    update: updateResponsibility,
    remove: removeResponsibility,
  } = useCollection('responsibilities');

  const [merged, setMerged] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [memberName, setMemberName] = useState('');
  const [title, setTitle] = useState('');
  const [area, setArea] = useState<string>(AREAS[0]);
  const [ownerId, setOwnerId] = useState('');
  const [mentalLoad, setMentalLoad] = useState<MentalLoadScore>(3);
  const [notes, setNotes] = useState('');

  const { groups } = useMemo(
    () => computeMentalLoadSummary(members, load.bubbles),
    [members, load.bubbles],
  );
  const selected = load.bubbles.find((b) => b.id === selectedId) ?? null;
  const swap = useMemo(() => suggestSwap(load), [load]);
  const sorted = useMemo(
    () =>
      [...load.bubbles].sort(
        (a, b) => b.mentalLoad - a.mentalLoad || a.title.localeCompare(b.title, 'de'),
      ),
    [load.bubbles],
  );
  const unusedTemplates = QUICK_TEMPLATES.filter(
    (tpl) => !responsibilities.some((r) => r.title === tpl.title),
  );

  async function reassign(id: string, nextOwnerId: string | null) {
    const bubble = responsibilities.find((r) => r.id === id);
    if (!bubble || bubble.ownerId === nextOwnerId) return;
    await updateResponsibility(id, { ownerId: nextOwnerId });
    showToast({
      text: nextOwnerId
        ? `„${bubble.title}“ ist jetzt bei ${memberById.get(nextOwnerId)?.name ?? 'der anderen Person'}.`
        : `„${bubble.title}“ ist wieder offen.`,
      actionLabel: 'Rückgängig',
      onAction: () => void updateResponsibility(id, { ownerId: bubble.ownerId }),
    });
  }

  async function handleComplete(item: BubbleItem) {
    const task = tasks.find((t) => t.id === item.id);
    if (!task) return;
    const { undo } = await completeTask(task, me?.id ?? null);
    cheer();
    showToast({ text: `Erledigt: ${task.title}`, actionLabel: 'Rückgängig', onAction: () => void undo() });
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
    await addMember({ name: cleaned, initials, tone });
    setMemberName('');
  }

  async function handleRemoveMember(id: string) {
    for (const item of responsibilities.filter((r) => r.ownerId === id)) {
      await updateResponsibility(item.id, { ownerId: null });
    }
    await removeMember(id);
  }

  async function handleAddResponsibility(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    await addResponsibility({
      title: title.trim(),
      area,
      ownerId: ownerId || null,
      mentalLoad,
      notes: notes.trim(),
    });
    setTitle('');
    setNotes('');
  }

  return (
    <div className="stack-md">
      <header className="page-header">
        <div className="page-title-row">
          <h1>Balance</h1>
          <PageCompanion slot="mentalLoadHeader" moduleId="mentalload" />
        </div>
        {load.bubbles.length > 0 && (
          <button
            type="button"
            id="btn-toggle-bubble-merge"
            className="btn btn-sm"
            onClick={() => setMerged((prev) => !prev)}
          >
            <Icon name="bubbles" size={16} />
            {merged ? 'Einzeln zeigen' : 'Bündeln'}
          </button>
        )}
      </header>

      {members.length > 0 && load.bubbles.length > 0 && <BalanceBars load={load} />}

      <section className="stack-sm" aria-label="Blasen">
        {loading ? (
          <div className="card muted">Lade Blasen …</div>
        ) : load.bubbles.length === 0 ? (
          <div className="card stack-sm">
            <h2>Womit fangt ihr an?</h2>
            <div className="toolbar">
              {QUICK_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.title}
                  type="button"
                  className="chip"
                  onClick={() => void addResponsibility({ ...tpl, ownerId: null, notes: '' })}
                >
                  <Icon name="plus" size={13} /> {tpl.title}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <MentalLoadBubbles
            responsibilities={load.bubbles}
            groups={groups}
            merged={merged}
            selectedId={selectedId}
            onSelectTask={(id) => setSelectedId((prev) => (prev === id ? null : id))}
            onReassignTask={(id, nextOwnerId) => void reassign(id, nextOwnerId)}
            onToggleMerge={() => setMerged((prev) => !prev)}
          />
        )}

        {selected && !merged && (
          <div className="card bubble-panel stack-sm" role="region" aria-label={`Blase ${selected.title}`}>
            <div className="bubble-panel-head">
              <div>
                <h2>{selected.title}</h2>
                {selected.notes && <p className="muted">{selected.notes}</p>}
              </div>
              <span className="retro-lcd bubble-score" title="Grundlast + offene Sachen">
                {selected.base}
                {selected.mentalLoad > selected.base && ` + ${selected.mentalLoad - selected.base}`} ={' '}
                {selected.mentalLoad}
              </span>
            </div>

            {selected.items.length > 0 && (
              <ul className="day-list">
                {selected.items.map((item) => (
                  <li key={item.id} className="day-row">
                    {item.kind === 'task' ? (
                      <button
                        type="button"
                        className="check-btn"
                        aria-label={`${item.title} erledigen`}
                        onClick={() => void handleComplete(item)}
                      />
                    ) : (
                      <span className="day-time">
                        <Icon name={item.kind === 'shopping' ? 'cart' : 'calendar'} size={17} />
                      </span>
                    )}
                    <button
                      type="button"
                      className="day-title day-link"
                      onClick={() => onNavigate(ITEM_TARGET[item.kind])}
                    >
                      {item.title}
                    </button>
                    {item.date && (
                      <span className={`badge mono ${item.overdue ? 'badge-warn' : ''}`}>
                        {formatShortDay(item.date, today)}
                      </span>
                    )}
                    {item.memberId && item.memberId !== selected.ownerId && (
                      <PersonBadge member={memberById.get(item.memberId)} />
                    )}
                  </li>
                ))}
              </ul>
            )}

            <QuickAdd
              key={selected.id}
              id="bubble-quick-add"
              kind="task"
              label={`Sache zu ${selected.title} hinzufügen`}
              placeholder="Was gehört noch dazu?"
              preset={{ responsibilityId: selected.id, memberId: selected.ownerId }}
            />

            <div className="bubble-panel-controls">
              <div className="toolbar" role="group" aria-label="Wer trägt die Blase?">
                {members.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className="chip person-chip"
                    aria-pressed={selected.ownerId === m.id}
                    onClick={() => void reassign(selected.id, m.id)}
                  >
                    <span className={`person-chip-dot mono tone-${m.tone}`} aria-hidden="true">
                      {m.initials}
                    </span>
                    {m.name}
                  </button>
                ))}
                <button
                  type="button"
                  className="chip"
                  aria-pressed={!selected.ownerId}
                  onClick={() => void reassign(selected.id, null)}
                >
                  Offen
                </button>
              </div>
              <div className="bubble-base">
                <span>Grundlast</span>
                <div className="segmented" role="group" aria-label="Grundlast von 1 bis 5">
                  {SCORES.map((score) => (
                    <button
                      key={score}
                      type="button"
                      aria-pressed={selected.base === score}
                      onClick={() => void updateResponsibility(selected.id, { mentalLoad: score })}
                    >
                      {score}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  aria-label={`Blase ${selected.title} löschen`}
                  onClick={() => {
                    if (!window.confirm(`Blase „${selected.title}“ löschen? Aufgaben darin bleiben erhalten.`)) return;
                    void removeResponsibility(selected.id);
                    setSelectedId(null);
                  }}
                >
                  <Icon name="trash" size={16} />
                </button>
              </div>
            </div>
          </div>
        )}

        {swap && !selected && (
          <div className="hint-card hint-card-flat" role="note">
            <p>
              Wandert „{swap.bubble.title}“ zu {swap.to.name}, trägt {swap.from.name} noch{' '}
              <span className="mono">{swap.percentAfter} %</span>.
            </p>
            <div className="hint-actions">
              <PushableButton size="sm" onClick={() => void reassign(swap.bubble.id, swap.to.id)}>
                Blase abgeben
              </PushableButton>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate('checkin')}>
                In der Wochenrunde klären
              </button>
            </div>
          </div>
        )}
      </section>

      {sorted.length > 0 && (
        <Disclosure title="Alle Blasen" meta={sorted.length} tone={1}>
          <ul className="day-list">
            {sorted.map((bubble) => (
              <li key={bubble.id}>
                <button
                  type="button"
                  className="day-row"
                  onClick={() => {
                    setMerged(false);
                    setSelectedId(bubble.id);
                    document.querySelector('.ml-arena')?.scrollIntoView({ block: 'center' });
                  }}
                >
                  <PersonBadge member={bubble.ownerId ? memberById.get(bubble.ownerId) : null} />
                  <span className="day-title">{bubble.title}</span>
                  <span className="badge mono">{bubble.mentalLoad} Pkt</span>
                </button>
              </li>
            ))}
          </ul>
        </Disclosure>
      )}

      <Disclosure title="Neue Blase" tone={3}>
        <form className="form-grid" onSubmit={(e) => void handleAddResponsibility(e)}>
          {unusedTemplates.length > 0 && (
            <div className="toolbar form-wide">
              {unusedTemplates.slice(0, 5).map((tpl) => (
                <button
                  key={tpl.title}
                  type="button"
                  className="chip"
                  onClick={() => {
                    setTitle(tpl.title);
                    setArea(tpl.area);
                    setMentalLoad(tpl.mentalLoad);
                  }}
                >
                  {tpl.title}
                </button>
              ))}
            </div>
          )}
          <div className="field form-wide">
            <label htmlFor="resp-title">Worum geht es?</label>
            <input
              id="resp-title"
              className="input"
              type="text"
              placeholder="z. B. Urlaubsplanung"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="resp-area">Kategorie</label>
            <select id="resp-area" className="select" value={area} onChange={(e) => setArea(e.target.value)}>
              {AREAS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="resp-owner">Wer trägt sie?</label>
            <select id="resp-owner" className="select" value={ownerId} onChange={(e) => setOwnerId(e.target.value)}>
              <option value="">Noch offen</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <span className="field-label">Grundlast</span>
            <div className="segmented" role="group" aria-label="Grundlast von 1 bis 5">
              {SCORES.map((score) => (
                <button key={score} type="button" aria-pressed={mentalLoad === score} onClick={() => setMentalLoad(score)}>
                  {score}
                </button>
              ))}
            </div>
          </div>
          <div className="field form-wide">
            <label htmlFor="resp-notes">Was gehört dazu? (optional)</label>
            <input
              id="resp-notes"
              className="input"
              type="text"
              placeholder="z. B. Hotel, Zug, Packliste"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
          <PushableButton type="submit" id="btn-add-responsibility">
            <Icon name="plus" size={16} />
            Anlegen
          </PushableButton>
        </form>
      </Disclosure>

      <Disclosure title="Personen" meta={members.length} tone={2} defaultOpen={!loading && members.length === 0}>
        <div className="stack-sm">
          <div className="toolbar">
            {members.map((member) => (
              <div key={member.id} className={`ml-member-pill tone-${member.tone}`}>
                <span className="ml-member-avatar mono">{member.initials}</span>
                <span>{member.name}</span>
                <button
                  type="button"
                  className="ml-member-remove"
                  aria-label={`${member.name} entfernen`}
                  onClick={() => {
                    if (window.confirm(`${member.name} entfernen? Die Blasen werden wieder offen.`)) {
                      void handleRemoveMember(member.id);
                    }
                  }}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
          <form className="form-inline" onSubmit={(e) => void handleAddMember(e)}>
            <div className="field field-grow">
              <label htmlFor="member-name">Neue Person</label>
              <input
                id="member-name"
                className="input"
                type="text"
                placeholder="Name"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                required
              />
            </div>
            <PushableButton type="submit" id="btn-add-member">
              <Icon name="plus" size={16} />
              Hinzufügen
            </PushableButton>
          </form>
        </div>
      </Disclosure>
    </div>
  );
}
