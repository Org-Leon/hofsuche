import type { ReactNode } from 'react';
import type { AppModule } from '../core/types';
import type { PwaState } from '../core/usePwa';
import { Icon } from './Icon';

interface AppShellProps {
  modules: readonly AppModule[];
  activeModuleId: string;
  onSelectModule: (id: string) => void;
  pwa: PwaState;
  children: ReactNode;
}

export function AppShell({
  modules,
  activeModuleId,
  onSelectModule,
  pwa,
  children,
}: AppShellProps) {
  const mainModules = modules.filter((m) => m.navGroup === 'main');
  const systemModules = modules.filter((m) => m.navGroup === 'system');

  return (
    <div className="app-shell">
      {/* Desktop Sidebar */}
      <aside className="sidebar" aria-label="Hauptnavigation">
        <button
          type="button"
          className="brand"
          onClick={() => onSelectModule('overview')}
          id="brand-home-desktop"
        >
          <span className="brand-mark" aria-hidden="true">
            <Icon name="home" size={18} />
          </span>
          <span className="brand-text">
            <span className="brand-name">Haushaltsplaner</span>
            <span className="brand-sub">Lokal &amp; Offline-PWA</span>
          </span>
        </button>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Bereiche</div>
          {mainModules.map((mod) => (
            <button
              key={mod.id}
              type="button"
              id={`nav-desktop-${mod.id}`}
              className="nav-item"
              aria-current={activeModuleId === mod.id ? 'page' : undefined}
              onClick={() => onSelectModule(mod.id)}
            >
              <Icon name={mod.icon} size={18} />
              <span>{mod.title}</span>
            </button>
          ))}

          {systemModules.length > 0 && (
            <>
              <div className="sidebar-section-label" style={{ marginTop: 14 }}>
                System
              </div>
              {systemModules.map((mod) => (
                <button
                  key={mod.id}
                  type="button"
                  id={`nav-desktop-${mod.id}`}
                  className="nav-item"
                  aria-current={activeModuleId === mod.id ? 'page' : undefined}
                  onClick={() => onSelectModule(mod.id)}
                >
                  <Icon name={mod.icon} size={18} />
                  <span>{mod.title}</span>
                </button>
              ))}
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="row-between">
            <span className={`badge ${pwa.isOnline ? 'badge-ok' : 'badge-warn'}`}>
              <span className="status-dot" />
              {pwa.isOnline ? 'Online' : 'Offline-Modus'}
            </span>
            {pwa.isStandalone && <span className="badge badge-accent">App</span>}
          </div>
          {pwa.canInstall && (
            <button
              type="button"
              id="btn-install-sidebar"
              className="btn btn-primary btn-sm"
              onClick={() => void pwa.installApp()}
            >
              <Icon name="download" size={15} />
              Als App installieren
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Topbar */}
      <header className="topbar">
        <button
          type="button"
          className="brand"
          onClick={() => onSelectModule('overview')}
          id="brand-home-mobile"
        >
          <span className="brand-mark" aria-hidden="true">
            <Icon name="home" size={17} />
          </span>
          <span className="brand-text">
            <span className="brand-name">Haushaltsplaner</span>
          </span>
        </button>

        <div className="topbar-actions">
          <span className={`badge ${pwa.isOnline ? 'badge-ok' : 'badge-warn'}`}>
            <span className="status-dot" />
            {pwa.isOnline ? 'Online' : 'Offline'}
          </span>
          {pwa.canInstall && (
            <button
              type="button"
              id="btn-install-topbar"
              className="btn btn-primary btn-sm"
              onClick={() => void pwa.installApp()}
            >
              Installieren
            </button>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="main-stage" id="main-content">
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
              <button type="button" className="btn btn-ghost btn-sm" onClick={pwa.dismissPrompt}>
                Später
              </button>
            </div>
          </div>
        )}

        {pwa.offlineReady && !pwa.needRefresh && (
          <div className="pwa-banner" role="status">
            <span>Die App ist vollständig im Cache und funktioniert jetzt auch offline.</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={pwa.dismissPrompt}>
              Schließen
            </button>
          </div>
        )}

        {children}
      </main>

      {/* Mobile Bottom Navigation */}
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
            <Icon name={mod.icon} size={20} />
            <span>{mod.shortTitle}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
