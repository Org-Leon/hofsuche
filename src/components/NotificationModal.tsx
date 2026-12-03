import { useEffect, useMemo, useState } from 'react';
import {
  clearReadNotifications,
  formatRelativeTime,
  isBrowserNotificationSupported,
  markAllNotificationsRead,
  readBrowserNotificationPreference,
  requestBrowserNotificationPermission,
  saveBrowserNotificationPreference,
} from '../core/notifications';
import type { AppNotification } from '../core/types';
import { Icon } from './Icon';

type NotifFilter = 'all' | 'unread' | 'warn';

interface NotificationModalProps {
  open: boolean;
  notifications: readonly AppNotification[];
  onClose: () => void;
  onSelectNotification: (item: AppNotification) => void;
  onRemoveNotification: (id: string) => void;
}

const MODULE_LABELS: Record<string, string> = {
  overview: 'Übersicht',
  finance: 'Haushaltsbuch',
  budgets: 'Budgets',
  shopping: 'Einkauf',
  tasks: 'Aufgaben',
  mentalload: 'Mental Load',
  calendar: 'Kalender',
  weather: 'Wetter',
  chess: 'Schach',
  settings: 'Einstellungen',
};

export function NotificationModal({
  open,
  notifications,
  onClose,
  onSelectNotification,
  onRemoveNotification,
}: NotificationModalProps) {
  const [filter, setFilter] = useState<NotifFilter>('all');
  const [browserEnabled, setBrowserEnabled] = useState(readBrowserNotificationPreference);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearInterval(timer);
    };
  }, [open, onClose]);

  const sorted = useMemo(
    () => [...notifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [notifications],
  );

  const unreadCount = useMemo(() => sorted.filter((n) => !n.read).length, [sorted]);
  const warnCount = useMemo(() => sorted.filter((n) => n.severity === 'warn').length, [sorted]);
  const readCount = sorted.length - unreadCount;

  const visible = useMemo(() => {
    if (filter === 'unread') return sorted.filter((n) => !n.read);
    if (filter === 'warn') return sorted.filter((n) => n.severity === 'warn');
    return sorted;
  }, [sorted, filter]);

  if (!open) return null;

  async function handleToggleBrowserNotifs() {
    if (browserEnabled) {
      saveBrowserNotificationPreference(false);
      setBrowserEnabled(false);
      return;
    }
    const perm = await requestBrowserNotificationPermission();
    setBrowserEnabled(perm === 'granted');
  }

  const browserSupported = isBrowserNotificationSupported();
  const browserDenied = browserSupported && window.Notification.permission === 'denied';

  return (
    <div className="account-modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="card card-framed tone-2 notif-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Mitteilungen"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="card-titlebar">
          <div className="account-modal-title">
            <h2>Mitteilungen</h2>
            {unreadCount > 0 && <span className="badge badge-danger mono">{unreadCount} neu</span>}
          </div>
          <div className="toolbar">
            {unreadCount > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => void markAllNotificationsRead()}
              >
                Alle gelesen
              </button>
            )}
            <button type="button" className="btn btn-ghost btn-sm" aria-label="Schließen" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        <div className="card-body stack-sm">
          <div className="toolbar" role="group" aria-label="Mitteilungen filtern">
            <button
              type="button"
              className="chip"
              aria-pressed={filter === 'all'}
              onClick={() => setFilter('all')}
            >
              Alle ({sorted.length})
            </button>
            <button
              type="button"
              className="chip"
              aria-pressed={filter === 'unread'}
              onClick={() => setFilter('unread')}
            >
              Ungelesen ({unreadCount})
            </button>
            <button
              type="button"
              className="chip"
              aria-pressed={filter === 'warn'}
              onClick={() => setFilter('warn')}
            >
              Wichtig ({warnCount})
            </button>
          </div>

          {visible.length === 0 ? (
            <div className="empty-state">
              <h3>
                {filter === 'unread'
                  ? 'Keine ungelesenen Mitteilungen'
                  : filter === 'warn'
                    ? 'Keine wichtigen Warnungen'
                    : 'Noch keine Mitteilungen'}
              </h3>
            </div>
          ) : (
            <div className="notif-list">
              {visible.map((item) => (
                <article
                  key={item.id}
                  className={`notif-row severity-${item.severity} ${item.read ? 'is-read' : 'is-unread'}`}
                >
                  <button
                    type="button"
                    className="notif-row-main"
                    onClick={() => onSelectNotification(item)}
                  >
                    <span className={`notif-dot severity-${item.severity}`} aria-hidden="true" />
                    <span className="notif-row-body">
                      <span className="notif-row-head">
                        <strong>{item.title}</strong>
                        <span className="mono muted notif-time">
                          {formatRelativeTime(item.createdAt, nowMs)}
                        </span>
                      </span>
                      <span className="notif-row-detail">{item.detail}</span>
                      <span className="notif-row-tags">
                        <span className="badge">{MODULE_LABELS[item.moduleId] ?? item.moduleId}</span>
                        {item.actorName && <span className="mono muted">von {item.actorName}</span>}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon"
                    aria-label="Mitteilung entfernen"
                    onClick={() => onRemoveNotification(item.id)}
                  >
                    <Icon name="trash" size={14} />
                  </button>
                </article>
              ))}
            </div>
          )}

          <div className="notif-footer">
            {browserSupported && (
              <button
                type="button"
                className="chip"
                disabled={browserDenied}
                aria-pressed={browserEnabled && !browserDenied}
                onClick={() => void handleToggleBrowserNotifs()}
              >
                <Icon name="bell" size={14} />
                {browserDenied
                  ? 'Browser-Hinweise blockiert'
                  : browserEnabled
                    ? 'Browser-Hinweise an'
                    : 'Browser-Hinweise aktivieren'}
              </button>
            )}
            {readCount > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => void clearReadNotifications()}
              >
                Gelesene leeren
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
