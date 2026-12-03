import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { AccountHookState } from '../core/account';
import { buildNavGroups, findNavSectionForModule } from '../core/navigation';
import { SKY_SCENE_IDS } from '../core/skyScene';
import type { SkyScenePreference, SkySceneState } from '../core/skyScene';
import type { AppModule, AppNotification } from '../core/types';
import type { PwaState } from '../core/usePwa';
import { formatTemperature } from '../core/weather';
import { AccountModal } from './AccountModal';
import { AmbientLedge } from './AmbientLedge';
import { ChristmasGarland } from './ChristmasGarland';
import { Icon } from './Icon';
import { NotificationModal } from './NotificationModal';
import { SkyBackdrop } from './SkyBackdrop';

interface AppShellProps {
  modules: readonly AppModule[];
  activeModuleId: string;
  onSelectModule: (id: string) => void;
  pwa: PwaState;
  sky: SkySceneState;
  account: AccountHookState;
  notifications: readonly AppNotification[];
  onReadNotification: (id: string) => void;
  onRemoveNotification: (id: string) => void;
  liveTemp?: number | null;
  children: ReactNode;
}

const CYCLE_ORDER: readonly SkyScenePreference[] = ['auto', ...SKY_SCENE_IDS];

export function AppShell({
  modules,
  activeModuleId,
  onSelectModule,
  pwa,
  sky,
  account,
  notifications,
  onReadNotification,
  onRemoveNotification,
  liveTemp = null,
  children,
}: AppShellProps) {
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [notifModalOpen, setNotifModalOpen] = useState(false);
  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );
  const navGroups = useMemo(() => buildNavGroups(modules), [modules]);
  const activeSection = useMemo(
    () => findNavSectionForModule(navGroups, activeModuleId),
    [navGroups, activeModuleId],
  );
  const settingsModule = useMemo(
    () => modules.find((mod) => mod.id === 'settings') ?? null,
    [modules],
  );

  function handleCycleScene() {
    const idx = CYCLE_ORDER.indexOf(sky.preference);
    const next = CYCLE_ORDER[(idx + 1) % CYCLE_ORDER.length];
    sky.setPreference(next);
  }

  function handleSelectSection(defaultModuleId: string, sectionId: string) {
    const group = navGroups.find((g) => g.id === sectionId);
    const fallbackId = group?.modules[0]?.id ?? defaultModuleId;
    onSelectModule(group?.modules.some((m) => m.id === defaultModuleId) ? defaultModuleId : fallbackId);
  }

  const lcdTitle =
    sky.preference === 'auto'
      ? `Automatisch (${sky.autoReason}) – klicken zum Wechseln`
      : `Szene: ${sky.meta.label} – klicken zum Wechseln`;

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

            {/* Zentrale schwebende 5er-Pill-Navigation (Desktop & Tablet) */}
            <nav className="pill-nav" aria-label="Hauptnavigation">
              {navGroups.map((group) => {
                const isActive = activeSection?.id === group.id;
                return (
                  <button
                    key={group.id}
                    type="button"
                    id={`nav-desktop-${group.id}`}
                    className="pill-nav-btn"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => handleSelectSection(group.defaultModuleId, group.id)}
                  >
                    <Icon name={group.icon} size={16} />
                    <span>{group.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Rechts: Stimmung, Wetter-Schnellzugriff, Einstellungen & Install */}
            <div className="header-actions">
              <button
                type="button"
                id="btn-lcd-scene"
                className="retro-lcd"
                title={lcdTitle}
                aria-label={lcdTitle}
                onClick={handleCycleScene}
              >
                <span aria-hidden="true">{sky.meta.emoji}</span>
                <span className="retro-lcd-label">{sky.meta.shortLabel}</span>
                <span aria-hidden="true">·</span>
                <span
                  className="status-dot"
                  style={{ color: pwa.isOnline ? 'var(--ok)' : 'var(--warn)' }}
                  title={pwa.isOnline ? 'Online' : 'Offline-Modus'}
                />
              </button>

              {liveTemp !== null && (
                <button
                  type="button"
                  id="btn-lcd-weather"
                  className="retro-lcd retro-lcd-weather"
                  aria-current={activeModuleId === 'weather' ? 'page' : undefined}
                  aria-label={`Aktuelles Wetter ${formatTemperature(liveTemp)} – Wetter öffnen`}
                  title="Wetter öffnen"
                  onClick={() => onSelectModule('weather')}
                >
                  <Icon name="cloudSun" size={14} />
                  <span>{formatTemperature(liveTemp)}</span>
                </button>
              )}

              <button
                type="button"
                id="btn-notifications"
                className="header-icon-btn notif-bell-btn"
                aria-label={
                  unreadNotifCount > 0
                    ? `Mitteilungen (${unreadNotifCount} ungelesen)`
                    : 'Mitteilungen öffnen'
                }
                title={
                  unreadNotifCount > 0
                    ? `${unreadNotifCount} ungelesene Mitteilungen`
                    : 'Mitteilungen'
                }
                onClick={() => setNotifModalOpen(true)}
              >
                <Icon name="bell" size={17} />
                {unreadNotifCount > 0 && (
                  <span className="notif-badge mono" aria-hidden="true">
                    {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                id="btn-account-switcher"
                className={`header-avatar-btn mono tone-${account.activeAccount?.tone ?? 'person-open'}`}
                title={
                  account.activeAccount
                    ? `Konto: ${account.activeAccount.name} (${account.activeAccount.email}) – wechseln`
                    : 'Als Gast – Konto anmelden'
                }
                aria-label={
                  account.activeAccount
                    ? `Aktives Konto ${account.activeAccount.name} wechseln`
                    : 'Konto anmelden'
                }
                onClick={() => setAccountModalOpen(true)}
              >
                {account.activeAccount ? account.activeAccount.initials : <Icon name="user" size={16} />}
              </button>

              {settingsModule && (
                <button
                  type="button"
                  id="btn-nav-settings"
                  className="header-icon-btn"
                  aria-current={activeModuleId === settingsModule.id ? 'page' : undefined}
                  aria-label={settingsModule.title}
                  title={settingsModule.title}
                  onClick={() => onSelectModule(settingsModule.id)}
                >
                  <Icon name="settings" size={17} />
                </button>
              )}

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

              {/* Bereichs-Umschalter bei gebündelten Tabs (z. B. Übersicht | Wetter, Aufgaben | Mental Load) */}
              {activeSection && activeSection.modules.length > 1 && (
                <nav
                  className="section-subnav"
                  aria-label={`Bereiche in ${activeSection.label}`}
                >
                  {activeSection.modules.map((mod) => (
                    <button
                      key={mod.id}
                      type="button"
                      id={`subnav-${mod.id}`}
                      className="section-subnav-btn"
                      aria-current={activeModuleId === mod.id ? 'page' : undefined}
                      onClick={() => onSelectModule(mod.id)}
                    >
                      <Icon name={mod.icon} size={15} />
                      <span>{mod.shortTitle}</span>
                    </button>
                  ))}
                </nav>
              )}

              {children}
            </main>

            <AmbientLedge scene={sky.resolved} position="bottom" calm={sky.calmBackdrop} />
          </div>
        </div>
      </div>

      {/* Mobile schwebende 5er-Bottom-Navigation auf Top-Level (kein Stacking-Context-Clip) */}
      <nav className="bottombar" aria-label="Mobile Navigation">
        {navGroups.map((group) => {
          const isActive = activeSection?.id === group.id;
          return (
            <button
              key={group.id}
              type="button"
              id={`nav-mobile-${group.id}`}
              className="bottombar-btn"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => handleSelectSection(group.defaultModuleId, group.id)}
            >
              <Icon name={group.icon} size={19} />
              <span>{group.label}</span>
            </button>
          );
        })}
      </nav>

      <AccountModal
        open={accountModalOpen || account.signedOut}
        account={account}
        onClose={() => setAccountModalOpen(false)}
      />

      <NotificationModal
        open={notifModalOpen}
        notifications={notifications}
        onClose={() => setNotifModalOpen(false)}
        onSelectNotification={(item) => {
          if (!item.read) onReadNotification(item.id);
          setNotifModalOpen(false);
          onSelectModule(item.moduleId);
        }}
        onRemoveNotification={onRemoveNotification}
      />
    </>
  );
}
