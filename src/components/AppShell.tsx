import { Fragment, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { AccountHookState } from '../core/account';
import { openCapture } from '../core/captureSheet';
import { findNavSectionForModule, resolveSectionTarget } from '../core/navigation';
import type { NavSectionGroup } from '../core/navigation';
import type { SkySceneState } from '../core/skyScene';
import type { AppModule, AppNotification } from '../core/types';
import type { PwaState } from '../core/usePwa';
import { formatTemperature } from '../core/weather';
import { AmbientLedge } from './AmbientLedge';
import { ChristmasGarland } from './ChristmasGarland';
import { Icon } from './Icon';
import { NotificationModal } from './NotificationModal';
import { PeopleModal } from './PeopleModal';
import { PushableButton } from './PushableButton';
import { SceneLandscape } from './SceneLandscape';
import { SkyBackdrop } from './SkyBackdrop';

interface AppShellProps {
  navGroups: readonly NavSectionGroup[];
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

export function AppShell({
  navGroups,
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
  const activeSection = useMemo(
    () => findNavSectionForModule(navGroups, activeModuleId),
    [navGroups, activeModuleId],
  );
  const settingsModule = useMemo(
    () => modules.find((mod) => mod.id === 'settings') ?? null,
    [modules],
  );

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
                {!pwa.isOnline && <span className="status-dot brand-offline" title="Offline-Modus" />}
              </span>
              <span className="brand-name">Haushaltsplaner</span>
            </button>

            {/* Schwebende Pill-Navigation mit „Abladen“ (Desktop & Tablet) */}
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
                    onClick={() => onSelectModule(resolveSectionTarget(group))}
                  >
                    <Icon name={group.icon} size={16} />
                    <span>{group.label}</span>
                  </button>
                );
              })}
              <PushableButton id="btn-capture-desktop" size="sm" tone="warm" onClick={() => openCapture()}>
                <Icon name="plus" size={16} />
                Abladen
              </PushableButton>
            </nav>

            {/* Rechts: Wetter, Mitteilungen, Konto, Einstellungen & Installation */}
            <div className="header-actions">
              <button
                type="button"
                id="btn-lcd-weather"
                className="retro-lcd retro-lcd-weather"
                aria-current={activeModuleId === 'weather' ? 'page' : undefined}
                aria-label={liveTemp === null ? 'Wetter öffnen' : `Wetter öffnen, ${formatTemperature(liveTemp)}`}
                onClick={() => onSelectModule('weather')}
              >
                <span aria-hidden="true">{sky.meta.emoji}</span>
                {liveTemp !== null && <span>{formatTemperature(liveTemp)}</span>}
              </button>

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
                    ? `${account.activeAccount.name} · Wer wohnt hier?`
                    : 'Wer wohnt hier?'
                }
                aria-label={
                  account.activeAccount
                    ? `Du bist ${account.activeAccount.name}. Personen öffnen`
                    : 'Personen öffnen'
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
                <PushableButton
                  id="btn-install-header"
                  size="sm"
                  onClick={() => void pwa.installApp()}
                >
                  <Icon name="download" size={15} />
                  <span>App</span>
                </PushableButton>
              )}
            </div>
          </header>

          {/* Schwebende helle App-Fläche mit natürlich verteilten Umgebungs-Begleitern */}
          <div className="ambient-stage">
            <AmbientLedge scene={sky.resolved} calm={sky.calmBackdrop} />

            <main
              className={`app-sheet ${sky.resolved === 'christmas' ? 'has-garland' : ''}`}
              id="main-content"
            >
              {sky.resolved === 'christmas' && <ChristmasGarland calm={sky.calmBackdrop} />}

              {pwa.needRefresh && (
                <div className="pwa-banner" role="status">
                  <span>Eine neue Version des Haushaltsplaners ist verfügbar.</span>
                  <div className="toolbar">
                    <PushableButton
                      size="sm"
                      onClick={() => void pwa.applyUpdate()}
                    >
                      <Icon name="refresh" size={15} />
                      Jetzt aktualisieren
                    </PushableButton>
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

              {activeSection?.id === 'home' && activeModuleId !== 'overview' && (
                <button type="button" id="btn-back-home" className="btn btn-sm back-home" onClick={() => onSelectModule('overview')}>
                  <Icon name="chevronLeft" size={16} />
                  Zuhause
                </button>
              )}

              {/* Bereichs-Umschalter; im Zimmer führen die Gegenstände weiter */}
              {activeSection && activeSection.id !== 'home' && activeSection.modules.length > 1 && (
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

          </div>
        </div>

        <SceneLandscape key={sky.resolved} scene={sky.resolved} calm={sky.calmBackdrop} />
      </div>

      {/* Mobile Bottom-Navigation: zwei Bereiche, „Abladen“, zwei Bereiche */}
      <nav className="bottombar" aria-label="Mobile Navigation">
        {navGroups.map((group, index) => (
          <Fragment key={group.id}>
            {index === navGroups.length / 2 && (
              <button
                type="button"
                id="btn-capture-mobile"
                className="bottombar-capture"
                aria-label="Abladen"
                onClick={() => openCapture()}
              >
                <Icon name="plus" size={26} />
              </button>
            )}
            <button
              type="button"
              id={`nav-mobile-${group.id}`}
              className="bottombar-btn"
              aria-current={activeSection?.id === group.id ? 'page' : undefined}
              onClick={() => onSelectModule(resolveSectionTarget(group))}
            >
              <Icon name={group.icon} size={19} />
              <span>{group.label}</span>
            </button>
          </Fragment>
        ))}
      </nav>

      <PeopleModal
        open={accountModalOpen || account.signedOut}
        onClose={() => {
          if (account.signedOut) account.continueAsGuest();
          setAccountModalOpen(false);
        }}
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
