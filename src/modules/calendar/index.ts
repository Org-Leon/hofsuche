import type { AppModule } from '../../core/types';
import { CalendarPage } from './CalendarPage';

export const calendarModule: AppModule = {
  id: 'calendar',
  title: 'Kalender',
  shortTitle: 'Kalender',
  description: 'Termine, Arbeit, Haushalt & Geburtstage mit Geschenkideen',
  icon: 'calendar',
  order: 3,
  navGroup: 'main',
  navSection: 'calendar',
  stores: ['calendarEvents', 'members'],
  component: CalendarPage,
};
