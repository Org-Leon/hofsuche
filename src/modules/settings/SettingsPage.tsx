import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Icon } from '../../components/Icon';
import { createDemoBackup, downloadJsonBackup, validateBackupPayload } from '../../core/backup';
import { db } from '../../core/db';
import { getRegisteredModules } from '../../core/registry';
import { SKY_SCENES, SKY_SCENE_IDS, useSkyScene } from '../../core/skyScene';
import type { SkyScenePreference } from '../../core/skyScene';
import { useTheme } from '../../core/theme';
import type { ThemeMode } from '../../core/types';

interface Feedback {
  tone: 'ok' | 'error';
  text: string;
}

export function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const sky = useSkyScene();
  const [importMode, setImportMode] = useState<'replace' | 'merge'>('replace');
  const [confirmClear, setConfirmClear] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const modules = getRegisteredModules();

  async function handleExport() {
    try {
      const payload = await db.exportAll();
      downloadJsonBackup(payload);
      setFeedback({ tone: 'ok', text: 'JSON-Backup wurde erfolgreich erstellt und heruntergeladen.' });
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Export fehlgeschlagen.',
      });
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const validated = validateBackupPayload(parsed);
      const count = await db.importAll(validated, importMode);
      setFeedback({
        tone: 'ok',
        text: `Import abgeschlossen: ${count} Einträge wurden ${
          importMode === 'replace' ? 'wiederhergestellt' : 'zusammengeführt'
        }.`,
      });
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Datei konnte nicht importiert werden.',
      });
    } finally {
      event.target.value = '';
    }
  }

  async function handleLoadDemo() {
    try {
      const count = await db.importAll(createDemoBackup(), 'replace');
      setConfirmClear(false);
      setFeedback({
        tone: 'ok',
        text: `Beispieldaten geladen (${count} Einträge in Finanzen, Einkauf und Aufgaben).`,
      });
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Beispieldaten konnten nicht geladen werden.',
      });
    }
  }

  async function handleClearAll() {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    try {
      await db.clearAll();
      setConfirmClear(false);
      setFeedback({ tone: 'ok', text: 'Alle lokalen Daten wurden gelöscht.' });
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Daten konnten nicht gelöscht werden.',
      });
    }
  }

  return (
    <div className="stack-md">
      <header className="page-header">
        <div>
          <div className="page-eyebrow">System &amp; Design „Sky &amp; Tactile“</div>
          <h1>Einstellungen</h1>
          <p className="page-subtitle">
            Himmel-Stimmung, Weihnachts-Edition v1.0, Farbschema, JSON-Backup und Modul-Übersicht.
          </p>
        </div>
      </header>

      {feedback && (
        <div className={`feedback-banner ${feedback.tone}`} role="status">
          {feedback.text}
        </div>
      )}

      <section className="card card-framed" aria-label="Hintergrund und Stimmung">
        <div className="card-titlebar">
          <h2>Himmel, Wetter &amp; Ereignisse</h2>
          <span className="badge badge-accent">
            {sky.meta.emoji} {sky.meta.shortLabel}
          </span>
        </div>
        <div className="card-body">
          <div className="settings-row">
            <div style={{ flex: '1 1 260px' }}>
              <h3>Aktive Szene &amp; Edition</h3>
              <p className="muted">
                Wähle manuell eine Wetter-, Jahreszeiten- oder Ereignis-Stimmung – oder nutze
                „Automatisch“ (später gekoppelt an Bright Sky / DWD).
              </p>
            </div>
            <div className="scene-switcher" role="group" aria-label="Himmel-Szene wählen">
              <button
                type="button"
                className="chip"
                aria-pressed={sky.preference === 'auto'}
                onClick={() => sky.setPreference('auto')}
              >
                ✨ Automatisch
              </button>
              {SKY_SCENE_IDS.map((id) => {
                const s = SKY_SCENES[id];
                return (
                  <button
                    key={id}
                    type="button"
                    className="chip"
                    aria-pressed={sky.preference === (id as SkyScenePreference)}
                    onClick={() => sky.setPreference(id)}
                  >
                    {s.emoji} {s.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="settings-row">
            <div>
              <h3>Ruhiger Hintergrund</h3>
              <p className="muted">
                Pausiert Wolkenbewegung und Wetter-Partikel (respektiert zusätzlich die
                Systemeinstellung <code>prefers-reduced-motion</code>).
              </p>
            </div>
            <button
              type="button"
              id="btn-toggle-calm-backdrop"
              className="chip"
              aria-pressed={sky.calmBackdrop}
              onClick={() => sky.setCalmBackdrop(!sky.calmBackdrop)}
            >
              {sky.calmBackdrop ? 'Aktiv (ruhig)' : 'Animationen an'}
            </button>
          </div>

          <div className="settings-row">
            <div>
              <h3>Farbschema</h3>
              <p className="muted">Passt sich automatisch an dein Gerät an oder bleibt fixiert.</p>
            </div>
            <div className="segmented" role="group" aria-label="Farbschema wählen">
              {(
                [
                  ['system', 'System'],
                  ['light', 'Hell'],
                  ['dark', 'Dunkel'],
                ] as [ThemeMode, string][]
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={theme === mode}
                  onClick={() => setTheme(mode)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="card card-framed" aria-label="Lokale Datensicherung">
        <div className="card-titlebar">
          <h2>Lokale Daten &amp; Backup</h2>
          <span className="badge mono">IndexedDB</span>
        </div>
        <div className="card-body">
          <p className="muted" style={{ marginBottom: 10 }}>
            Alle Daten liegen ausschließlich lokal in der IndexedDB deines Browsers – ohne Cloud oder
            Account. Nutze JSON-Backups zum Sichern oder Übertragen auf ein anderes Gerät.
          </p>

          <div className="settings-row">
            <div>
              <h3>Backup exportieren</h3>
              <p className="muted">Lädt alle Module als versionierte JSON-Datei herunter.</p>
            </div>
            <button
              type="button"
              id="btn-export-json"
              className="btn btn-primary"
              onClick={() => void handleExport()}
            >
              <Icon name="download" size={16} />
              JSON exportieren
            </button>
          </div>

          <div className="settings-row">
            <div>
              <h3>Backup importieren</h3>
              <p className="muted">Stellt eine zuvor exportierte JSON-Datei wieder her.</p>
            </div>
            <div className="toolbar">
              <div className="segmented" role="group" aria-label="Importmodus">
                <button
                  type="button"
                  aria-pressed={importMode === 'replace'}
                  onClick={() => setImportMode('replace')}
                >
                  Ersetzen
                </button>
                <button
                  type="button"
                  aria-pressed={importMode === 'merge'}
                  onClick={() => setImportMode('merge')}
                >
                  Ergänzen
                </button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={(e) => void handleFileChange(e)}
              />
              <button
                type="button"
                id="btn-import-json"
                className="btn"
                onClick={() => fileInputRef.current?.click()}
              >
                <Icon name="upload" size={16} />
                Datei wählen
              </button>
            </div>
          </div>

          <div className="settings-row">
            <div>
              <h3>Test- &amp; Beispieldaten</h3>
              <p className="muted">Füllt alle Starter-Module mit realistischen Beispielen.</p>
            </div>
            <button
              type="button"
              id="btn-load-demo-settings"
              className="btn btn-warm"
              onClick={() => void handleLoadDemo()}
            >
              <Icon name="sparkles" size={16} />
              Beispieldaten laden
            </button>
          </div>

          <div className="settings-row">
            <div>
              <h3>Alle Daten zurücksetzen</h3>
              <p className="muted">Leert sämtliche lokalen Tabellen unwiderruflich.</p>
            </div>
            <div className="toolbar">
              {confirmClear && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setConfirmClear(false)}
                >
                  Abbrechen
                </button>
              )}
              <button
                type="button"
                id="btn-clear-all"
                className="btn btn-danger"
                onClick={() => void handleClearAll()}
              >
                <Icon name="trash" size={16} />
                {confirmClear ? 'Wirklich alles löschen' : 'Alle Daten löschen'}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="card card-framed" aria-label="Registrierte Module">
        <div className="card-titlebar">
          <h2>Registrierte Module ({modules.length})</h2>
          <span className="badge mono">src/modules/index.ts</span>
        </div>
        <div className="card-body stack-sm">
          <p className="muted">
            Neue Bereiche werden gemäß <code>docs/DESIGN_GUIDE.md</code> als eigene Ordner unter{' '}
            <code>src/modules/</code> angelegt und zentral in <code>src/modules/index.ts</code>{' '}
            registriert.
          </p>

          <div className="list-stack">
            {modules.map((mod) => (
              <div key={mod.id} className="list-row">
                <div className="list-row-main">
                  <span className="module-icon-wrap" aria-hidden="true">
                    <Icon name={mod.icon} size={18} />
                  </span>
                  <div className="list-row-content">
                    <span className="list-row-title">{mod.title}</span>
                    <span className="list-row-meta">{mod.description}</span>
                  </div>
                </div>
                <div className="list-row-end">
                  <span className="badge mono">{mod.id}</span>
                  {mod.stores && mod.stores.length > 0 && (
                    <span className="badge badge-accent mono">{mod.stores.join(', ')}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
