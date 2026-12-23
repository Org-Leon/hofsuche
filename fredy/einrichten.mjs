/**
 * Richtet Fredy einmalig ein: eigenes Passwort, Suchabstand und die Suchen aus suchen.json.
 * Läuft im Fredy-Container: docker compose exec fredy node /hofsuche/einrichten.mjs
 * Mehrfach ausführen ist unbedenklich, vorhandene Suchen bleiben, wie sie sind.
 */
import { readFile } from 'node:fs/promises';

const base = process.env.FREDY_URL || 'http://localhost:9998';
const password = (process.env.FREDY_PASSWORT || '').trim();
let cookie = '';

async function call(method, path, body) {
  const response = await fetch(base + path, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const fresh = response.headers.getSetCookie().map((entry) => entry.split(';')[0]);
  if (fresh.length) cookie = fresh.join('; ');
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // Kein JSON: Der Text steht dann in der Fehlermeldung
  }
  return { ok: response.ok, status: response.status, data, text };
}

async function must(what, method, path, body) {
  const result = await call(method, path, body);
  if (!result.ok) throw new Error(`${what} fehlgeschlagen (HTTP ${result.status}): ${result.text.slice(0, 200)}`);
  return result.data;
}

const login = async (value) => {
  cookie = '';
  return (await call('POST', '/api/login', { username: 'admin', password: value })).ok;
};

async function main() {
  if (password.length < 10) throw new Error('Bitte FREDY_PASSWORT in der Datei .env setzen, mindestens 10 Zeichen.');

  // Erst das Standardpasswort: Fredy schreibt abgelehnte Passwörter im Klartext ins Protokoll,
  // das eigene soll dort beim ersten Einrichten nicht landen.
  if (await login('admin')) {
    const admin = (await must('Benutzer lesen', 'GET', '/api/admin/users')).find((user) => user.username === 'admin');
    await must('Passwort setzen', 'POST', '/api/admin/users', {
      userId: admin.id, username: 'admin', password, password2: password, isAdmin: true,
    });
    if (!(await login(password))) throw new Error('Das neue Passwort wurde nicht übernommen.');
    console.log('Passwort gesetzt.');
  } else if (!(await login(password))) {
    throw new Error('Anmeldung nicht möglich. Stimmt FREDY_PASSWORT mit Fredy überein?');
  }

  const config = JSON.parse(await readFile(new URL('./suchen.json', import.meta.url), 'utf8'));
  await must('Einstellungen speichern', 'POST', '/api/admin/generalSettings', {
    interval: String(config.abstandMinuten),
    analyticsEnabled: false,
  });
  console.log(`Sucht alle ${config.abstandMinuten / 60} Stunden.`);

  const known = new Map((await must('Portale lesen', 'GET', '/api/jobs/provider')).map((entry) => [entry.id, entry]));
  const existing = new Set((await must('Suchen lesen', 'GET', '/api/jobs')).map((job) => job.name));
  for (const { name, quellen } of config.suchen) {
    if (existing.has(name)) {
      console.log(`Schon vorhanden: ${name}`);
      continue;
    }
    await must(`Suche „${name}“ anlegen`, 'POST', '/api/jobs', {
      name,
      enabled: true,
      dealType: 'buy',
      provider: quellen.map(({ portal, url }) => {
        if (!known.has(portal)) throw new Error(`Unbekanntes Portal in suchen.json: ${portal}`);
        return { id: portal, name: known.get(portal).name, url };
      }),
      notificationAdapter: [],
      specFilter: { maxPrice: config.hoechstpreis },
    });
    console.log(`Angelegt: ${name}`);
  }
  console.log('Fertig. Oberfläche: Port 9998, Benutzer admin.');
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
