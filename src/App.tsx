import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppShell } from './components/AppShell';
import { getModuleById } from './core/registry';
import { updateSkyAutoContext, useSkyScene } from './core/skyScene';
import { useTheme } from './core/theme';
import { useCollection } from './core/useCollection';
import { usePwa } from './core/usePwa';
import { useWeather } from './core/weather';
import { appModules } from './modules';

function readHashModuleId(): string {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  if (raw && getModuleById(raw)) {
    return raw;
  }
  return appModules[0]?.id ?? 'overview';
}

export function App() {
  // Initialisiert gespeichertes Farbschema, Live-Wetter und dynamische Himmel-Szene direkt beim Start
  useTheme();
  const weather = useWeather();
  const { items: calendarEvents } = useCollection('calendarEvents');

  // Geburtstage aus dem Kalender für den heutigen Tag (Monat-Tag-Vergleich, jahresunabhängig)
  const [todayMmDd] = useState(() => {
    const d = new Date();
    return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });

  const todayBirthdayTitles = useMemo(
    () =>
      calendarEvents
        .filter((ev) => ev.category === 'birthday' && ev.date.slice(5, 10) === todayMmDd)
        .map((ev) => ev.title),
    [calendarEvents, todayMmDd],
  );

  const weatherSnapshot = weather.snapshot;
  useEffect(() => {
    updateSkyAutoContext({
      weather: weatherSnapshot?.current ?? null,
      birthdayTitles: todayBirthdayTitles,
    });
  }, [weatherSnapshot, todayBirthdayTitles]);

  const sky = useSkyScene();
  const pwa = usePwa();
  const [activeId, setActiveId] = useState<string>(readHashModuleId);

  const navigate = useCallback((moduleId: string) => {
    const target = getModuleById(moduleId);
    if (!target) return;
    setActiveId(target.id);
    const nextHash = `#${target.id}`;
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setActiveId(readHashModuleId());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const currentModule = getModuleById(activeId) ?? appModules[0];
  const ActiveComponent = currentModule.component;

  useEffect(() => {
    document.title = `${currentModule.title} — Haushaltsplaner`;
  }, [currentModule.title]);

  return (
    <AppShell
      modules={appModules}
      activeModuleId={currentModule.id}
      onSelectModule={navigate}
      pwa={pwa}
      sky={sky}
      liveTemp={weather.snapshot?.current.temperature ?? null}
    >
      <ActiveComponent onNavigate={navigate} />
    </AppShell>
  );
}

export default App;
