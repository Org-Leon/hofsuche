import type { AppModule } from '../../core/types';
import { WeatherPage } from './WeatherPage';

export const weatherModule: AppModule = {
  id: 'weather',
  title: 'Wetter',
  shortTitle: 'Wetter',
  description: 'DWD-Live-Wetter, 24h- & Mehrtages-Vorschau, Warnungen und dynamischer Himmel.',
  icon: 'cloudSun',
  order: 6,
  navGroup: 'main',
  navSection: 'start',
  component: WeatherPage,
};
