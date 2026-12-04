import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Icon } from '../../components/Icon';
import { PushableButton } from '../../components/PushableButton';
import { SceneCompanionSlot } from '../../components/SceneCompanionSlot';
import {
  currentMonthIso,
  formatCurrency,
  formatDate,
  formatMonthLabel,
  shiftMonth,
} from '../../core/format';
import { pushNotification } from '../../core/notifications';
import type { BudgetKind, BudgetPot, ModulePageProps } from '../../core/types';
import { useCollection } from '../../core/useCollection';
import {
  BUDGET_EXPENSE_CATEGORIES,
  computeMonthlyBudgetOverview,
  computeProjectBudgetStatus,
} from './budgetMath';

function parseEuro(raw: string): number {
  const normalized = raw.replace(/\s+/g, '').replace(',', '.');
  const num = Number(normalized);
  return Number.isFinite(num) ? Math.round(num * 100) / 100 : Number.NaN;
}

export function BudgetPage({ onNavigate }: ModulePageProps) {
  const { items: budgets, loading: budgetsLoading, add, update, remove } = useCollection('budgets');
  const { items: transactions, loading: txLoading } = useCollection('transactions');

  const [month, setMonth] = useState(currentMonthIso);

  // Formular: neuen Topf anlegen
  const [kind, setKind] = useState<BudgetKind>('monthly');
  const [category, setCategory] = useState<string>(BUDGET_EXPENSE_CATEGORIES[0]);
  const [title, setTitle] = useState('');
  const [limitInput, setLimitInput] = useState('');
  const [savedInput, setSavedInput] = useState('');
  const [targetDate, setTargetDate] = useState('');

  // Inline-Limit-Bearbeitung für Monatsbudgets
  const [editingLimitId, setEditingLimitId] = useState<string | null>(null);
  const [editingLimitValue, setEditingLimitValue] = useState('');

  // Individuelle Ein-/Auszahlung für Projekttöpfe
  const [customDeltaById, setCustomDeltaById] = useState<Record<string, string>>({});

  const monthlyOverview = useMemo(
    () => computeMonthlyBudgetOverview(budgets, transactions, month),
    [budgets, transactions, month],
  );

  const projectItems = useMemo(
    () =>
      budgets
        .filter((b) => b.kind === 'project')
        .sort((a, b) => a.title.localeCompare(b.title, 'de'))
        .map(computeProjectBudgetStatus),
    [budgets],
  );

  const totalProjectsSaved = useMemo(
    () => projectItems.reduce((sum, p) => sum + p.saved, 0),
    [projectItems],
  );
  const totalProjectsTarget = useMemo(
    () => projectItems.reduce((sum, p) => sum + p.target, 0),
    [projectItems],
  );

  const loading = budgetsLoading || txLoading;

  async function handleCreateBudget(event: FormEvent) {
    event.preventDefault();
    const limit = parseEuro(limitInput);
    if (!Number.isFinite(limit) || limit <= 0) return;

    const cleanTitle = kind === 'monthly' ? title.trim() || category : title.trim();
    if (!cleanTitle) return;

    const initialSaved = kind === 'project' && savedInput.trim() ? parseEuro(savedInput) : 0;

    await add({
      title: cleanTitle,
      kind,
      category: kind === 'monthly' ? category : 'Sparziel',
      limit,
      saved: Number.isFinite(initialSaved) && initialSaved > 0 ? initialSaved : 0,
      targetDate: kind === 'project' && targetDate ? targetDate : undefined,
    });

    setTitle('');
    setLimitInput('');
    setSavedInput('');
    setTargetDate('');
  }

  function handleQuickPrefillCategory(cat: string, spent: number) {
    setKind('monthly');
    setCategory(cat);
    setTitle(cat);
    // Praktischer Vorschlag: auf nächste 50 € aufrunden
    const suggested = Math.max(50, Math.ceil((spent * 1.15) / 50) * 50);
    setLimitInput(String(suggested));
    document.getElementById('budget-limit')?.focus();
  }

  function startEditLimit(pot: BudgetPot) {
    setEditingLimitId(pot.id);
    setEditingLimitValue(String(pot.limit).replace('.', ','));
  }

  async function saveEditLimit(id: string) {
    const nextLimit = parseEuro(editingLimitValue);
    const targetPot = budgets.find((b) => b.id === id);
    if (Number.isFinite(nextLimit) && nextLimit > 0) {
      await update(id, { limit: nextLimit });
      if (targetPot && nextLimit !== targetPot.limit) {
        void pushNotification({
          moduleId: 'budgets',
          title: `Budgetlimit geändert: ${targetPot.title}`,
          detail: `Neues Monatslimit: ${formatCurrency(nextLimit)} (vorher ${formatCurrency(targetPot.limit)})`,
          severity: 'info',
        });
      }
    }
    setEditingLimitId(null);
    setEditingLimitValue('');
  }

  async function adjustProjectSaved(pot: BudgetPot, delta: number) {
    if (!Number.isFinite(delta) || delta === 0) return;
    const nextSaved = Math.max(0, Math.round((pot.saved + delta) * 100) / 100);
    await update(pot.id, { saved: nextSaved });
    if (pot.saved < pot.limit && nextSaved >= pot.limit && pot.limit > 0) {
      void pushNotification({
        moduleId: 'budgets',
        title: `Sparziel erreicht: ${pot.title}`,
        detail: `${formatCurrency(nextSaved)} von ${formatCurrency(pot.limit)} angespart.`,
        severity: 'ok',
        dedupeKey: `project-reached:${pot.id}`,
      });
    }
  }

  async function handleCustomDeltaSubmit(event: FormEvent, pot: BudgetPot) {
    event.preventDefault();
    const raw = customDeltaById[pot.id] ?? '';
    const delta = parseEuro(raw);
    if (!Number.isFinite(delta) || delta === 0) return;
    await adjustProjectSaved(pot, delta);
    setCustomDeltaById((prev) => ({ ...prev, [pot.id]: '' }));
  }

  return (
    <div className="stack-md">
      <header className="page-header">
        <div className="page-title-row">
          <div>
            <div className="page-eyebrow">Finanzen</div>
            <h1>Budgetplaner</h1>
          </div>
          <SceneCompanionSlot slot="financeHeader" size="md" />
        </div>

        <div className="month-nav" aria-label="Monat wählen">
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            aria-label="Vorheriger Monat"
            onClick={() => setMonth((m) => shiftMonth(m, -1))}
          >
            <Icon name="chevronLeft" size={18} />
          </button>
          <span className="month-label">{formatMonthLabel(month)}</span>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            aria-label="Nächster Monat"
            onClick={() => setMonth((m) => shiftMonth(m, 1))}
          >
            <Icon name="chevronRight" size={18} />
          </button>
        </div>
      </header>

      {/* Kennzahlen */}
      <section className="stat-grid" aria-label="Budget-Kennzahlen">
        <div className="card stat-card tone-1">
          <span className="stat-label">
            <span>Geplant · {formatMonthLabel(month)}</span>
            <span className="stat-icon-badge" aria-hidden="true">
              <Icon name="piggyBank" size={17} />
            </span>
          </span>
          <span className="stat-value">{formatCurrency(monthlyOverview.totalLimit)}</span>
          <span className="stat-meta">
            {monthlyOverview.items.length}{' '}
            {monthlyOverview.items.length === 1 ? 'Monatsbudget' : 'Monatsbudgets'}
          </span>
        </div>

        <div className="card stat-card tone-2">
          <span className="stat-label">
            <span>Verbraucht</span>
            <span className="stat-icon-badge" aria-hidden="true">
              <Icon name="wallet" size={17} />
            </span>
          </span>
          <span
            className={`stat-value ${monthlyOverview.overCount > 0 ? 'negative' : ''}`}
          >
            {formatCurrency(monthlyOverview.totalSpent)}
          </span>
          <span className="stat-meta mono">
            {monthlyOverview.overallPercent} % genutzt
            {monthlyOverview.overCount > 0 ? ` · ${monthlyOverview.overCount} über Limit` : ''}
          </span>
        </div>

        <div className="card stat-card tone-3">
          <span className="stat-label">
            <span>Restbudget</span>
            <span className="stat-icon-badge" aria-hidden="true">
              <Icon name="sparkles" size={17} />
            </span>
          </span>
          <span
            className={`stat-value ${monthlyOverview.totalRemaining >= 0 ? 'positive' : 'negative'}`}
          >
            {formatCurrency(monthlyOverview.totalRemaining)}
          </span>
          <span className="stat-meta mono">
            {projectItems.length > 0
              ? `Spartöpfe: ${formatCurrency(totalProjectsSaved)} / ${formatCurrency(totalProjectsTarget)}`
              : monthlyOverview.unbudgetedSpent > 0
                ? `+${formatCurrency(monthlyOverview.unbudgetedSpent)} ohne Budget`
                : 'Alles im Rahmen'}
          </span>
        </div>
      </section>

      {/* Monatsbudgets (gekoppelt ans Haushaltsbuch) */}
      <section className="card card-framed tone-1" aria-label="Monatsbudgets">
        <div className="card-titlebar">
          <h2>Monatsbudgets · {formatMonthLabel(month)}</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onNavigate('finance')}
          >
            Buchungen öffnen
          </button>
        </div>
        <div className="card-body stack-sm">
          {loading ? (
            <div className="muted">Lade Budgets …</div>
          ) : monthlyOverview.items.length === 0 ? (
            <div className="empty-state">
              <h3>Noch keine Monatsbudgets angelegt</h3>
            </div>
          ) : (
            <div className="budget-list">
              {monthlyOverview.items.map((item) => {
                const barWidth = Math.min(100, item.percent);
                const vuClass =
                  item.state === 'over'
                    ? 'vu-danger'
                    : item.state === 'warn'
                      ? 'vu-warn'
                      : 'vu-ok';
                const badgeClass =
                  item.state === 'over'
                    ? 'badge-danger'
                    : item.state === 'warn'
                      ? 'badge-warn'
                      : 'badge-ok';

                return (
                  <article
                    key={item.pot.id}
                    className={`budget-item ${item.state === 'over' ? 'is-over' : ''}`}
                  >
                    <div className="budget-item-head">
                      <div className="budget-item-title-wrap">
                        <strong>{item.pot.title}</strong>
                        {item.pot.title !== item.pot.category && (
                          <span className="badge">{item.pot.category}</span>
                        )}
                        <span className={`badge mono ${badgeClass}`}>
                          {item.state === 'over'
                            ? `+${formatCurrency(Math.abs(item.remaining))} über Limit`
                            : `${item.percent} %`}
                        </span>
                      </div>

                      <div className="budget-item-actions">
                        {editingLimitId === item.pot.id ? (
                          <form
                            className="budget-inline-edit"
                            onSubmit={(e) => {
                              e.preventDefault();
                              void saveEditLimit(item.pot.id);
                            }}
                          >
                            <label htmlFor={`edit-limit-${item.pot.id}`} className="sr-only">
                              Neues Limit in Euro
                            </label>
                            <input
                              id={`edit-limit-${item.pot.id}`}
                              className="input"
                              type="text"
                              inputMode="decimal"
                              value={editingLimitValue}
                              onChange={(e) => setEditingLimitValue(e.target.value)}
                              autoFocus
                            />
                            <PushableButton type="submit" size="sm">
                              OK
                            </PushableButton>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => setEditingLimitId(null)}
                            >
                              ×
                            </button>
                          </form>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm mono"
                            title="Monatslimit anpassen"
                            onClick={() => startEditLimit(item.pot)}
                          >
                            Limit: {formatCurrency(item.pot.limit)}
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          aria-label={`${item.pot.title} löschen`}
                          onClick={() => void remove(item.pot.id)}
                        >
                          <Icon name="trash" size={15} />
                        </button>
                      </div>
                    </div>

                    <div className="progress-track" aria-hidden="true">
                      <div
                        className={`progress-fill ${vuClass}`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>

                    <div className="budget-item-meta mono">
                      <span>
                        Ausgegeben: <strong>{formatCurrency(item.spent)}</strong> ({item.txCount}{' '}
                        {item.txCount === 1 ? 'Buchung' : 'Buchungen'})
                      </span>
                      <span className={item.remaining < 0 ? 'negative' : 'positive'}>
                        {item.remaining >= 0
                          ? `Rest: ${formatCurrency(item.remaining)}`
                          : `Überschritten: ${formatCurrency(Math.abs(item.remaining))}`}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {monthlyOverview.unbudgeted.length > 0 && (
            <div className="budget-unbudgeted">
              <div className="budget-unbudgeted-head">
                <strong>Ausgaben ohne Budget in {formatMonthLabel(month)}</strong>
                <span className="mono muted">{formatCurrency(monthlyOverview.unbudgetedSpent)}</span>
              </div>
              <div className="toolbar">
                {monthlyOverview.unbudgeted.map((u) => (
                  <button
                    key={u.category}
                    type="button"
                    className="chip"
                    onClick={() => handleQuickPrefillCategory(u.category, u.spent)}
                  >
                    <span>+ {u.category}</span>
                    <span className="mono muted">{formatCurrency(u.spent)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Spar- & Projekttöpfe */}
      <section className="card card-framed tone-2" aria-label="Spar- und Projekttöpfe">
        <div className="card-titlebar">
          <h2>Spar- &amp; Projekttöpfe</h2>
          <span className="mono" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
            {formatCurrency(totalProjectsSaved)} / {formatCurrency(totalProjectsTarget)}
          </span>
        </div>
        <div className="card-body">
          {projectItems.length === 0 ? (
            <div className="empty-state">
              <h3>Noch keine Spartöpfe angelegt</h3>
            </div>
          ) : (
            <div className="budget-project-grid">
              {projectItems.map((proj) => (
                <article key={proj.pot.id} className="budget-project-card">
                  <div className="budget-item-head">
                    <div className="budget-item-title-wrap">
                      <strong>{proj.pot.title}</strong>
                      <span className={`badge mono ${proj.reached ? 'badge-ok' : 'badge-tone-2'}`}>
                        {proj.reached ? 'Ziel erreicht' : `${proj.percent} %`}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      aria-label={`${proj.pot.title} löschen`}
                      onClick={() => void remove(proj.pot.id)}
                    >
                      <Icon name="trash" size={15} />
                    </button>
                  </div>

                  <div className="budget-project-amounts mono">
                    <strong>{formatCurrency(proj.saved)}</strong>
                    <span className="muted">von {formatCurrency(proj.target)}</span>
                  </div>

                  <div className="progress-track" aria-hidden="true">
                    <div
                      className={`progress-fill ${proj.reached ? 'vu-ok' : 'vu-2'}`}
                      style={{ width: `${proj.percent}%` }}
                    />
                  </div>

                  <div className="budget-item-meta mono">
                    <span>
                      {proj.reached
                        ? 'Komplett angespart'
                        : `Noch ${formatCurrency(proj.remaining)}`}
                    </span>
                    {proj.pot.targetDate && <span>Ziel: {formatDate(proj.pot.targetDate)}</span>}
                  </div>

                  <div className="budget-project-controls">
                    <div className="toolbar">
                      {[25, 50, 100].map((step) => (
                        <button
                          key={step}
                          type="button"
                          className="chip"
                          onClick={() => void adjustProjectSaved(proj.pot, step)}
                        >
                          +{step} €
                        </button>
                      ))}
                    </div>
                    <form
                      className="budget-delta-form"
                      onSubmit={(e) => void handleCustomDeltaSubmit(e, proj.pot)}
                    >
                      <label htmlFor={`delta-${proj.pot.id}`} className="sr-only">
                        Betrag einzahlen oder abziehen
                      </label>
                      <input
                        id={`delta-${proj.pot.id}`}
                        className="input"
                        type="text"
                        inputMode="decimal"
                        placeholder="+/- €"
                        value={customDeltaById[proj.pot.id] ?? ''}
                        onChange={(e) =>
                          setCustomDeltaById((prev) => ({
                            ...prev,
                            [proj.pot.id]: e.target.value,
                          }))
                        }
                      />
                      <PushableButton type="submit" size="sm">
                        Buchen
                      </PushableButton>
                    </form>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Neuen Budget- oder Spartopf anlegen */}
      <section className="card card-framed tone-3" aria-label="Neuen Budgettopf anlegen">
        <div className="card-titlebar">
          <h2>Neuer Topf</h2>
          <div className="segmented" role="group" aria-label="Budget-Art wählen">
            <button
              type="button"
              className="segmented-btn"
              aria-pressed={kind === 'monthly'}
              onClick={() => setKind('monthly')}
            >
              Monatsbudget
            </button>
            <button
              type="button"
              className="segmented-btn"
              aria-pressed={kind === 'project'}
              onClick={() => setKind('project')}
            >
              Spartopf
            </button>
          </div>
        </div>
        <div className="card-body">
          <form className="form-grid" onSubmit={(e) => void handleCreateBudget(e)}>
            {kind === 'monthly' ? (
              <>
                <div className="field">
                  <label htmlFor="budget-category">Kategorie (Haushaltsbuch)</label>
                  <select
                    id="budget-category"
                    className="select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {BUDGET_EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="budget-title">Name (optional)</label>
                  <input
                    id="budget-title"
                    className="input"
                    type="text"
                    placeholder={category}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="budget-limit">Monatslimit (€)</label>
                  <input
                    id="budget-limit"
                    className="input"
                    type="text"
                    inputMode="decimal"
                    placeholder="z. B. 450"
                    value={limitInput}
                    onChange={(e) => setLimitInput(e.target.value)}
                    required
                  />
                </div>
              </>
            ) : (
              <>
                <div className="field">
                  <label htmlFor="budget-title">Name des Spartopfs</label>
                  <input
                    id="budget-title"
                    className="input"
                    type="text"
                    placeholder="z. B. Sommerurlaub, Geschenke …"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="budget-limit">Zielbetrag (€)</label>
                  <input
                    id="budget-limit"
                    className="input"
                    type="text"
                    inputMode="decimal"
                    placeholder="z. B. 1500"
                    value={limitInput}
                    onChange={(e) => setLimitInput(e.target.value)}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="budget-saved">Startguthaben (€)</label>
                  <input
                    id="budget-saved"
                    className="input"
                    type="text"
                    inputMode="decimal"
                    placeholder="0"
                    value={savedInput}
                    onChange={(e) => setSavedInput(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="budget-target-date">Zieldatum (optional)</label>
                  <input
                    id="budget-target-date"
                    className="input"
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                  />
                </div>
              </>
            )}

            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <PushableButton type="submit" id="btn-add-budget" fullWidth>
                <Icon name="plus" size={16} />
                {kind === 'monthly' ? 'Budget anlegen' : 'Spartopf anlegen'}
              </PushableButton>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
