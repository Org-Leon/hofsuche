import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Icon } from '../../components/Icon';
import { PushableButton } from '../../components/PushableButton';
import { SceneCompanionSlot } from '../../components/SceneCompanionSlot';
import { db } from '../../core/db';
import {
  currentMonthIso,
  formatCurrency,
  formatDate,
  formatMonthLabel,
  shiftMonth,
  todayIso,
} from '../../core/format';
import { pushNotification } from '../../core/notifications';
import { useCollection } from '../../core/useCollection';
import type { TransactionType } from '../../core/types';
import { computeMonthlyBudgetStatus } from '../budgets/budgetMath';

const EXPENSE_CATEGORIES = [
  'Wohnen',
  'Lebensmittel',
  'Mobilität',
  'Haushalt',
  'Freizeit',
  'Versicherung',
  'Sonstiges',
] as const;

const INCOME_CATEGORIES = ['Gehalt', 'Nebenverdienst', 'Rückerstattung', 'Sonstiges'] as const;

const VU_CLASSES = ['vu-1', 'vu-2', 'vu-3', 'vu-4'] as const;

type FinanceFilter = 'all' | 'expense' | 'income' | 'recurring';

export function FinancePage() {
  const { items, loading, add, remove } = useCollection('transactions');
  const [month, setMonth] = useState(currentMonthIso);
  const [filter, setFilter] = useState<FinanceFilter>('all');

  const [type, setType] = useState<TransactionType>('expense');
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[1]);
  const [date, setDate] = useState(todayIso);
  const [recurring, setRecurring] = useState(false);

  const categories = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  function handleTypeChange(nextType: TransactionType) {
    setType(nextType);
    const nextCats = nextType === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
    if (!(nextCats as readonly string[]).includes(category)) {
      setCategory(nextCats[0]);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsedAmount = Number(amountInput.replace(',', '.'));
    if (!title.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) return;

    const cleanAmount = Math.round(parsedAmount * 100) / 100;
    const cleanDate = date || todayIso();
    const created = await add({
      type,
      title: title.trim(),
      amount: cleanAmount,
      category,
      date: cleanDate,
      recurring,
    });

    if (recurring) {
      void pushNotification({
        moduleId: 'finance',
        title: `Neue Fixkosten: ${created.title}`,
        detail: `${formatCurrency(cleanAmount)} · ${category} (wiederkehrend)`,
        severity: 'info',
      });
    }

    // Automatische Warnung, falls durch diese Ausgabe ein Monatsbudget überschritten wird
    if (type === 'expense') {
      const txMonth = cleanDate.slice(0, 7);
      const allBudgets = await db.getAll('budgets');
      const matching = allBudgets.filter((b) => b.kind === 'monthly' && b.category === category);
      const updatedTxList = [...items, created];
      for (const pot of matching) {
        const status = computeMonthlyBudgetStatus(pot, updatedTxList, txMonth);
        if (status.state === 'over') {
          void pushNotification({
            moduleId: 'budgets',
            title: `Budget „${pot.title}“ überschritten`,
            detail: `${formatCurrency(status.spent)} von ${formatCurrency(pot.limit)} (${formatMonthLabel(txMonth)})`,
            severity: 'warn',
            dedupeKey: `budget-over:${pot.id}:${txMonth}`,
          });
        }
      }
    }

    setTitle('');
    setAmountInput('');
    setRecurring(false);
    if (date && !date.startsWith(month)) {
      setMonth(date.slice(0, 7));
    }
  }

  const monthTransactions = useMemo(
    () =>
      items
        .filter((t) => t.date.startsWith(month))
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [items, month],
  );

  const income = useMemo(
    () => monthTransactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0),
    [monthTransactions],
  );

  const expenses = useMemo(
    () => monthTransactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
    [monthTransactions],
  );

  const balance = income - expenses;

  const filtered = useMemo(() => {
    if (filter === 'expense') return monthTransactions.filter((t) => t.type === 'expense');
    if (filter === 'income') return monthTransactions.filter((t) => t.type === 'income');
    if (filter === 'recurring') return monthTransactions.filter((t) => t.recurring);
    return monthTransactions;
  }, [monthTransactions, filter]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of monthTransactions) {
      if (tx.type !== 'expense') continue;
      map.set(tx.category, (map.get(tx.category) ?? 0) + tx.amount);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [monthTransactions]);

  return (
    <div className="stack-md">
      <header className="page-header">
        <div className="page-title-row">
          <div>
            <div className="page-eyebrow">Finanzen</div>
            <h1>Haushaltsbuch</h1>
          </div>
          <SceneCompanionSlot slot="financeHeader" size="md" />
        </div>

        <div className="month-nav" aria-label="Monatsauswahl">
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            aria-label="Vorheriger Monat"
            onClick={() => setMonth((m) => shiftMonth(m, -1))}
          >
            <Icon name="chevronLeft" size={18} />
          </button>
          <span className="month-nav-label">{formatMonthLabel(month)}</span>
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

      <section className="stat-grid" aria-label="Monatsübersicht">
        <div className="card stat-card tone-1">
          <span className="stat-label">Einnahmen</span>
          <span className="stat-value positive">{formatCurrency(income)}</span>
        </div>
        <div className="card stat-card tone-3">
          <span className="stat-label">Ausgaben</span>
          <span className="stat-value negative">{formatCurrency(expenses)}</span>
        </div>
        <div className="card stat-card tone-2">
          <span className="stat-label">Saldo</span>
          <span
            className={`stat-value ${balance > 0 ? 'positive' : balance < 0 ? 'negative' : ''}`}
          >
            {formatCurrency(balance)}
          </span>
        </div>
      </section>

      <section className="card card-framed tone-1" aria-label="Neue Buchung">
        <div className="card-titlebar">
          <h2>Buchung hinzufügen</h2>
          <div className="segmented" role="group" aria-label="Buchungstyp">
            <button
              type="button"
              aria-pressed={type === 'expense'}
              onClick={() => handleTypeChange('expense')}
            >
              Ausgabe
            </button>
            <button
              type="button"
              aria-pressed={type === 'income'}
              onClick={() => handleTypeChange('income')}
            >
              Einnahme
            </button>
          </div>
        </div>

        <div className="card-body">
          <form className="form-grid" onSubmit={(e) => void handleSubmit(e)}>
            <div className="field">
              <label htmlFor="tx-title">Bezeichnung</label>
              <input
                id="tx-title"
                className="input"
                type="text"
                placeholder={type === 'expense' ? 'z. B. Wocheneinkauf' : 'z. B. Gehalt'}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="tx-amount">Betrag (€)</label>
              <input
                id="tx-amount"
                className="input mono"
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="tx-category">Kategorie</label>
              <select
                id="tx-category"
                className="select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="tx-date">Datum</label>
              <input
                id="tx-date"
                className="input"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="row-between" style={{ gridColumn: '1 / -1' }}>
              <label
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.86rem' }}
              >
                <input
                  id="tx-recurring"
                  type="checkbox"
                  checked={recurring}
                  onChange={(e) => setRecurring(e.target.checked)}
                />
                Wiederkehrende Buchung (Fixkosten / Dauerauftrag)
              </label>

              <PushableButton type="submit" id="btn-add-transaction">
                <Icon name="plus" size={16} />
                Speichern
              </PushableButton>
            </div>
          </form>
        </div>
      </section>

      {categoryBreakdown.length > 0 && (
        <section className="card card-framed tone-2" aria-label="Ausgaben nach Kategorie">
          <div className="card-titlebar">
            <h2>Ausgaben nach Kategorie</h2>
            <span className="mono" style={{ fontSize: '0.82rem', fontWeight: 700 }}>
              {formatCurrency(expenses)}
            </span>
          </div>
          <div className="card-body">
            <div className="breakdown-list">
              {categoryBreakdown.map(([cat, total], index) => {
                const pct = expenses > 0 ? Math.round((total / expenses) * 100) : 0;
                const vuClass = VU_CLASSES[index % VU_CLASSES.length];
                return (
                  <div key={cat} className="breakdown-item">
                    <div className="breakdown-head">
                      <span>{cat}</span>
                      <span className="mono">
                        {formatCurrency(total)} <span className="muted">({pct} %)</span>
                      </span>
                    </div>
                    <div className="progress-track">
                      <div className={`progress-fill ${vuClass}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <section className="stack-sm" aria-label="Buchungsliste">
        <div className="row-between">
          <h2>
            Buchungen <span className="muted mono">({filtered.length})</span>
          </h2>
          <div className="toolbar" role="group" aria-label="Buchungen filtern">
            {(
              [
                ['all', 'Alle'],
                ['expense', 'Ausgaben'],
                ['income', 'Einnahmen'],
                ['recurring', 'Fixkosten'],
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
          <div className="card muted">Lade Buchungen …</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <h3>Keine Buchungen in {formatMonthLabel(month)}</h3>
            <p>Lege oben eine erste Einnahme oder Ausgabe für diesen Monat an.</p>
          </div>
        ) : (
          <div className="list-stack">
            {filtered.map((tx) => (
              <article key={tx.id} className="list-row">
                <div className="list-row-main">
                  <div className="list-row-content">
                    <span className="list-row-title">{tx.title}</span>
                    <span className="list-row-meta">
                      <span className="mono">{formatDate(tx.date)}</span>
                      <span className="badge">{tx.category}</span>
                      {tx.recurring && <span className="badge badge-accent">Fix</span>}
                    </span>
                  </div>
                </div>
                <div className="list-row-end">
                  <span
                    className="mono"
                    style={{
                      fontWeight: 700,
                      color: tx.type === 'income' ? 'var(--ok)' : 'var(--ink)',
                    }}
                  >
                    {tx.type === 'income' ? '+' : '−'}
                    {formatCurrency(tx.amount)}
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon"
                    aria-label={`${tx.title} löschen`}
                    onClick={() => void remove(tx.id)}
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
