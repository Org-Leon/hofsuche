import type { AppModule } from '../../core/types';
import { OverviewPage } from './OverviewPage';

export const overviewModule: AppModule = {
  id: 'overview',
  title: 'Zuhause',
  shortTitle: 'Zuhause',
  description: 'Das Zimmer mit allen Bereichen und allem, was heute ansteht.',
  icon: 'home',
  order: 0,
  navGroup: 'main',
  navSection: 'home',
  component: OverviewPage,
};
