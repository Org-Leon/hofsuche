import type { AppModule } from '../../core/types';
import { SettingsPage } from './SettingsPage';

export const settingsModule: AppModule = {
  id: 'settings',
  title: 'Einstellungen',
  shortTitle: 'System',
  description: 'Farbschema, JSON-Backup (Export/Import) und Übersicht der registrierten Module.',
  icon: 'settings',
  order: 99,
  navGroup: 'system',
  component: SettingsPage,
};
