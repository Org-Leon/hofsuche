import type { AppModule } from '../../core/types';
import { FinancePage } from './FinancePage';

export const financeModule: AppModule = {
  id: 'finance',
  title: 'Haushaltsbuch',
  shortTitle: 'Finanzen',
  description: 'Einnahmen, Ausgaben, Fixkosten und Monatsübersicht nach Kategorien.',
  icon: 'wallet',
  order: 1,
  navGroup: 'main',
  navSection: 'finance',
  stores: ['transactions'],
  component: FinancePage,
};
