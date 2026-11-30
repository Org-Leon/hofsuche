import type { AppModule, IconName, NavSectionId } from './types';

export interface NavSectionDefinition {
  id: NavSectionId;
  label: string;
  icon: IconName;
  defaultModuleId: string;
}

export interface NavSectionGroup extends NavSectionDefinition {
  modules: AppModule[];
}

/**
 * Die 5 festen Haupt-Tabs für Mobile-Bottom-Bar und Desktop-Pill-Navigation.
 * Neue fachliche Module ordnen sich über `navSection` einfach einem Bereich zu.
 */
export const NAV_SECTIONS: readonly NavSectionDefinition[] = [
  { id: 'start', label: 'Start', icon: 'home', defaultModuleId: 'overview' },
  { id: 'shopping', label: 'Einkauf', icon: 'cart', defaultModuleId: 'shopping' },
  { id: 'tasks', label: 'Aufgaben', icon: 'checkSquare', defaultModuleId: 'tasks' },
  { id: 'calendar', label: 'Kalender', icon: 'calendar', defaultModuleId: 'calendar' },
  { id: 'finance', label: 'Finanzen', icon: 'wallet', defaultModuleId: 'finance' },
] as const;

/** Bündelt alle Hauptmodule in die 5 festen Navigationsbereiche */
export function buildNavGroups(modules: readonly AppModule[]): NavSectionGroup[] {
  return NAV_SECTIONS.map((section) => {
    const groupModules = modules.filter(
      (mod) => mod.navGroup === 'main' && mod.navSection === section.id,
    );
    return {
      ...section,
      modules: groupModules,
    };
  });
}

/** Findet den zugehörigen Haupt-Tab (inkl. Untermodule) für eine Modul-ID */
export function findNavSectionForModule(
  groups: readonly NavSectionGroup[],
  moduleId: string,
): NavSectionGroup | null {
  return groups.find((group) => group.modules.some((mod) => mod.id === moduleId)) ?? null;
}
