import { useCallback, useEffect, useState } from 'react';
import { detectDateOccasion } from './holidays';
import { formatTemperature, formatWeatherCondition } from './weather';
import type { CurrentWeather } from './weather';

export const SKY_SCENE_IDS = ['sunny', 'rain', 'autumn', 'christmas', 'birthday'] as const;
export type ResolvedSkyScene = (typeof SKY_SCENE_IDS)[number];
export type SkyScenePreference = 'auto' | ResolvedSkyScene;

export interface SkySceneMeta {
  id: ResolvedSkyScene;
  label: string;
  shortLabel: string;
  emoji: string;
  subtitle: string;
  darkSky: boolean;
  fx: 'none' | 'rain' | 'dusk' | 'snow' | 'confetti';
  cloudOpacity: number;
}

export const SKY_SCENES: Record<ResolvedSkyScene, SkySceneMeta> = {
  sunny: {
    id: 'sunny',
    label: 'Sonnig (Cirrus Sky)',
    shortLabel: 'Sonnig',
    emoji: '☀️',
    subtitle: 'Klarer Himmel · Freundlicher Tag',
    darkSky: false,
    fx: 'none',
    cloudOpacity: 0.94,
  },
  rain: {
    id: 'rain',
    label: 'Regen',
    shortLabel: 'Regen',
    emoji: '🌧️',
    subtitle: 'Ruhiges Schieferblau · Leichter Regen',
    darkSky: true,
    fx: 'rain',
    cloudOpacity: 0.72,
  },
  autumn: {
    id: 'autumn',
    label: 'Herbst-Abend',
    shortLabel: 'Abendrot',
    emoji: '🌅',
    subtitle: 'Goldenes Abendrot · Feierabend-Ruhe',
    darkSky: true,
    fx: 'dusk',
    cloudOpacity: 0.68,
  },
  christmas: {
    id: 'christmas',
    label: 'Weihnachten v1.0',
    shortLabel: 'Weihnachten',
    emoji: '🎄',
    subtitle: 'Weihnachts-Edition · Rot & Tannengrün',
    darkSky: true,
    fx: 'snow',
    cloudOpacity: 0.4,
  },
  birthday: {
    id: 'birthday',
    label: 'Geburtstag / Fest',
    shortLabel: 'Festtag',
    emoji: '🎉',
    subtitle: 'Besonderes Ereignis · Feiertags-Stimmung',
    darkSky: false,
    fx: 'confetti',
    cloudOpacity: 0.92,
  },
};

export interface AutoSceneContext {
  weather?: CurrentWeather | null;
  birthdayTitles?: readonly string[];
}

export interface AutoSceneResolution {
  scene: ResolvedSkyScene;
  reason: string;
  /** Optionaler Partikel-Override (z. B. echter Schneefall im Januar ohne Weihnachts-Farben) */
  fxOverride?: SkySceneMeta['fx'];
}

const SCENE_STORAGE_KEY = 'haushaltsplaner.skyScene';
const CALM_STORAGE_KEY = 'haushaltsplaner.calmBackdrop';

type Listener = () => void;
const listeners = new Set<Listener>();
let sharedAutoContext: AutoSceneContext = {};

function emitChange(): void {
  for (const listener of listeners) {
    listener();
  }
}

/** Aktualisiert den gemeinsamen Kontext (Live-Wetter & heutige Geburtstage) für die Himmel-Automatik */
export function updateSkyAutoContext(next: AutoSceneContext): void {
  const prevWeatherKey = `${sharedAutoContext.weather?.timestamp ?? ''}|${sharedAutoContext.weather?.icon ?? ''}`;
  const nextWeatherKey = `${next.weather?.timestamp ?? ''}|${next.weather?.icon ?? ''}`;
  const prevBdays = (sharedAutoContext.birthdayTitles ?? []).join('|');
  const nextBdays = (next.birthdayTitles ?? []).join('|');
  if (prevWeatherKey === nextWeatherKey && prevBdays === nextBdays) return;

  sharedAutoContext = {
    weather: next.weather ?? null,
    birthdayTitles: next.birthdayTitles ?? [],
  };
  emitChange();
}

/**
 * Ermittelt Szene, Begründung und optionalen Partikel-Override für die Automatik:
 * 1. Geburtstage heute (aus Kalender)
 * 2. Advents-/Weihnachtszeit (ab Tag nach Totensonntag bis 26.12.)
 * 3. Festtage (Silvester, Neujahr, Ostern)
 * 4. Live-Wetter (Bright Sky / DWD)
 * 5. Jahres- & Tageszeit-Fallback
 */
