import type { BudgetPot, Transaction } from '../../core/types';

/** Ausgaben-Kategorien, identisch zum Haushaltsbuch für automatische Kopplung */
export const BUDGET_EXPENSE_CATEGORIES = [
  'Lebensmittel',
  'Wohnen',
  'Mobilität',
  'Haushalt',
  'Freizeit',
  'Versicherung',
  'Sonstiges',
] as const;

export type BudgetHealth = 'ok' | 'warn' | 'over';

export interface MonthlyBudgetStatus {
  pot: BudgetPot;
  spent: number;
  remaining: number;
  /** Verbrauch in Prozent (kann > 100 sein bei Überschreitung) */
  percent: number;
  state: BudgetHealth;
  txCount: number;
}

export interface UnbudgetedCategory {
  category: string;
  spent: number;
  txCount: number;
}

export interface MonthlyBudgetOverview {
  items: MonthlyBudgetStatus[];
  unbudgeted: UnbudgetedCategory[];
  totalLimit: number;
  totalSpent: number;
  totalRemaining: number;
  unbudgetedSpent: number;
  overallPercent: number;
  overCount: number;
  warnCount: number;
}

export interface ProjectBudgetStatus {
  pot: BudgetPot;
  saved: number;
  target: number;
  remaining: number;
  percent: number;
  reached: boolean;
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Berechnet Verbrauch, Restbetrag und Warnstatus eines Monatsbudgets aus den Buchungen */
export function computeMonthlyBudgetStatus(
  pot: BudgetPot,
  transactions: readonly Transaction[],
  monthIso: string,
): MonthlyBudgetStatus {
  let spent = 0;
  let txCount = 0;
  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    if (!tx.date.startsWith(monthIso)) continue;
    if (tx.category !== pot.category) continue;
    spent += tx.amount;
    txCount += 1;
  }
  spent = roundMoney(spent);
  const limit = Math.max(0, pot.limit);
  const remaining = roundMoney(limit - spent);
  const percent = limit > 0 ? Math.round((spent / limit) * 100) : spent > 0 ? 100 : 0;
  const state: BudgetHealth =
    spent > limit ? 'over' : limit > 0 && spent >= limit * 0.8 ? 'warn' : 'ok';

  return { pot, spent, remaining, percent, state, txCount };
}

/** Aggregiert alle Monatsbudgets sowie nicht budgetierte Ausgaben-Kategorien eines Monats */
export function computeMonthlyBudgetOverview(
  budgets: readonly BudgetPot[],
  transactions: readonly Transaction[],
  monthIso: string,
): MonthlyBudgetOverview {
  const monthlyPots = budgets
    .filter((b) => b.kind === 'monthly')
    .sort((a, b) => a.title.localeCompare(b.title, 'de'));

  const items = monthlyPots.map((pot) => computeMonthlyBudgetStatus(pot, transactions, monthIso));

  const coveredCategories = new Set(monthlyPots.map((p) => p.category));
  const unbudgetedMap = new Map<string, { spent: number; txCount: number }>();

  for (const tx of transactions) {
    if (tx.type !== 'expense' || !tx.date.startsWith(monthIso)) continue;
    if (coveredCategories.has(tx.category)) continue;
    const prev = unbudgetedMap.get(tx.category) ?? { spent: 0, txCount: 0 };
    prev.spent = roundMoney(prev.spent + tx.amount);
    prev.txCount += 1;
    unbudgetedMap.set(tx.category, prev);
  }

  const unbudgeted: UnbudgetedCategory[] = [...unbudgetedMap.entries()]
    .map(([category, info]) => ({ category, ...info }))
    .sort((a, b) => b.spent - a.spent);

  const totalLimit = roundMoney(items.reduce((sum, item) => sum + item.pot.limit, 0));
  const totalSpent = roundMoney(items.reduce((sum, item) => sum + item.spent, 0));
  const totalRemaining = roundMoney(totalLimit - totalSpent);
  const unbudgetedSpent = roundMoney(unbudgeted.reduce((sum, u) => sum + u.spent, 0));
  const overallPercent = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;
  const overCount = items.filter((item) => item.state === 'over').length;
  const warnCount = items.filter((item) => item.state === 'warn').length;

  return {
    items,
    unbudgeted,
    totalLimit,
    totalSpent,
    totalRemaining,
    unbudgetedSpent,
    overallPercent,
    overCount,
    warnCount,
  };
}

/** Berechnet Fortschritt und Restbetrag für einen Spar- oder Projekttopf */
export function computeProjectBudgetStatus(pot: BudgetPot): ProjectBudgetStatus {
  const target = Math.max(0, pot.limit);
  const saved = roundMoney(Math.max(0, pot.saved));
  const remaining = roundMoney(Math.max(0, target - saved));
  const percent = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
  return {
    pot,
    saved,
    target,
    remaining,
    percent,
    reached: target > 0 && saved >= target,
  };
}
