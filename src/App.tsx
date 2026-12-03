import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppShell } from './components/AppShell';
import { syncAccountsWithMembers, useAccount } from './core/account';
import { pushNotification } from './core/notifications';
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
  // Initialisiert gespeichertes Farbschema, Live-Wetter, Mock-Konto und dynamische Himmel-Szene
  useTheme();
  const weather = useWeather();
  const account = useAccount();
  const { items: calendarEvents } = useCollection('calendarEvents');
  const { items: members } = useCollection('members');
  const {
    items: notifications,
    update: updateNotification,
    remove: removeNotification,
  } = useCollection('notifications');

  useEffect(() => {
    syncAccountsWithMembers(members);
  }, [members]);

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

  // Amtliche DWD-Wetterwarnungen automatisch (dedupliziert) als wichtige Mitteilung vermerken
  useEffect(() => {
    if (!weatherSnapshot || weatherSnapshot.alerts.length === 0) return;
    for (const alert of weatherSnapshot.alerts) {
      void pushNotification({
        moduleId: 'weather',
        title: `DWD-Warnung: ${alert.event}`,
        detail: `${weatherSnapshot.location.name} · ${alert.headline}`,
        severity: 'warn',
        actorName: 'DWD Wetter',
        dedupeKey: `dwd-alert:${alert.id}`,
      });
    }
  }, [weatherSnapshot]);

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
      account={account}
      notifications={notifications}
      onReadNotification={(id) => void updateNotification(id, { read: true })}
      onRemoveNotification={(id) => void removeNotification(id)}
      liveTemp={weather.snapshot?.current.temperature ?? null}
    >
      <ActiveComponent onNavigate={navigate} />
    </AppShell>
  );
}

export default App;
