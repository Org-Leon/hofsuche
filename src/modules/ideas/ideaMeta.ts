import type { IdeaCategory, IdeaItem, IdeaWeather } from '../../core/types';
import type { CurrentWeather } from '../../core/weather';

export type IdeaWeatherFilter = 'all' | 'indoor' | 'outdoor';

export interface IdeaCategoryMeta {
  id: IdeaCategory;
  label: string;
  emoji: string;
  paperVar: string;
  sealVar: string;
}

export const IDEA_CATEGORY_META: Record<IdeaCategory, IdeaCategoryMeta> = {
  date: {
    id: 'date',
    label: 'Date',
    emoji: '💛',
    paperVar: '--idea-slip-date',
    sealVar: '--idea-seal-date',
  },
  cook: {
    id: 'cook',
    label: 'Kochen',
    emoji: '🍜',
    paperVar: '--idea-slip-cook',
    sealVar: '--idea-seal-cook',
  },
  trip: {
    id: 'trip',
    label: 'Ausflug',
    emoji: '🥾',
    paperVar: '--idea-slip-trip',
    sealVar: '--idea-seal-trip',
  },
  home: {
    id: 'home',
    label: 'Zuhause',
    emoji: '🎲',
    paperVar: '--idea-slip-home',
    sealVar: '--idea-seal-home',
  },
  surprise: {
    id: 'surprise',
    label: 'Überraschung',
    emoji: '✨',
    paperVar: '--idea-slip-surprise',
    sealVar: '--idea-seal-surprise',
  },
};

export const IDEA_WEATHER_META: Record<IdeaWeather, { label: string; emoji: string }> = {
  any: { label: 'Jedes Wetter', emoji: '🌤️' },
  indoor: { label: 'Drinnen', emoji: '🌧️' },
  outdoor: { label: 'Draußen', emoji: '☀️' },
};

export interface StarterIdeaTemplate {
  title: string;
  category: IdeaCategory;
  weather: IdeaWeather;
}

export const STARTER_IDEAS: readonly StarterIdeaTemplate[] = [
  { title: 'Glühwein-Spaziergang am Abend', category: 'date', weather: 'outdoor' },
  { title: 'Selbstgemachte Pizza-Challenge', category: 'cook', weather: 'indoor' },
  { title: 'Spieleabend ohne Handys', category: 'home', weather: 'indoor' },
  { title: 'Sonnenaufgang mit Thermoskanne', category: 'trip', weather: 'outdoor' },
  { title: 'Kino-Überraschung aussuchen', category: 'surprise', weather: 'indoor' },
  { title: 'Flohmarkt-Bummel + Kaffee', category: 'trip', weather: 'outdoor' },
  { title: 'Tapas-Abend im Wohnzimmer', category: 'cook', weather: 'indoor' },
  { title: 'Neue Eisdiele oder Café testen', category: 'date', weather: 'any' },
];

/** Prüft, ob ein Zettel zum aktuell gewählten Wetter-Filter passt */
export function matchesIdeaWeatherFilter(
  idea: Pick<IdeaItem, 'weather'>,
  filter: IdeaWeatherFilter,
): boolean {
  if (filter === 'all') return true;
  return idea.weather === 'any' || idea.weather === filter;
}

/**
 * Leitet aus dem aktuellen Live-Wetter (Bright Sky / DWD) eine sinnvolle
 * Empfehlung für Drinnen- oder Draußen-Ideen ab.
 */
export function suggestWeatherFilterFromCurrent(
  current: CurrentWeather | null | undefined,
): { filter: 'indoor' | 'outdoor'; label: string } | null {
  if (!current) return null;
  const wetIcons = new Set(['rain', 'sleet', 'snow', 'hail', 'thunderstorm', 'fog']);
  const isWet =
    wetIcons.has(current.icon) ||
    (typeof current.precipitation === 'number' && current.precipitation >= 0.2) ||
    current.temperature < 1;

  if (isWet) {
    return { filter: 'indoor', label: 'Wetter-Tipp: Drinnen' };
  }
  return { filter: 'outdoor', label: 'Wetter-Tipp: Draußen' };
}
