import type { AppModule } from '../../core/types';
import { MentalLoadPage } from './MentalLoadPage';

export const mentalLoadModule: AppModule = {
  id: 'mentalload',
  title: 'Mental Load',
  shortTitle: 'Mental Load',
  description: 'Zuständigkeiten, Personen-Profile und interaktive Mental-Load-Blasen.',
  icon: 'bubbles',
  order: 4,
  navGroup: 'main',
  navSection: 'tasks',
  stores: ['members', 'responsibilities'],
  component: MentalLoadPage,
};
