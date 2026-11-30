import type { AppModule } from '../../core/types';
import { TasksPage } from './TasksPage';

export const tasksModule: AppModule = {
  id: 'tasks',
  title: 'Aufgaben',
  shortTitle: 'Aufgaben',
  description: 'Haushaltsaufgaben und wiederkehrende Routinen mit Personen-Zuweisung.',
  icon: 'checkSquare',
  order: 3,
  navGroup: 'main',
  navSection: 'tasks',
  stores: ['tasks', 'members'],
  component: TasksPage,
};
