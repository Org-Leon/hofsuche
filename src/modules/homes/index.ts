import type { AppModule } from '../../core/types';
import { HomesPage } from './HomesPage';

export const homesModule: AppModule = {
  id: 'homes',
  title: 'Hofsuche',
  shortTitle: 'Höfe',
  description: 'Höfe wischen statt scrollen: Wollen beide denselben, gibt es ein Match.',
  icon: 'barn',
  order: 6.5,
  navGroup: 'main',
  navSection: 'we',
  stores: ['homes', 'homeVotes', 'homeCriteria', 'homeSearch'],
  component: HomesPage,
};
