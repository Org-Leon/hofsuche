import { HOME_PORTALS, HOME_REGIONS } from './types';
import type { HomePortal, HomeRegion, HomeSearch } from './types';

export const HOME_SEARCH_ID = 'suche';

export const REGION_LABEL: Record<HomeRegion, string> = {
  bb: 'Brandenburg', sn: 'Sachsen', st: 'Sachsen-Anhalt', th: 'Thüringen', mv: 'Mecklenburg-Vorpommern',
};
export const PORTAL_LABEL: Record<HomePortal, string> = {
  immoscout: 'ImmoScout', kleinanzeigen: 'Kleinanzeigen', immowelt: 'Immowelt', zvgPortal: 'Zwangsversteigerungen',
};
export const RADIUS_STEPS = [10, 20, 30, 50, 80, 120] as const;
/** Jedes Suchwort ist je Region eine eigene Abfrage */
export const SEARCH_LIMITS = { words: 5, blocked: 60, links: 10 } as const;

export const DEFAULT_SEARCH: HomeSearch = {
  id: HOME_SEARCH_ID, createdAt: '', updatedAt: '',
  active: true,
  regions: ['bb', 'sn'],
  place: null,
  maxPrice: 400_000,
  portals: [...HOME_PORTALS],
  words: ['Vierseitenhof', 'Dreiseitenhof', 'Resthof'],
  blocked: ['Doppelhaushälfte', 'Reihenhaus', 'Fertighaus'],
  links: [],
};

/** Ergänzt fehlende Angaben, zum Beispiel aus älteren Backups */
export function normalizeSearch(raw: Partial<HomeSearch> | null): HomeSearch {
  const list = (value: unknown, fallback: string[]) => (Array.isArray(value) ? value.filter((entry) => typeof entry === 'string') : fallback);
  return {
    ...DEFAULT_SEARCH,
    ...raw,
    id: HOME_SEARCH_ID,
    regions: HOME_REGIONS.filter((id) => list(raw?.regions, DEFAULT_SEARCH.regions).includes(id)),
    portals: HOME_PORTALS.filter((id) => list(raw?.portals, DEFAULT_SEARCH.portals).includes(id)),
    words: list(raw?.words, DEFAULT_SEARCH.words),
    blocked: list(raw?.blocked, DEFAULT_SEARCH.blocked),
    links: list(raw?.links, []),
  };
}

/** Zusammenfassung für die Titelleiste */
export function searchSummary(search: HomeSearch): string {
  if (!search.active) return 'pausiert';
  if (search.place) return `${search.place.name} +${search.place.km} km`;
  return search.regions.length === 1 ? REGION_LABEL[search.regions[0]] : `${search.regions.length} Regionen`;
}

/** Fügt Wörter an, auch mehrere mit Komma, ohne Doppelte */
export function addWords(words: readonly string[], input: string, max: number): string[] {
  const next = [...words];
  for (const word of input.split(/[,\n]/).map((entry) => entry.trim().slice(0, 40)).filter((entry) => entry.length > 1)) {
    if (!next.some((known) => known.toLocaleLowerCase('de') === word.toLocaleLowerCase('de'))) next.push(word);
  }
  return next.slice(0, max);
}
