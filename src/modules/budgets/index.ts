import type { AppModule } from '../../core/types';
import { BudgetPage } from './BudgetPage';

export const budgetsModule: AppModule = {
  id: 'budgets',
  title: 'Budgetplaner',
  shortTitle: 'Budgets',
  description: 'Monatsbudgets pro Kategorie (gekoppelt ans Haushaltsbuch) und Spar-/Projekttöpfe.',
  icon: 'piggyBank',
  order: 8.5,
  navGroup: 'main',
  navSection: 'money',
  stores: ['budgets', 'transactions'],
  component: BudgetPage,
};
