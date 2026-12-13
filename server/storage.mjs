import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { DB_SCHEMA_VERSION, STORE_NAMES, isValidStoreName } from './constants.mjs';

/**
 * Persistenter SQLite-Speicher für den Haushaltsplaner Home-Server (Node 22 `node:sqlite`).
 *
 * Architektur:
 * - Monotone Revisionsnummer (`rev`) pro Änderung für schnellen Delta-Sync (`?since=rev`)
 * - Tombstones (`deleted = 1`) propagieren Löschungen sauber an Offline-Geräte
 * - Konfliktlösung über Last-Write-Wins anhand von ISO-Zeitstempeln (`updatedAt`)
 * - 100 % kompatibel zum JSON-Backup-Format der PWA (`BackupPayload`)
 */
export class HomeServerStorage {
  /**
   * @param {string} dbPath Pfad zur SQLite-Datei oder `:memory:` für Tests
   */
  constructor(dbPath) {
    this.dbPath = dbPath;
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.initSchema();
  }

  initSchema() {
    if (this.dbPath !== ':memory:') {
      this.db.exec('PRAGMA journal_mode = WAL;');
      this.db.exec('PRAGMA synchronous = NORMAL;');
    }
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS records (
        store TEXT NOT NULL,
        id TEXT NOT NULL,
        payload TEXT,
        updated_at TEXT NOT NULL,
        deleted INTEGER NOT NULL DEFAULT 0,
        rev INTEGER NOT NULL,
        PRIMARY KEY (store, id)
      );

      CREATE INDEX IF NOT EXISTS idx_records_rev ON records(rev);
      CREATE INDEX IF NOT EXISTS idx_records_store_deleted ON records(store, deleted);
    `);

    const initMeta = this.db.prepare('INSERT OR IGNORE INTO meta (key, value) VALUES (?, ?)');
    initMeta.run('rev', '0');
    initMeta.run('schemaVersion', String(DB_SCHEMA_VERSION));

    // Vorbereitete Statements für schnelle Operationen
    this.stmtGetRev = this.db.prepare("SELECT value FROM meta WHERE key = 'rev'");
    this.stmtSetRev = this.db.prepare("UPDATE meta SET value = ? WHERE key = 'rev'");
    this.stmtGetRecord = this.db.prepare(
      'SELECT store, id, payload, updated_at, deleted, rev FROM records WHERE store = ? AND id = ?',
    );
    this.stmtUpsertRecord = this.db.prepare(`
      INSERT INTO records (store, id, payload, updated_at, deleted, rev)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(store, id) DO UPDATE SET
        payload = excluded.payload,
        updated_at = excluded.updated_at,
        deleted = excluded.deleted,
        rev = excluded.rev
    `);
    this.stmtListStore = this.db.prepare(
      'SELECT payload FROM records WHERE store = ? AND deleted = 0 ORDER BY updated_at DESC',
    );
    this.stmtChangesSince = this.db.prepare(
      'SELECT store, id, payload, updated_at, deleted, rev FROM records WHERE rev > ? ORDER BY rev ASC',
    );
    this.stmtCountActive = this.db.prepare('SELECT COUNT(*) AS cnt FROM records WHERE deleted = 0');
  }

  getRev() {
    const row = this.stmtGetRev.get();
    return row ? Number(row.value) : 0;
  }

  nextRev() {
    const next = this.getRev() + 1;
    this.stmtSetRev.run(String(next));
    return next;
  }

  getStats() {
    const row = this.stmtCountActive.get();
    return {
      rev: this.getRev(),
      schemaVersion: DB_SCHEMA_VERSION,
      recordCount: row ? Number(row.cnt) : 0,
    };
  }

  /**
   * Liefert alle aktiven (nicht gelöschten) Datensätze eines Stores.
   */
  listStore(store) {
    if (!isValidStoreName(store)) {
      throw new Error(`Unbekannter Store: ${store}`);
    }
    const rows = this.stmtListStore.all(store);
    const items = [];
    for (const row of rows) {
      if (typeof row.payload === 'string') {
        items.push(JSON.parse(row.payload));
      }
    }
    return items;
  }

  /**
   * Fügt einen Datensatz ein oder aktualisiert ihn (Last-Write-Wins anhand `updatedAt`).
   */
  upsertRecord(store, record, { force = false } = {}) {
    if (!isValidStoreName(store)) {
      throw new Error(`Unbekannter Store: ${store}`);
    }
    if (!record || typeof record !== 'object' || typeof record.id !== 'string' || !record.id.trim()) {
      throw new Error('Datensatz benötigt eine gültige ID.');
    }

    const nowIso = new Date().toISOString();
    const normalized = {
      ...record,
      id: record.id.trim(),
      createdAt: typeof record.createdAt === 'string' && record.createdAt ? record.createdAt : nowIso,
      updatedAt: typeof record.updatedAt === 'string' && record.updatedAt ? record.updatedAt : nowIso,
    };

    const existing = this.stmtGetRecord.get(store, normalized.id);
    if (!force && existing && existing.updated_at > normalized.updatedAt) {
      return { applied: false, rev: this.getRev(), reason: 'stale' };
    }

    const rev = this.nextRev();
    this.stmtUpsertRecord.run(
      store,
      normalized.id,
      JSON.stringify(normalized),
      normalized.updatedAt,
      0,
      rev,
    );
    return { applied: true, rev, record: normalized };
  }

  /**
   * Markiert einen Datensatz als gelöscht (Tombstone) für sauberen Multi-Geräte-Sync.
   */
  deleteRecord(store, id, updatedAt = new Date().toISOString(), { force = false } = {}) {
    if (!isValidStoreName(store)) {
      throw new Error(`Unbekannter Store: ${store}`);
    }
    if (typeof id !== 'string' || !id.trim()) {
      throw new Error('Ungültige Datensatz-ID.');
    }
    const cleanId = id.trim();
    const ts = typeof updatedAt === 'string' && updatedAt ? updatedAt : new Date().toISOString();

    const existing = this.stmtGetRecord.get(store, cleanId);
    if (!force && existing && existing.updated_at > ts) {
      return { applied: false, rev: this.getRev(), reason: 'stale' };
    }

    const rev = this.nextRev();
    this.stmtUpsertRecord.run(store, cleanId, null, ts, 1, rev);
    return { applied: true, rev };
  }

  /**
   * Verarbeitet einen Sync-Push (Upserts + Deletes) atomar in einer SQLite-Transaktion.
   */
  applySyncPush({ upserts = [], deletes = [] } = {}) {
    let applied = 0;
    let skipped = 0;
    const touchedStores = new Set();

    this.db.exec('BEGIN');
    try {
      for (const entry of upserts) {
        if (!entry || !isValidStoreName(entry.store) || !entry.record) {
          skipped += 1;
          continue;
        }
        const res = this.upsertRecord(entry.store, entry.record);
        if (res.applied) {
          applied += 1;
          touchedStores.add(entry.store);
        } else {
          skipped += 1;
        }
      }

      for (const del of deletes) {
        if (!del || !isValidStoreName(del.store) || typeof del.id !== 'string') {
          skipped += 1;
          continue;
        }
        const res = this.deleteRecord(del.store, del.id, del.updatedAt);
        if (res.applied) {
          applied += 1;
          touchedStores.add(del.store);
        } else {
          skipped += 1;
        }
      }

      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }

    return {
      serverRev: this.getRev(),
      applied,
      skipped,
      touchedStores: [...touchedStores],
    };
  }

  /**
   * Liefert alle Änderungen seit `sinceRev`.
   * Bei `sinceRev <= 0` werden nur aktive Datensätze (kompakter Voll-Snapshot) zurückgegeben.
   */
  getChangesSince(sinceRev = 0) {
    const cleanSince = Number.isFinite(Number(sinceRev)) ? Math.max(0, Math.floor(Number(sinceRev))) : 0;
    const rows = this.stmtChangesSince.all(cleanSince);
    const upserts = [];
    const deletes = [];

    for (const row of rows) {
      if (row.deleted === 1) {
        if (cleanSince > 0) {
          deletes.push({
            store: row.store,
            id: row.id,
            updatedAt: row.updated_at,
            rev: Number(row.rev),
          });
        }
      } else if (typeof row.payload === 'string') {
        upserts.push({
          store: row.store,
          record: JSON.parse(row.payload),
          rev: Number(row.rev),
        });
      }
    }

    return {
      serverRev: this.getRev(),
      sinceRev: cleanSince,
      upserts,
      deletes,
    };
  }

  /**
   * Exportiert alle aktiven Datensätze im kompatiblen PWA-Backup-Format (`BackupPayload`).
   */
  exportBackup() {
    /** @type {Record<string, unknown[]>} */
    const stores = {};
    for (const store of STORE_NAMES) {
      stores[store] = this.listStore(store);
    }
    return {
      app: 'haushaltsplaner',
      schemaVersion: DB_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      stores,
    };
  }

  /**
   * Importiert ein `BackupPayload` (Modus `replace` oder `merge`).
   */
  importBackup(payload, mode = 'replace') {
    if (!payload || typeof payload !== 'object' || payload.app !== 'haushaltsplaner') {
      throw new Error('Ungültiges Backup-Format (app !== "haushaltsplaner").');
    }
    if (!payload.stores || typeof payload.stores !== 'object') {
      throw new Error('Backup enthält keine gültigen Stores.');
    }

    let importedCount = 0;
    const nowIso = new Date().toISOString();

    this.db.exec('BEGIN');
    try {
      if (mode === 'replace') {
        // Bestehende aktive Datensätze als Tombstones markieren, damit Clients beim nächsten Sync sauber bereinigen
        const activeRows = this.db
          .prepare('SELECT store, id FROM records WHERE deleted = 0')
          .all();
        for (const row of activeRows) {
          const rev = this.nextRev();
          this.stmtUpsertRecord.run(row.store, row.id, null, nowIso, 1, rev);
        }
      }

      for (const store of STORE_NAMES) {
        const list = payload.stores[store];
        if (!Array.isArray(list)) continue;
        for (const item of list) {
          if (!item || typeof item !== 'object' || typeof item.id !== 'string') continue;
          const res = this.upsertRecord(store, item, { force: mode === 'replace' });
          if (res.applied) importedCount += 1;
        }
      }

      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }

    return {
      importedCount,
      serverRev: this.getRev(),
    };
  }

  /**
   * Schreibt ein tägliches JSON-Backup in `backupDir` und rotiert alte Dateien.
   */
  writeDailyBackup(backupDir, keepDays = 14) {
    fs.mkdirSync(backupDir, { recursive: true });
    const day = new Date().toISOString().slice(0, 10);
    const filePath = path.join(backupDir, `haushaltsplaner-backup-${day}.json`);
    const payload = this.exportBackup();
    fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf8');

    // Alte Backups bereinigen
    const files = fs
      .readdirSync(backupDir)
      .filter((f) => f.startsWith('haushaltsplaner-backup-') && f.endsWith('.json'))
      .sort()
      .reverse();
    for (const stale of files.slice(Math.max(1, keepDays))) {
      try {
        fs.unlinkSync(path.join(backupDir, stale));
      } catch {
        // Ignorieren
      }
    }
    return filePath;
  }

  close() {
    this.db.close();
  }
}
