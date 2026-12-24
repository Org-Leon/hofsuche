import { useEffect, useState } from 'react';
import { db } from './db';
import type { DbMutationEvent } from './db';
import { STORE_NAMES } from './types';
import type { BaseRecord, StoreName } from './types';

export interface HomeServerConfig {
  enabled: boolean;
  /** Leerer String = gleicher Server (Same-Origin, z. B. wenn PWA direkt vom Home-Server ausgeliefert wird) */
  serverUrl: string;
  /** Optionales HOUSEHOLD_TOKEN für geschützte Home-Server */
  token: string;
}

export type SyncStatus = 'disabled' | 'idle' | 'syncing' | 'offline' | 'error';

export interface HomeServerHealth {
  status: string;
  app: string;
  version: string;
  schemaVersion: number;
  rev: number;
  recordCount: number;
  authRequired: boolean;
  authorized: boolean;
  uptimeSeconds: number;
}

export interface SyncSnapshot {
  config: HomeServerConfig;
  status: SyncStatus;
  lastRev: number;
  lastSyncAt: string | null;
  pendingCount: number;
  errorMessage: string | null;
  liveConnected: boolean;
}

interface OutboxState {
  upserts: Record<string, { store: StoreName; record: BaseRecord }>;
  deletes: Record<string, { store: StoreName; id: string; updatedAt: string }>;
  needsFullPush: boolean;
}

const CONFIG_KEY = 'haushaltsplaner-sync-config';
const META_KEY = 'haushaltsplaner-sync-meta';
const OUTBOX_KEY = 'haushaltsplaner-sync-outbox';
const CLIENT_ID_KEY = 'haushaltsplaner-sync-client-id';

const DEFAULT_CONFIG: HomeServerConfig = {
  enabled: false,
  serverUrl: '',
  token: '',
};

