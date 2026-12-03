import { useCallback, useEffect, useState } from 'react';
import type { ThemeMode } from './types';

const THEME_KEY = 'haushaltsplaner.theme';
const DARK_MQ = '(prefers-color-scheme: dark)';

export type ResolvedTheme = 'light' | 'dark';

type ThemeListener = (next: ThemeMode) => void;
const listeners = new Set<ThemeListener>();

export function readStoredTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') {
      return raw;
    }
  } catch {
    // localStorage kann in restriktiven Kontexten blockiert sein
  }
  return 'system';
}

export function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(DARK_MQ).matches;
}

/**
 * Löst 'system' zuverlässig in 'light' oder 'dark' auf, damit immer ein
 * explizites data-theme-Attribut am <html>-Element steht und Szenen-Tokens
 * im Dark Mode sauber greifen (kein Kaskaden-Konflikt mit @media).
 */
export function resolveThemeMode(
  mode: ThemeMode,
  prefersDark: boolean = getSystemPrefersDark(),
): ResolvedTheme {
  if (mode === 'light' || mode === 'dark') {
    return mode;
  }
  return prefersDark ? 'dark' : 'light';
}

export function applyTheme(mode: ThemeMode, prefersDark?: boolean): ResolvedTheme {
  const resolved = resolveThemeMode(mode, prefersDark);
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', resolved);
  }
  return resolved;
}

function notifyListeners(next: ThemeMode): void {
  for (const listener of listeners) {
    listener(next);
  }
}

export function useTheme(): {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setTheme: (next: ThemeMode) => void;
} {
  const [theme, setThemeState] = useState<ThemeMode>(readStoredTheme);
  const [systemDark, setSystemDark] = useState<boolean>(getSystemPrefersDark);

  const resolvedTheme = resolveThemeMode(theme, systemDark);

  useEffect(() => {
    const listener: ThemeListener = (next) => setThemeState(next);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia(DARK_MQ);
    const onChange = (event: MediaQueryListEvent) => {
      setSystemDark(event.matches);
    };
    mq.addEventListener('change', onChange);
    return () => {
      mq.removeEventListener('change', onChange);
    };
  }, []);

  useEffect(() => {
    applyTheme(theme, systemDark);
  }, [theme, systemDark]);

  const setTheme = useCallback((next: ThemeMode) => {
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // ignorieren
    }
    applyTheme(next);
    notifyListeners(next);
  }, []);

  return { theme, resolvedTheme, setTheme };
}
