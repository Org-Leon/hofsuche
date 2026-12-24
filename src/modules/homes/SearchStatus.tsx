import { useCallback, useEffect, useState } from 'react';
import { homeServerSync, useHomeServerSync } from '../../core/sync';
import { showToast } from '../../core/toast';
import type { HomeSearch } from '../../core/types';

interface FredyStatus {
  state: 'off' | 'unreachable' | 'login' | 'setup' | 'error' | 'ready';
  message?: string;
  queries?: number;
  enabled?: boolean;
  running?: boolean;
  lastRunAt?: number | null;
  runAgainAt?: number | null;
}

const PROBLEM: Partial<Record<FredyStatus['state'], string>> = {
  off: 'Fredy ist auf dem Home-Server noch nicht eingerichtet. Die Einstellungen bleiben gespeichert.',
  unreachable: 'Fredy läuft gerade nicht. Sobald er da ist, bekommt er die Suche.',
  login: 'Fredy nimmt das Passwort nicht an. In .env und in Fredy muss dasselbe stehen.',
  setup: 'Fredy läuft, ist aber noch nicht mit der App verbunden: einrichten.mjs ausführen.',
};
const clock = (ms: number) => new Date(ms).toLocaleString('de-DE', { weekday: 'short', hour: '2-digit', minute: '2-digit' });

/** Zeigt, ob Fredy die Suche übernommen hat, und startet sie auf Wunsch sofort */
export function SearchStatus({ saved }: { saved: HomeSearch | null }) {
  const sync = useHomeServerSync();
  const connected = sync.config.enabled;
  const [status, setStatus] = useState<FredyStatus | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const load = useCallback(async () => {
    try {
      setStatus(await homeServerSync.request<FredyStatus>('/api/homes/search'));
    } catch (error) {
      setStatus({ state: 'error', message: error instanceof Error ? error.message : 'Home-Server nicht erreichbar.' });
    }
    setNow(Date.now());
  }, []);

  // Erst fragen, wenn die eigene Änderung beim Server angekommen ist; danach ab und zu
  const settled = connected && sync.pendingCount === 0;
  useEffect(() => {
    if (!settled) return;
    const first = window.setTimeout(() => void load(), 300);
    const timer = window.setInterval(() => void load(), 20_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [settled, load]);

  async function runNow() {
    try {
      await homeServerSync.request('/api/homes/search/run', 'POST');
      showToast({ text: 'Fredy zieht los. Neue Höfe kommen von selbst.' });
    } catch (error) {
      showToast({ text: error instanceof Error ? error.message : 'Das hat nicht geklappt.' });
    }
    void load();
  }

  if (!connected) return <p className="search-status">Suchen geht nur mit verbundenem Home-Server.</p>;
  if (!status) return <p className="search-status">Frage Fredy …</p>;
  if (status.state !== 'ready') {
    return <p className="search-status is-problem" role="status">{PROBLEM[status.state] ?? status.message ?? 'Fredy meldet einen Fehler.'}</p>;
  }
  if (!saved) return <p className="search-status" role="status">Noch gelten Fredys Startwerte. Beim Speichern übernimmt diese Suche.</p>;
  const waiting = status.runAgainAt && status.runAgainAt > now ? status.runAgainAt : null;
  return (
    <div className="search-status" role="status">
      <span>
        {status.running ? 'Fredy sucht gerade.' : !status.enabled ? 'Pausiert.' : status.lastRunAt ? <>Zuletzt gesucht <span className="mono">{clock(status.lastRunAt)}</span></> : 'Übernommen, noch nicht gesucht.'}
        {' '}<span className="muted"><span className="mono">{status.queries}</span> Abfragen je Suche</span>
      </span>
      {status.enabled && (
        <button type="button" id="btn-search-run" className="btn btn-sm" disabled={status.running || waiting !== null} onClick={() => void runNow()}>
          {waiting ? <>Wieder ab <span className="mono">{clock(waiting)}</span></> : 'Jetzt suchen'}
        </button>
      )}
    </div>
  );
}