const EMPTY_OUTBOX: OutboxState = {
  upserts: {},
  deletes: {},
  needsFullPush: false,
};

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function getClientId(): string {
  if (!canUseStorage()) return 'ssr-client';
  const existing = window.localStorage.getItem(CLIENT_ID_KEY);
  if (existing) return existing;
  const created =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `client-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  window.localStorage.setItem(CLIENT_ID_KEY, created);
  return created;
}

export function normalizeServerUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return trimmed.replace(/\/+$/, '');
}

function loadConfig(): HomeServerConfig {
  if (!canUseStorage()) return { ...DEFAULT_CONFIG };
  try {
    const raw = window.localStorage.getItem(CONFIG_KEY);
    if (!raw) return { ...DEFAULT_CONFIG };
    const parsed = JSON.parse(raw) as Partial<HomeServerConfig>;
    return {
      enabled: Boolean(parsed.enabled),
      serverUrl: typeof parsed.serverUrl === 'string' ? normalizeServerUrl(parsed.serverUrl) : '',
      token: typeof parsed.token === 'string' ? parsed.token.trim() : '',
    };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

function saveConfig(cfg: HomeServerConfig): void {
  if (!canUseStorage()) return;
  window.localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
}

function loadMeta(): { lastRev: number; lastSyncAt: string | null } {
  if (!canUseStorage()) return { lastRev: 0, lastSyncAt: null };
  try {
    const raw = window.localStorage.getItem(META_KEY);
    if (!raw) return { lastRev: 0, lastSyncAt: null };
    const parsed = JSON.parse(raw) as { lastRev?: number; lastSyncAt?: string | null };
    return {
      lastRev: typeof parsed.lastRev === 'number' && parsed.lastRev >= 0 ? parsed.lastRev : 0,
      lastSyncAt: typeof parsed.lastSyncAt === 'string' ? parsed.lastSyncAt : null,
    };
  } catch {
    return { lastRev: 0, lastSyncAt: null };
  }
}

function saveMeta(lastRev: number, lastSyncAt: string | null): void {
  if (!canUseStorage()) return;
  window.localStorage.setItem(META_KEY, JSON.stringify({ lastRev, lastSyncAt }));
}

function loadOutbox(): OutboxState {
  if (!canUseStorage()) return { ...EMPTY_OUTBOX };
  try {
    const raw = window.localStorage.getItem(OUTBOX_KEY);
    if (!raw) return { ...EMPTY_OUTBOX };
    const parsed = JSON.parse(raw) as Partial<OutboxState>;
    return {
      upserts: parsed.upserts && typeof parsed.upserts === 'object' ? parsed.upserts : {},
      deletes: parsed.deletes && typeof parsed.deletes === 'object' ? parsed.deletes : {},
      needsFullPush: Boolean(parsed.needsFullPush),
    };
  } catch {
    return { ...EMPTY_OUTBOX };
  }
}

function saveOutbox(outbox: OutboxState): void {
  if (!canUseStorage()) return;
  window.localStorage.setItem(OUTBOX_KEY, JSON.stringify(outbox));
}

function countPending(outbox: OutboxState): number {
  return (
    Object.keys(outbox.upserts).length +
    Object.keys(outbox.deletes).length +
    (outbox.needsFullPush ? 1 : 0)
  );
}

function buildApiHeaders(token: string): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token.trim()) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }
  return headers;
}

class HomeServerSyncController {
  private config: HomeServerConfig = loadConfig();
  private outbox: OutboxState = loadOutbox();
  private lastRev = loadMeta().lastRev;
  private lastSyncAt: string | null = loadMeta().lastSyncAt;
  private status: SyncStatus = this.config.enabled ? 'idle' : 'disabled';
  private errorMessage: string | null = null;
  private liveConnected = false;
  private started = false;
  private syncingPromise: Promise<void> | null = null;
  private pushTimer: number | null = null;
  private eventSource: EventSource | null = null;
  private readonly listeners = new Set<() => void>();

  getSnapshot(): SyncSnapshot {
    return {
      config: { ...this.config },
      status: this.status,
      lastRev: this.lastRev,
      lastSyncAt: this.lastSyncAt,
      pendingCount: countPending(this.outbox),
      errorMessage: this.errorMessage,
      liveConnected: this.liveConnected,
    };
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }

  start(): void {
    if (this.started || typeof window === 'undefined') return;
    this.started = true;

    db.onMutation((event) => this.handleLocalMutation(event));

    window.addEventListener('online', () => {
      if (this.config.enabled) {
        this.connectSse();
        void this.syncNow();
      }
    });

    window.addEventListener('offline', () => {
      if (this.config.enabled) {
        this.disconnectSse();
        this.status = 'offline';
        this.emit();
      }
    });

    if (this.config.enabled) {
      this.connectSse();
      void this.syncNow();
    }
  }

  private handleLocalMutation(event: DbMutationEvent): void {
    if (!this.config.enabled) return;

    if (event.kind === 'full') {
      this.outbox.needsFullPush = true;
    } else if (event.kind === 'upsert') {
      const key = `${event.store}:${event.record.id}`;
      delete this.outbox.deletes[key];
      this.outbox.upserts[key] = { store: event.store, record: event.record };
    } else if (event.kind === 'delete') {
      const key = `${event.store}:${event.id}`;
      delete this.outbox.upserts[key];
      this.outbox.deletes[key] = {
        store: event.store,
        id: event.id,
        updatedAt: event.updatedAt,
      };
    }

    saveOutbox(this.outbox);
    this.emit();
    this.schedulePush();
  }

  private schedulePush(): void {
    if (!this.config.enabled || typeof window === 'undefined') return;
    if (this.pushTimer !== null) {
      window.clearTimeout(this.pushTimer);
    }
    this.pushTimer = window.setTimeout(() => {
      this.pushTimer = null;
      void this.syncNow();
    }, 700);
  }

  updateConfig(patch: Partial<HomeServerConfig>): void {
    const prevUrl = this.config.serverUrl;
    const prevToken = this.config.token;
    this.config = {
      enabled: patch.enabled ?? this.config.enabled,
      serverUrl:
        patch.serverUrl !== undefined
          ? normalizeServerUrl(patch.serverUrl)
          : this.config.serverUrl,
      token: patch.token !== undefined ? patch.token.trim() : this.config.token,
    };
    saveConfig(this.config);

    // Bei Server-Wechsel Revision zurücksetzen, damit ein sauberer Voll-Merge passiert
    if (this.config.serverUrl !== prevUrl || this.config.token !== prevToken) {
      this.lastRev = 0;
      saveMeta(0, this.lastSyncAt);
    }

    if (!this.config.enabled) {
      this.disconnectSse();
      this.status = 'disabled';
      this.errorMessage = null;
      this.emit();
      return;
    }

    this.errorMessage = null;
    this.status = 'idle';
    this.emit();
    this.connectSse();
    void this.syncNow();
  }

  private disconnectSse(): void {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    if (this.liveConnected) {
      this.liveConnected = false;
      this.emit();
    }
  }

  private connectSse(): void {
    this.disconnectSse();
    if (!this.config.enabled || typeof window === 'undefined' || typeof EventSource === 'undefined') {
      return;
    }
    if (!navigator.onLine) return;

    const base = this.config.serverUrl;
    const tokenParam = this.config.token
      ? `?token=${encodeURIComponent(this.config.token)}`
      : '';
    const url = `${base}/api/events${tokenParam}`;

    try {
      const es = new EventSource(url);
      this.eventSource = es;

      es.addEventListener('ready', () => {
        this.liveConnected = true;
        this.emit();
      });

      es.addEventListener('sync', (evt) => {
        try {
          const data = JSON.parse((evt as MessageEvent).data) as {
            rev?: number;
            clientId?: string | null;
          };
          if (data.clientId && data.clientId === getClientId()) return;
          if (typeof data.rev === 'number' && data.rev <= this.lastRev) return;
        } catch {
          // Bei unklarem Event trotzdem sicherheitshalber pullen
        }
        void this.syncNow();
      });

      es.onerror = () => {
        if (this.liveConnected) {
          this.liveConnected = false;
          this.emit();
        }
      };
    } catch {
      this.liveConnected = false;
    }
  }

  async testConnection(
    serverUrl: string = this.config.serverUrl,
    token: string = this.config.token,
  ): Promise<HomeServerHealth> {
    const base = normalizeServerUrl(serverUrl);
    const response = await fetch(`${base}/api/health`, {
      method: 'GET',
      headers: buildApiHeaders(token),
    });
    if (!response.ok) {
      throw new Error(`Server antwortete mit HTTP ${response.status}.`);
    }
    const data = (await response.json()) as HomeServerHealth;
    if (data.app !== 'haushaltsplaner') {
      throw new Error('Unter dieser Adresse läuft kein Haushaltsplaner-Backend.');
    }
    if (data.authRequired && !data.authorized) {
      throw new Error('Server erfordert ein gültiges Haushalts-Token.');
    }
    return data;
  }

  /**
   * Schaltet den Sync ein, wenn die App direkt von einem offenen Home-Server geladen wurde.
   * Geschützte Server brauchen weiterhin das Haushalts-Token aus den Einstellungen.
   */
  async connectSameOrigin(): Promise<boolean> {
    if (this.config.enabled) return true;
    try {
      await this.testConnection('', '');
    } catch {
      return false;
    }
    this.updateConfig({ enabled: true, serverUrl: '', token: '' });
    await this.syncNow();
    return true;
  }

  /** Anfrage an eine weitere Route des verbundenen Home-Servers, Fehlertexte kommen vom Server */
  async request<T>(path: string, method: 'GET' | 'POST' = 'GET'): Promise<T> {
    const response = await fetch(`${this.config.serverUrl}${path}`, { method, headers: buildApiHeaders(this.config.token) });
    const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
    if (!response.ok || data === null) throw new Error(data?.error ?? `Server antwortete mit HTTP ${response.status}.`);
    return data;
  }

  async syncNow(): Promise<void> {
    if (!this.config.enabled) return;
    if (this.syncingPromise) return this.syncingPromise;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.status = 'offline';
      this.emit();
      return;
    }

    this.syncingPromise = this.runSync().finally(() => {
      this.syncingPromise = null;
    });
    return this.syncingPromise;
  }

  private async runSync(): Promise<void> {
    this.status = 'syncing';
    this.errorMessage = null;
    this.emit();

    const base = this.config.serverUrl;
    const headers = buildApiHeaders(this.config.token);

    try {
      // 1) Bei Erst-Sync (lastRev === 0) oder Full-Import alle lokalen Einträge mit pushen (LWW-sicher)
      const upsertsToSend = Object.values(this.outbox.upserts);
      const deletesToSend = Object.values(this.outbox.deletes);

      if (this.lastRev === 0 || this.outbox.needsFullPush) {
        const snapshot = await db.exportAll();
        const existingKeys = new Set(upsertsToSend.map((u) => `${u.store}:${u.record.id}`));
        for (const store of STORE_NAMES) {
          const list = snapshot.stores[store] ?? [];
          for (const rec of list) {
            const key = `${store}:${rec.id}`;
            if (!existingKeys.has(key) && !this.outbox.deletes[key]) {
              upsertsToSend.push({ store, record: rec });
            }
          }
        }
      }

      if (upsertsToSend.length > 0 || deletesToSend.length > 0) {
        const pushRes = await fetch(`${base}/api/sync/push`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            clientId: getClientId(),
            upserts: upsertsToSend,
            deletes: deletesToSend,
          }),
        });

        if (pushRes.status === 401) {
          throw new Error('Haushalts-Token ungültig oder fehlt (HTTP 401).');
        }
        if (!pushRes.ok) {
          throw new Error(`Push fehlgeschlagen (HTTP ${pushRes.status}).`);
        }

        // Erfolgreich gepushte Einträge aus der Outbox entfernen
        this.outbox = { upserts: {}, deletes: {}, needsFullPush: false };
        saveOutbox(this.outbox);
      }

      // 2) Neue Änderungen seit lastRev vom Home-Server abholen
      const pullRes = await fetch(`${base}/api/sync?since=${this.lastRev}`, {
        method: 'GET',
        headers,
      });

      if (pullRes.status === 401) {
        throw new Error('Haushalts-Token ungültig oder fehlt (HTTP 401).');
      }
      if (!pullRes.ok) {
        throw new Error(`Pull fehlgeschlagen (HTTP ${pullRes.status}).`);
      }

      const delta = (await pullRes.json()) as {
        serverRev: number;
        upserts: Array<{ store: StoreName; record: BaseRecord }>;
        deletes: Array<{ store: StoreName; id: string }>;
      };

      await db.applyRemoteSync({
        upserts: Array.isArray(delta.upserts) ? delta.upserts : [],
        deletes: Array.isArray(delta.deletes) ? delta.deletes : [],
      });

      this.lastRev = typeof delta.serverRev === 'number' ? delta.serverRev : this.lastRev;
      this.lastSyncAt = new Date().toISOString();
      saveMeta(this.lastRev, this.lastSyncAt);

      this.status = 'idle';
      this.errorMessage = null;
      this.emit();
    } catch (err) {
      this.status = typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error';
      this.errorMessage =
        err instanceof Error ? err.message : 'Verbindung zum Home-Server fehlgeschlagen.';
      this.emit();
    }
  }
}

export const homeServerSync = new HomeServerSyncController();

export function startHomeServerSync(): void {
  homeServerSync.start();
}

export function useHomeServerSync() {
  const [snapshot, setSnapshot] = useState<SyncSnapshot>(() => homeServerSync.getSnapshot());

  useEffect(() => {
    const syncState = () => setSnapshot(homeServerSync.getSnapshot());
    const unsub = homeServerSync.subscribe(syncState);
    syncState();
    return unsub;
  }, []);

  return {
    ...snapshot,
    updateConfig: (patch: Partial<HomeServerConfig>) => homeServerSync.updateConfig(patch),
    testConnection: (url?: string, token?: string) => homeServerSync.testConnection(url, token),
    syncNow: () => homeServerSync.syncNow(),
  };
}
