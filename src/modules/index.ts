import { registerModules } from '../core/registry';
import { budgetsModule } from './budgets';
import { calendarModule } from './calendar';
import { checkInModule } from './checkin';
import { chessModule } from './chess';
import { financeModule } from './finance';
import { homesModule } from './homes';
import { ideasModule } from './ideas';
import { mentalLoadModule } from './mentalload';
import { overviewModule } from './overview';
import { settingsModule } from './settings';
import { shoppingModule } from './shopping';
import { tasksModule } from './tasks';
import { weatherModule } from './weather';

/**
 * Zentrale Modul-Registrierung des Haushaltsplaners.
 *
 * Um ein neues Modul hinzuzufügen (z. B. Essensplan, Vorrat, Verträge):
 * 1. Ordner unter `src/modules/<modulname>/` anlegen (`<Name>Page.tsx` + `index.ts` mit `AppModule`).
 * 2. Bei Bedarf einen neuen Store-Namen in `src/core/types.ts` (`STORE_NAMES` & `StoreTypeMap`)
 *    ergänzen und `DB_SCHEMA_VERSION` in `src/core/db.ts` erhöhen.
 * 3. Das Modul hier in das Array aufnehmen.
 */
export const appModules = registerModules([
  overviewModule,
  financeModule,
  budgetsModule,
  shoppingModule,
  calendarModule,
  ideasModule,
  homesModule,
  tasksModule,
  mentalLoadModule,
  checkInModule,
  weatherModule,
  chessModule,
  settingsModule,
]);
