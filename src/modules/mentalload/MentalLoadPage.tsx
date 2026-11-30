import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Icon } from '../../components/Icon';
import { PushableButton } from '../../components/PushableButton';
import { SceneCompanionSlot } from '../../components/SceneCompanionSlot';
import { PERSON_TONES } from '../../core/types';
import type { MentalLoadScore, PersonTone } from '../../core/types';
import { useCollection } from '../../core/useCollection';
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
];

const SCORES: readonly MentalLoadScore[] = [1, 2, 3, 4, 5];

export function MentalLoadPage() {
  const {
    items: members,
    add: addMember,
    remove: removeMember,
  } = useCollection('members');
  const {
    items: responsibilities,
    loading,
    add: addResponsibility,
    update: updateResponsibility,
    remove: removeResponsibility,
  } = useCollection('responsibilities');

  const [merged, setMerged] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [ownerFilter, setOwnerFilter] = useState<string>('all');

  // Formular: Neue Person
  const [memberName, setMemberName] = useState('');

  // Formular: Neue Zuständigkeit
  const [title, setTitle] = useState('');
  const [area, setArea] = useState<string>(AREAS[0]);
  const [ownerId, setOwnerId] = useState<string>('');
  const [mentalLoad, setMentalLoad] = useState<MentalLoadScore>(3);
  const [notes, setNotes] = useState('');

  const { totalScore, groups } = useMemo(
    () => computeMentalLoadSummary(members, responsibilities),
    [members, responsibilities],
  );

  const selectedItem = useMemo(
    () => responsibilities.find((r) => r.id === selectedId) ?? null,
    [responsibilities, selectedId],
  );

  const memberNameById = useMemo(
    () => new Map(members.map((m) => [m.id, m])),
    [members],
  );

  const visibleResponsibilities = useMemo(() => {
    const filtered =
      ownerFilter === 'all'
        ? responsibilities
        : ownerFilter === 'open'
          ? responsibilities.filter((r) => r.ownerId === null || !memberNameById.has(r.ownerId))
          : responsibilities.filter((r) => r.ownerId === ownerFilter);

    return [...filtered].sort(
      (a, b) => b.mentalLoad - a.mentalLoad || a.title.localeCompare(b.title, 'de'),
    );
  }, [responsibilities, ownerFilter, memberNameById]);

  async function handleAddMember(event: FormEvent) {
    event.preventDefault();
    const cleaned = memberName.trim();
    if (!cleaned) return;

    const nextTone: PersonTone = PERSON_TONES[members.length % PERSON_TONES.length];
    const initials = cleaned
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');

    await addMember({
      name: cleaned,
      initials: initials || cleaned[0].toUpperCase(),
      tone: nextTone,
    });
    setMemberName('');
  }

  async function handleRemoveMember(id: string) {
    const assigned = responsibilities.filter((r) => r.ownerId === id);
    for (const item of assigned) {
      await updateResponsibility(item.id, { ownerId: null });
    }
    await removeMember(id);
    if (ownerFilter === id) setOwnerFilter('all');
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

  async function handleQuickTemplate(tpl: (typeof QUICK_TEMPLATES)[number]) {
    await addResponsibility({
      title: tpl.title,
      area: tpl.area,
      ownerId: members[0]?.id ?? null,
      mentalLoad: tpl.mentalLoad,
      notes: '',
    });
  }

  return (
    <div className="stack-md">
      <header className="page-header">
        <div className="page-title-row">
          <div>
            <div className="page-eyebrow">Zuständigkeiten</div>
            <h1>Mental Load</h1>
          </div>
          <SceneCompanionSlot slot="mentalLoadHeader" size="md" />
        </div>

        <PushableButton
          id="btn-toggle-bubble-merge"
          tone="warm"
          disabled={responsibilities.length === 0}
          onClick={() => setMerged((m) => !m)}
        >
          <Icon name="bubbles" size={16} />
          {merged ? 'Einzelblasen zeigen' : 'Pro Person bündeln'}
        </PushableButton>
      </header>

      {/* Interaktive Bubble-Bühne */}
      <section className="card card-framed tone-1" aria-label="Bubble-Visualisierung">
        <div className="card-titlebar">
          <h2>Verteilung ({totalScore} Pkt)</h2>
          <div className="toolbar">
            {groups.map((g) => (
              <span key={g.id} className={`ml-legend-pill tone-${g.tone}`}>
                <span className="ml-legend-dot" />
                <span>{g.name}</span>
                <span className="mono">{g.percent} %</span>
              </span>
            ))}
          </div>
        </div>

        <div className="card-body stack-sm">
          {loading ? (
            <div className="muted">Lade Zuständigkeiten …</div>
          ) : responsibilities.length === 0 ? (
            <div className="empty-state">
              <h3>Noch keine Zuständigkeiten</h3>
              <div className="toolbar" style={{ justifyContent: 'center', marginTop: 6 }}>
                {QUICK_TEMPLATES.slice(0, 3).map((tpl) => (
                  <button
                    key={tpl.title}
                    type="button"
                    className="chip"
                    onClick={() => void handleQuickTemplate(tpl)}
                  >
                    + {tpl.title}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <MentalLoadBubbles
              responsibilities={responsibilities}
              groups={groups}
              merged={merged}
              selectedId={selectedId}
              onSelectTask={(id) => setSelectedId((prev) => (prev === id ? null : id))}
              onReassignTask={(id, nextOwnerId) => {
                void updateResponsibility(id, { ownerId: nextOwnerId });
              }}
              onToggleMerge={() => setMerged((m) => !m)}
            />
          )}

          {/* Direkt-Editor für angeklickte Blase */}
          {selectedItem && !merged && (
            <div className="ml-inspector" role="region" aria-label="Ausgewählte Blase bearbeiten">
              <div className="row-between">
                <div>
                  <strong>{selectedItem.title}</strong>{' '}
                  <span className="badge badge-tone-1">{selectedItem.area}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => {
                    void removeResponsibility(selectedItem.id);
                    setSelectedId(null);
                  }}
                >
                  <Icon name="trash" size={14} />
                  Entfernen
                </button>
              </div>

              <div className="ml-inspector-controls">
                <div className="toolbar" role="group" aria-label="Zuständige Person ändern">
                  <button
                    type="button"
                    className="chip"
                    aria-pressed={selectedItem.ownerId === null}
                    onClick={() => void updateResponsibility(selectedItem.id, { ownerId: null })}
                  >
                    Offen
                  </button>
                  {members.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className="chip"
                      aria-pressed={selectedItem.ownerId === m.id}
                      onClick={() => void updateResponsibility(selectedItem.id, { ownerId: m.id })}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>

                <div className="segmented" role="group" aria-label="Mental Load bewerten">
                  {SCORES.map((score) => (
                    <button
                      key={score}
                      type="button"
                      aria-pressed={selectedItem.mentalLoad === score}
                      onClick={() =>
                        void updateResponsibility(selectedItem.id, { mentalLoad: score })
                      }
                    >
                      {score}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Segmentierter Vergleichsbalken pro Person */}
          {totalScore > 0 && (
            <div className="ml-balance-bar" aria-label="Anteil pro Person">
              {groups
                .filter((g) => g.totalScore > 0)
                .map((g) => (
                  <div
                    key={g.id}
                    className={`ml-balance-seg tone-${g.tone}`}
                    style={{ width: `${(g.totalScore / totalScore) * 100}%` }}
                    title={`${g.name}: ${g.totalScore} Pkt (${g.percent} %)`}
                  />
                ))}
            </div>
          )}
        </div>
      </section>

      {/* Personen im Haushalt */}
      <section className="card card-framed tone-2" aria-label="Personen im Haushalt">
        <div className="card-titlebar">
          <h2>Personen ({members.length})</h2>
        </div>
        <div className="card-body stack-sm">
          <div className="toolbar">
            {members.map((member) => {
              const summary = groups.find((g) => g.id === member.id);
              return (
                <div key={member.id} className={`ml-member-pill tone-${member.tone}`}>
                  <span className="ml-member-avatar mono">{member.initials}</span>
                  <span>{member.name}</span>
                  <span className="mono">{summary?.totalScore ?? 0} Pkt</span>
                  <button
                    type="button"
                    className="ml-member-remove"
                    aria-label={`${member.name} entfernen`}
                    onClick={() => void handleRemoveMember(member.id)}
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>

          <form className="form-inline" onSubmit={(e) => void handleAddMember(e)}>
            <div className="field field-grow">
              <label htmlFor="member-name">Neue Person</label>
              <input
                id="member-name"
                className="input"
                type="text"
                placeholder="Name eingeben …"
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
      </section>

      {/* Neue Zuständigkeit anlegen */}
      <section className="card card-framed tone-3" aria-label="Zuständigkeit anlegen">
        <div className="card-titlebar">
          <h2>Zuständigkeit anlegen</h2>
        </div>
        <div className="card-body stack-sm">
          <form className="form-grid" onSubmit={(e) => void handleAddResponsibility(e)}>
            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="resp-title">Bereich / Aufgabe</label>
              <input
                id="resp-title"
                className="input"
                type="text"
                placeholder="z. B. Urlaubsplanung, Versicherungen, Kinderarzt …"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="resp-area">Kategorie</label>
              <select
                id="resp-area"
                className="select"
                value={area}
                onChange={(e) => setArea(e.target.value)}
              >
                {AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="resp-owner">Zuständig</label>
              <select
                id="resp-owner"
                className="select"
                value={ownerId}
                onChange={(e) => setOwnerId(e.target.value)}
              >
                <option value="">Offen / Unverteilt</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Mental Load (1–5)</label>
              <div className="segmented" role="group" aria-label="Mental Load auswählen">
                {SCORES.map((score) => (
                  <button
                    key={score}
                    type="button"
                    aria-pressed={mentalLoad === score}
                    onClick={() => setMentalLoad(score)}
                  >
                    {score}
                  </button>
                ))}
              </div>
            </div>

            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="resp-notes">Notiz (optional)</label>
              <input
                id="resp-notes"
                className="input"
                type="text"
                placeholder="z. B. Denken, Planen & Termine koordinieren"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="row-between" style={{ gridColumn: '1 / -1' }}>
              <div className="toolbar">
                {QUICK_TEMPLATES.slice(0, 4).map((tpl) => (
                  <button
                    key={tpl.title}
                    type="button"
                    className="chip"
                    onClick={() => void handleQuickTemplate(tpl)}
                  >
                    + {tpl.title}
                  </button>
                ))}
              </div>
              <PushableButton type="submit" id="btn-add-responsibility">
                <Icon name="plus" size={16} />
                Speichern
              </PushableButton>
            </div>
          </form>
        </div>
      </section>

      {/* Liste aller Zuständigkeiten */}
      {responsibilities.length > 0 && (
        <section className="stack-sm" aria-label="Zuständigkeitsliste">
          <div className="row-between">
            <h2>
              Alle Bereiche <span className="muted mono">({visibleResponsibilities.length})</span>
            </h2>
            <div className="toolbar" role="group" aria-label="Nach Person filtern">
              <button
                type="button"
                className="chip"
                aria-pressed={ownerFilter === 'all'}
                onClick={() => setOwnerFilter('all')}
              >
                Alle
              </button>
              {members.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="chip"
                  aria-pressed={ownerFilter === m.id}
                  onClick={() => setOwnerFilter(m.id)}
                >
                  {m.name}
                </button>
              ))}
              <button
                type="button"
                className="chip"
                aria-pressed={ownerFilter === 'open'}
                onClick={() => setOwnerFilter('open')}
              >
                Offen
              </button>
            </div>
          </div>

          <div className="list-stack">
            {visibleResponsibilities.map((item) => {
              const owner = item.ownerId ? memberNameById.get(item.ownerId) : undefined;
              const tone = owner ? owner.tone : 'person-open';
              return (
                <article key={item.id} className="list-row">
                  <div className="list-row-main">
                    <span className={`ml-score-chip mono tone-${tone}`}>ML {item.mentalLoad}</span>
                    <div className="list-row-content">
                      <span className="list-row-title">{item.title}</span>
                      <span className="list-row-meta">
                        <span className="badge badge-tone-1">{item.area}</span>
                        <span>{owner ? owner.name : 'Offen'}</span>
                        {item.notes && <span>· {item.notes}</span>}
                      </span>
                    </div>
                  </div>
                  <div className="list-row-end">
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      aria-label={`${item.title} löschen`}
                      onClick={() => void removeResponsibility(item.id)}
                    >
                      <Icon name="trash" size={16} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
