import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppShell } from './components/AppShell';
import { CaptureSheet } from './components/CaptureSheet';
import { GiftUnboxing } from './components/gift/GiftUnboxing';
import { HouseholdProvider } from './components/HouseholdProvider';
import { Toaster } from './components/Toaster';
import { syncAccountsWithMembers, useAccount } from './core/account';
import { useCaptureRequest } from './core/captureSheet';
import { db } from './core/db';
import { createId, todayIso } from './core/format';
import { readGiftFromHash, readPendingGift, storePendingGift } from './core/gift';
import type { GiftPayload } from './core/gift';
import { storeGiftProgress } from './core/giftGame';
import { settleIn } from './core/moveIn';
import { buildNavGroups, findNavSectionForModule, rememberVisit } from './core/navigation';
import { pushNotification } from './core/notifications';
import { getModuleById } from './core/registry';
import { updateSkyAutoContext, useSkyScene } from './core/skyScene';
import { useTheme } from './core/theme';
import { showToast } from './core/toast';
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

/** Übernimmt ein Geschenk aus dem Link und merkt es sich bis zum Einziehen */
function takeGift(): GiftPayload | null {
  const fromLink = readGiftFromHash(window.location.hash);
  if (!fromLink) return readPendingGift();
  storePendingGift(fromLink);
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  return fromLink;
}

const navGroups = buildNavGroups(appModules);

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
  const [gift, setGift] = useState<GiftPayload | null>(takeGift);
  const [activeId, setActiveId] = useState<string>(readHashModuleId);
  const captureRequest = useCaptureRequest();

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
      const nextGift = readGiftFromHash(window.location.hash);
      if (nextGift) setGift(takeGift());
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

  const currentSection = findNavSectionForModule(navGroups, currentModule.id)?.id;
  useEffect(() => {
    if (currentSection) rememberVisit(currentSection, currentModule.id);
  }, [currentSection, currentModule.id]);

  const { offlineReady, dismissPrompt } = pwa;
  useEffect(() => {
    if (!offlineReady || gift) return;
    showToast({ text: 'Funktioniert jetzt auch ohne Internet.' });
    dismissPrompt();
  }, [offlineReady, dismissPrompt, gift]);

  /** Einziehen: anmelden, Zettel ins Glas legen, Geschenk abschließen */
  async function moveIn(opened: GiftPayload) {
    await settleIn(opened.to, [opened.from, opened.to]);

    const jar = await db.getAll('ideas');
    const now = new Date().toISOString();
    for (const title of opened.slips) {
      if (jar.some((idea) => idea.title === title)) continue;
      await db.put('ideas', {
        id: createId(), createdAt: now, updatedAt: now, title, category: 'surprise', weather: 'any', done: false,
        authorName: opened.from || undefined,
      });
    }
    storePendingGift(null);
    storeGiftProgress('', null);
    setGift(null);
    navigate('overview');
    showToast({ text: `Willkommen zuhause, ${opened.to}!` });
  }

  if (gift) {
    return <GiftUnboxing gift={gift} today={todayIso()} onMoveIn={() => void moveIn(gift)} />;
  }

  return (
    <HouseholdProvider onNavigate={navigate}>
      <AppShell
        navGroups={navGroups}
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
      {captureRequest && (
        <CaptureSheet
          key={`${captureRequest.noteId ?? ''}:${captureRequest.text}`}
          request={captureRequest}
          onNavigate={navigate}
        />
      )}
      <Toaster />
    </HouseholdProvider>
  );
}

export default App;
