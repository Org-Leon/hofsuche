import type { AppModule } from '../../core/types';
import { IdeasPage } from './IdeasPage';

export const ideasModule: AppModule = {
  id: 'ideas',
  title: 'Ideen-Glas',
  shortTitle: 'Ideen',
  description: '60-FPS Fishbowl-Glas für gemeinsame Date-, Koch- & Ausflugsideen mit Wetter-Filter.',
  icon: 'jar',
  order: 6,
  navGroup: 'main',
  navSection: 'we',
  stores: ['ideas'],
  component: IdeasPage,
};
