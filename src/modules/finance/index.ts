import type { AppModule } from '../../core/types';
import { FinancePage } from './FinancePage';

export const financeModule: AppModule = {
  id: 'finance',
  title: 'Haushaltsbuch',
  shortTitle: 'Buchungen',
  description: 'Einnahmen, Ausgaben, Fixkosten und Monatsübersicht nach Kategorien.',
  icon: 'wallet',
  order: 8,
  navGroup: 'main',
  navSection: 'money',
  stores: ['transactions'],
  component: FinancePage,
};
