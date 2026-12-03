import { getActiveAccountName } from './account';
import { db } from './db';
import type { HaushaltDB } from './db';
import { createId } from './format';
import type { AppNotification, NotificationSeverity } from './types';

export interface PushNotificationInput {
  moduleId: string;
  title: string;
  detail: string;
  severity?: NotificationSeverity;
  actorName?: string;
  dedupeKey?: string;
}

const BROWSER_NOTIF_PREF_KEY = 'haushaltsplaner.browserNotifications';
const MAX_STORED_NOTIFICATIONS = 60;

export function isBrowserNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function readBrowserNotificationPreference(): boolean {
  try {
    return localStorage.getItem(BROWSER_NOTIF_PREF_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveBrowserNotificationPreference(enabled: boolean): void {
  try {
    localStorage.setItem(BROWSER_NOTIF_PREF_KEY, String(enabled));
  } catch {
    // ignorieren
  }
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  if (window.Notification.permission === 'granted') {
    saveBrowserNotificationPreference(true);
    return 'granted';
  }
  const result = await window.Notification.requestPermission();
  saveBrowserNotificationPreference(result === 'granted');
  return result;
}

/** Formatiert einen ISO-Zeitstempel kompakt relativ auf Deutsch */
export function formatRelativeTime(iso: string, nowMs: number = Date.now()): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return '';
  const diffMin = Math.floor((nowMs - ts) / 60000);
  if (diffMin < 1) return 'gerade eben';
  if (diffMin < 60) return `vor ${diffMin} Min.`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `vor ${diffHours} Std.`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'gestern';
  if (diffDays < 7) return `vor ${diffDays} Tagen`;
  return new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit' }).format(new Date(ts));
}

/**
 * Vermerkt eine wichtige Änderung dauerhaft im Mitteilungs-Center (`notifications`)
 * und sendet optional eine native Browser-Notification, sofern aktiviert.
 */
export async function pushNotification(
  input: PushNotificationInput,
  targetDb: HaushaltDB = db,
): Promise<AppNotification | null> {
  try {
    const existing = await targetDb.getAll('notifications');
    if (input.dedupeKey && existing.some((item) => item.dedupeKey === input.dedupeKey)) {
      return null;
    }

    const nowIso = new Date().toISOString();
    const record: AppNotification = {
      id: createId(),
      moduleId: input.moduleId,
      title: input.title.trim(),
      detail: input.detail.trim(),
      severity: input.severity ?? 'info',
      actorName: input.actorName ?? getActiveAccountName(),
      read: false,
      dedupeKey: input.dedupeKey,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await targetDb.put('notifications', record);

    // Älteste Einträge sauber begrenzen, damit IndexedDB schlank bleibt
    if (existing.length >= MAX_STORED_NOTIFICATIONS) {
      const sortedOldest = [...existing].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      const toDrop = sortedOldest.slice(0, existing.length - MAX_STORED_NOTIFICATIONS + 1);
      for (const old of toDrop) {
        await targetDb.delete('notifications', old.id);
      }
    }

    // Optional: echte Browser-/OS-Benachrichtigung, falls vom Nutzer freigegeben
    if (
      targetDb === db &&
      readBrowserNotificationPreference() &&
      isBrowserNotificationSupported() &&
      window.Notification.permission === 'granted'
    ) {
      try {
        new window.Notification(record.title, { body: record.detail });
      } catch {
        // Ignorieren, falls Browser-Konstruktor im Hintergrund eingeschränkt ist
      }
    }

    return record;
  } catch {
    return null;
  }
}

/** Markiert alle ungelesenen Mitteilungen als gelesen */
export async function markAllNotificationsRead(targetDb: HaushaltDB = db): Promise<void> {
  const all = await targetDb.getAll('notifications');
  const nowIso = new Date().toISOString();
  const unread = all.filter((n) => !n.read);
  if (unread.length === 0) return;
  await targetDb.putMany(
    'notifications',
    unread.map((n) => ({ ...n, read: true, updatedAt: nowIso })),
  );
}

/** Entfernt alle bereits gelesenen Mitteilungen */
export async function clearReadNotifications(targetDb: HaushaltDB = db): Promise<void> {
  const all = await targetDb.getAll('notifications');
  for (const item of all) {
    if (item.read) {
      await targetDb.delete('notifications', item.id);
    }
  }
}
