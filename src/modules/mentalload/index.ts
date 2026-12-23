import type { AppModule } from '../../core/types';
import { MentalLoadPage } from './MentalLoadPage';

export const mentalLoadModule: AppModule = {
  id: 'mentalload',
  title: 'Balance',
  shortTitle: 'Balance',
  description: 'Lebende Mental-Load-Blasen: wer trägt was im Kopf, wer macht es.',
  icon: 'scale',
  order: 4,
  navGroup: 'main',
  navSection: 'we',
  stores: ['members', 'responsibilities'],
  component: MentalLoadPage,
};