export function resolveAutoSceneInfo(
  now: Date = new Date(),
  context: AutoSceneContext = {},
): AutoSceneResolution {
  const occasion = detectDateOccasion(now, context.birthdayTitles);
  if (occasion) {
    return { scene: occasion.scene, reason: occasion.label };
  }

  const month = now.getMonth() + 1; // 1–12
  const hour = now.getHours();
  const weather = context.weather ?? null;

  if (weather) {
    const condLabel = formatWeatherCondition(weather.icon, weather.condition);
    const tempLabel = formatTemperature(weather.temperature);
    const liveSummary = `Live-Wetter: ${tempLabel} · ${condLabel}`;

    if (weather.icon === 'snow') {
      return { scene: 'rain', reason: liveSummary, fxOverride: 'snow' };
    }
    if (
      weather.icon === 'rain' ||
      weather.icon === 'sleet' ||
      weather.icon === 'hail' ||
      weather.icon === 'thunderstorm' ||
      weather.icon === 'fog'
    ) {
      return { scene: 'rain', reason: liveSummary };
    }
    if ((month >= 9 && month <= 11 && hour >= 16) || (hour >= 18 && hour <= 21)) {
      return { scene: 'autumn', reason: `${liveSummary} · Abend` };
    }
    return { scene: 'sunny', reason: liveSummary };
  }

  // Herbst-Abendrot in der Dämmerung (Herbstmonate oder später Nachmittag/Abend)
  if ((month >= 9 && month <= 11 && hour >= 16) || (hour >= 18 && hour <= 21)) {
    return { scene: 'autumn', reason: 'Tageszeit · Abendrot' };
  }
  return { scene: 'sunny', reason: 'Tageszeit · Klarer Himmel' };
}

export function resolveAutoScene(
  now: Date = new Date(),
  context: AutoSceneContext = {},
): ResolvedSkyScene {
  return resolveAutoSceneInfo(now, context).scene;
}

export function readStoredScenePreference(): SkyScenePreference {
  try {
    const raw = localStorage.getItem(SCENE_STORAGE_KEY);
    if (raw === 'auto' || (SKY_SCENE_IDS as readonly string[]).includes(raw ?? '')) {
      return raw as SkyScenePreference;
    }
  } catch {
    // ignorieren falls localStorage gesperrt ist
  }
  // Standardmäßig aktiv: richtet sich nach Feiertagen (ab nach Totensonntag Weihnachten) & Live-Wetter
  return 'auto';
}

export function readStoredCalmBackdrop(): boolean {
  try {
    return localStorage.getItem(CALM_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function applySceneToDocument(resolved: ResolvedSkyScene): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-scene', resolved);
}

export interface SkySceneState {
  preference: SkyScenePreference;
  resolved: ResolvedSkyScene;
  meta: SkySceneMeta;
  autoReason: string;
  calmBackdrop: boolean;
  setPreference: (next: SkyScenePreference) => void;
  setCalmBackdrop: (calm: boolean) => void;
}

export function useSkyScene(): SkySceneState {
  const [preference, setPreferenceState] = useState<SkyScenePreference>(readStoredScenePreference);
  const [calmBackdrop, setCalmState] = useState<boolean>(readStoredCalmBackdrop);
  const [autoContext, setAutoContext] = useState<AutoSceneContext>(sharedAutoContext);
  const [now, setNow] = useState<Date>(() => new Date());

  const autoInfo = resolveAutoSceneInfo(now, autoContext);
  const resolved: ResolvedSkyScene = preference === 'auto' ? autoInfo.scene : preference;
  const baseMeta = SKY_SCENES[resolved];
  const meta: SkySceneMeta =
    preference === 'auto' && autoInfo.fxOverride
      ? { ...baseMeta, fx: autoInfo.fxOverride }
      : baseMeta;

  useEffect(() => {
    applySceneToDocument(resolved);
  }, [resolved]);

  useEffect(() => {
    const sync = () => {
      setPreferenceState(readStoredScenePreference());
      setCalmState(readStoredCalmBackdrop());
      setAutoContext(sharedAutoContext);
      setNow(new Date());
    };
    listeners.add(sync);
    const timer = window.setInterval(() => setNow(new Date()), 15 * 60 * 1000);
    return () => {
      listeners.delete(sync);
      window.clearInterval(timer);
    };
  }, []);

  const setPreference = useCallback((next: SkyScenePreference) => {
    try {
      localStorage.setItem(SCENE_STORAGE_KEY, next);
    } catch {
      // ignorieren
    }
    const nextResolved = next === 'auto' ? resolveAutoScene(new Date(), sharedAutoContext) : next;
    applySceneToDocument(nextResolved);
    setPreferenceState(next);
    emitChange();
  }, []);

  const setCalmBackdrop = useCallback((calm: boolean) => {
    try {
      localStorage.setItem(CALM_STORAGE_KEY, String(calm));
    } catch {
      // ignorieren
    }
    setCalmState(calm);
    emitChange();
  }, []);

  return {
    preference,
    resolved,
    meta,
    autoReason: autoInfo.reason,
    calmBackdrop,
    setPreference,
    setCalmBackdrop,
  };
}
