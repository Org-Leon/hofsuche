import type { AppModule } from '../../core/types';
import { CheckInPage } from './CheckInPage';

export const checkInModule: AppModule = {
  id: 'checkin',
  title: 'Wochenrunde',
  shortTitle: 'Runde',
  description: 'Gemeinsam danken, sortieren, verteilen und Zeit zu zweit planen',
  icon: 'heart',
  order: 5,
  navGroup: 'main',
  navSection: 'we',
  stores: ['checkins', 'doneLog', 'notes'],
  component: CheckInPage,
};
