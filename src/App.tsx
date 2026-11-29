import { useCallback, useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { getModuleById } from './core/registry';
import { useSkyScene } from './core/skyScene';
import { useTheme } from './core/theme';
import { usePwa } from './core/usePwa';
import { appModules } from './modules';

function readHashModuleId(): string {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  if (raw && getModuleById(raw)) {
    return raw;
  }
  return appModules[0]?.id ?? 'overview';
}

export function App() {
  // Initialisiert gespeichertes Farbschema und dynamische Himmel-Szene direkt beim Start
  useTheme();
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
    >
      <ActiveComponent onNavigate={navigate} />
    </AppShell>
  );
}

export default App;
