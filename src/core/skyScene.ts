import { useCallback, useEffect, useState } from 'react';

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

const SCENE_STORAGE_KEY = 'haushaltsplaner.skyScene';
const CALM_STORAGE_KEY = 'haushaltsplaner.calmBackdrop';

type Listener = () => void;
const listeners = new Set<Listener>();

function emitChange(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function resolveAutoScene(now: Date = new Date()): ResolvedSkyScene {
  const month = now.getMonth() + 1; // 1-12
  const day = now.getDate();
  const hour = now.getHours();

  // Weihnachts-Edition v1.0 im Dezember bis einschließlich 2. Weihnachtstag
  if (month === 12 && day <= 26) {
    return 'christmas';
  }
  // Herbst-Abendrot in der Dämmerung (Herbstmonate oder später Nachmittag/Abend)
  if ((month >= 9 && month <= 11 && hour >= 16) || (hour >= 18 && hour <= 21)) {
    return 'autumn';
  }
  return 'sunny';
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
  return 'sunny';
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

export function useSkyScene(): {
  preference: SkyScenePreference;
  resolved: ResolvedSkyScene;
  meta: SkySceneMeta;
  calmBackdrop: boolean;
  setPreference: (next: SkyScenePreference) => void;
  setCalmBackdrop: (calm: boolean) => void;
} {
  const [preference, setPreferenceState] = useState<SkyScenePreference>(readStoredScenePreference);
  const [calmBackdrop, setCalmState] = useState<boolean>(readStoredCalmBackdrop);

  const resolved: ResolvedSkyScene = preference === 'auto' ? resolveAutoScene() : preference;
  const meta = SKY_SCENES[resolved];

  useEffect(() => {
    applySceneToDocument(resolved);
  }, [resolved]);

  useEffect(() => {
    const sync = () => {
      setPreferenceState(readStoredScenePreference());
      setCalmState(readStoredCalmBackdrop());
    };
    listeners.add(sync);
    return () => {
      listeners.delete(sync);
    };
  }, []);

  const setPreference = useCallback((next: SkyScenePreference) => {
    try {
      localStorage.setItem(SCENE_STORAGE_KEY, next);
    } catch {
      // ignorieren
    }
    const nextResolved = next === 'auto' ? resolveAutoScene() : next;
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
    calmBackdrop,
    setPreference,
    setCalmBackdrop,
  };
}
