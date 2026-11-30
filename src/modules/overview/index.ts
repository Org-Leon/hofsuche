import type { AppModule } from '../../core/types';
import { OverviewPage } from './OverviewPage';

export const overviewModule: AppModule = {
  id: 'overview',
  title: 'Übersicht',
  shortTitle: 'Übersicht',
  description: 'Startseite mit Kennzahlen und Schnellzugriff auf alle Haushaltsbereiche.',
  icon: 'home',
  order: 0,
  navGroup: 'main',
  navSection: 'start',
  component: OverviewPage,
};
