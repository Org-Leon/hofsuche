import type { ReactNode } from 'react';
import { SKY_SCENE_IDS } from '../core/skyScene';
import type { ResolvedSkyScene, SkySceneMeta, SkyScenePreference } from '../core/skyScene';
import type { AppModule } from '../core/types';
import type { PwaState } from '../core/usePwa';
import { AmbientLedge } from './AmbientLedge';
import { ChristmasGarland } from './ChristmasGarland';
import { Icon } from './Icon';
import { SkyBackdrop } from './SkyBackdrop';

interface AppShellProps {
  modules: readonly AppModule[];
  activeModuleId: string;
  onSelectModule: (id: string) => void;
  pwa: PwaState;
  sky: {
    preference: SkyScenePreference;
    resolved: ResolvedSkyScene;
    meta: SkySceneMeta;
    calmBackdrop: boolean;
    setPreference: (next: SkyScenePreference) => void;
  };
  children: ReactNode;
}

export function AppShell({
  modules,
  activeModuleId,
  onSelectModule,
  pwa,
  sky,
  children,
}: AppShellProps) {
  function handleCycleScene() {
    const idx = SKY_SCENE_IDS.indexOf(sky.resolved);
    const next = SKY_SCENE_IDS[(idx + 1) % SKY_SCENE_IDS.length];
    sky.setPreference(next);
  }

  return (
    <>
      <SkyBackdrop scene={sky.meta} calm={sky.calmBackdrop} />

      <div className="app-shell">
        <div className="shell-inner">
          {/* Cirrus-inspirierte schwebende Kopfzeile */}
          <header className="sky-header">
            <button
              type="button"
              className="brand"
              onClick={() => onSelectModule('overview')}
              id="brand-home"
            >
              <span className="brand-mark" aria-hidden="true">
                <Icon name="home" size={19} />
              </span>
              <span className="brand-text">
                <span className="brand-name">Haushaltsplaner</span>
                <span className="brand-sub">
                  {sky.resolved === 'christmas' ? 'WEIHNACHTS-EDITION · v1.0' : 'OFFLINE-PWA · v1.0'}
                </span>
              </span>
            </button>

            {/* Zentrale schwebende Pill-Navigation (Desktop & Tablet) */}
            <nav className="pill-nav" aria-label="Hauptnavigation">
              {modules.map((mod) => (
                <button
                  key={mod.id}
                  type="button"
                  id={`nav-desktop-${mod.id}`}
                  className="pill-nav-btn"
                  aria-current={activeModuleId === mod.id ? 'page' : undefined}
                  onClick={() => onSelectModule(mod.id)}
                >
                  <Icon name={mod.icon} size={16} />
                  <span>{mod.shortTitle}</span>
                </button>
              ))}
            </nav>

            {/* Rechts: Retro-LCD Status- & Stimmungs-Kapsel + Install */}
            <div className="header-actions">
              <button
                type="button"
                id="btn-lcd-scene"
                className="retro-lcd"
                title="Hintergrund-Stimmung wechseln (weitere Optionen in Einstellungen)"
                aria-label={`Aktive Stimmung: ${sky.meta.label}. Klicken zum Wechseln.`}
                onClick={handleCycleScene}
              >
                <span aria-hidden="true">{sky.meta.emoji}</span>
                <span>{sky.meta.shortLabel}</span>
                <span aria-hidden="true">·</span>
                <span
                  className="status-dot"
                  style={{ color: pwa.isOnline ? 'var(--ok)' : 'var(--warn)' }}
                  title={pwa.isOnline ? 'Online' : 'Offline-Modus'}
                />
              </button>

              {pwa.canInstall && (
                <button
                  type="button"
                  id="btn-install-header"
                  className="btn btn-primary btn-sm"
                  onClick={() => void pwa.installApp()}
                >
                  <Icon name="download" size={15} />
                  <span>App</span>
                </button>
              )}
            </div>
          </header>

          {/* Schwebende helle App-Fläche mit natürlich verteilten Umgebungs-Begleitern */}
          <div className="ambient-stage">
            <AmbientLedge scene={sky.resolved} position="top" calm={sky.calmBackdrop} />

            <main
              className={`app-sheet ${sky.resolved === 'christmas' ? 'has-garland' : ''}`}
              id="main-content"
            >
              {sky.resolved === 'christmas' && <ChristmasGarland calm={sky.calmBackdrop} />}

              {!pwa.isOnline && (
                <div className="pwa-banner" role="status">
                  <span>Offline-Modus – Änderungen werden lokal gespeichert.</span>
                </div>
              )}

              {pwa.needRefresh && (
                <div className="pwa-banner" role="status">
                  <span>Eine neue Version des Haushaltsplaners ist verfügbar.</span>
                  <div className="toolbar">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => void pwa.applyUpdate()}
                    >
                      <Icon name="refresh" size={15} />
                      Jetzt aktualisieren
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={pwa.dismissPrompt}
                    >
                      Später
                    </button>
                  </div>
                </div>
              )}

              {pwa.offlineReady && !pwa.needRefresh && (
                <div className="pwa-banner" role="status">
                  <span>Die App ist vollständig im Cache und funktioniert jetzt auch offline.</span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={pwa.dismissPrompt}
                  >
                    Schließen
                  </button>
                </div>
              )}

              {children}
            </main>

            <AmbientLedge scene={sky.resolved} position="bottom" calm={sky.calmBackdrop} />
          </div>
        </div>

        {/* Mobile schwebende Bottom-Navigation */}
        <nav className="bottombar" aria-label="Mobile Navigation">
          {modules.map((mod) => (
            <button
              key={mod.id}
              type="button"
              id={`nav-mobile-${mod.id}`}
              className="bottombar-btn"
              aria-current={activeModuleId === mod.id ? 'page' : undefined}
              onClick={() => onSelectModule(mod.id)}
            >
              <Icon name={mod.icon} size={19} />
              <span>{mod.shortTitle}</span>
            </button>
          ))}
        </nav>
      </div>
    </>
  );
}
