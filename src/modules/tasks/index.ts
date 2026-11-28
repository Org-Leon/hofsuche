import type { AppModule } from '../../core/types';
import { TasksPage } from './TasksPage';

export const tasksModule: AppModule = {
  id: 'tasks',
  title: 'Aufgaben',
  shortTitle: 'Aufgaben',
  description: 'Haushaltsaufgaben und wiederkehrende Routinen nach Bereichen organisiert.',
  icon: 'checkSquare',
  order: 3,
  navGroup: 'main',
  stores: ['tasks'],
  component: TasksPage,
};
