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
 * Die 4 festen Haupt-Tabs; dazwischen sitzt „＋ Abladen“.
 * Neue fachliche Module ordnen sich über `navSection` einem Bereich zu.
 */
export const NAV_SECTIONS: readonly NavSectionDefinition[] = [
  { id: 'home', label: 'Zuhause', icon: 'home', defaultModuleId: 'overview' },
  { id: 'daily', label: 'Alltag', icon: 'checkSquare', defaultModuleId: 'tasks' },
  { id: 'we', label: 'Wir', icon: 'scale', defaultModuleId: 'mentalload' },
  { id: 'money', label: 'Geld', icon: 'wallet', defaultModuleId: 'finance' },
] as const;

/** Bündelt alle Hauptmodule in die festen Navigationsbereiche */
export function buildNavGroups(modules: readonly AppModule[]): NavSectionGroup[] {
  return NAV_SECTIONS.map((section) => ({
    ...section,
    modules: modules.filter((mod) => mod.navGroup === 'main' && mod.navSection === section.id),
  }));
}

/** Findet den zugehörigen Haupt-Tab (inkl. Untermodule) für eine Modul-ID */
export function findNavSectionForModule(
  groups: readonly NavSectionGroup[],
  moduleId: string,
): NavSectionGroup | null {
  return groups.find((group) => group.modules.some((mod) => mod.id === moduleId)) ?? null;
}

/* ---------- Jeder Bereich merkt sich die zuletzt geöffnete Seite ---------- */

const LAST_VISITED_KEY = 'haushaltsplaner.nav.lastVisited';

function readLastVisited(): Record<string, string> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(LAST_VISITED_KEY) ?? '{}');
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function rememberVisit(sectionId: NavSectionId, moduleId: string): void {
  try {
    localStorage.setItem(
      LAST_VISITED_KEY,
      JSON.stringify({ ...readLastVisited(), [sectionId]: moduleId }),
    );
  } catch {
    // Ohne Speicher öffnet der Bereich seine Standardseite
  }
}

/** Zielseite beim Antippen eines Bereichs; „Zuhause“ führt immer ins Zimmer */
export function resolveSectionTarget(group: NavSectionGroup): string {
  const last = group.id === 'home' ? undefined : readLastVisited()[group.id];
  const candidates = [last, group.defaultModuleId, group.modules[0]?.id];
  return candidates.find((id) => id && group.modules.some((mod) => mod.id === id)) ?? group.defaultModuleId;
}
