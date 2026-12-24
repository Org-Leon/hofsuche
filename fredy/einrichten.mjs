/**
 * Richtet Fredy ein: eigenes Passwort, Suchabstand, die Suchen aus suchen.json und,
 * wenn HOFSUCHE_TOKEN gesetzt ist, die Verbindung zum Haushaltsplaner.
 * Läuft im Fredy-Container: docker compose exec fredy node /hofsuche/einrichten.mjs
 * Mehrfach ausführen ist unbedenklich, vorhandene Suchen bleiben, wie sie sind.
 * Mit --aktualisieren werden gleichnamige Suchen durch den Stand aus suchen.json ersetzt.
 */
import { readFile } from 'node:fs/promises';

const base = process.env.FREDY_URL || 'http://localhost:9998';
const password = (process.env.FREDY_PASSWORT || '').trim();
const inboxToken = (process.env.HOFSUCHE_TOKEN || '').trim();
const inboxUrl = process.env.HOFSUCHE_URL || 'http://haushaltsplaner:3000/api/homes/inbox';
const CHANNEL = 'Haushaltsplaner';
const replace = process.argv.includes('--aktualisieren');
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

/** Legt den Kanal zum Haushaltsplaner an oder gibt den vorhandenen zurück */
async function connectInbox() {
  if (!inboxToken) return null;
  if (inboxToken.length < 16) throw new Error('HOFSUCHE_TOKEN ist zu kurz, bitte mindestens 16 Zeichen.');
  // Leere Lieferung: prüft Adresse und Schlüssel, ohne etwas anzulegen
  const probe = await fetch(inboxUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${inboxToken}` },
    body: JSON.stringify({ listings: [] }),
  }).catch(() => null);
  if (!probe?.ok) {
    throw new Error(
      probe
        ? `Der Haushaltsplaner lehnt die Verbindung ab (HTTP ${probe.status}). Ist HOFSUCHE_TOKEN dort gleich gesetzt?`
        : 'Der Haushaltsplaner ist nicht erreichbar. Läuft er? (docker compose up -d)',
    );
  }
  const channels = await must('Kanäle lesen', 'GET', '/api/notificationChannels');
  const saved = await must('Verbindung speichern', 'POST', '/api/notificationChannels', {
    id: channels.find((channel) => channel.name === CHANNEL)?.id ?? null,
    adapterId: 'http',
    name: CHANNEL,
    fields: { endpointUrl: inboxUrl, authToken: inboxToken },
    visibility: 'private',
  });
  console.log('Verbindung zum Haushaltsplaner steht.');
  return saved.id;
}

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
  const channelId = await connectInbox();
  await must('Einstellungen speichern', 'POST', '/api/admin/generalSettings', {
    interval: String(config.abstandMinuten),
    analyticsEnabled: false,
    // Beschreibung und weitere Bilder neuer Inserate mitlesen: ein zusätzlicher Abruf je neuem Hof
    ...(channelId ? { provider_details: config.mitDetails ?? [] } : {}),
  });
  console.log(`Sucht alle ${config.abstandMinuten / 60} Stunden.`);

  const known = new Map((await must('Portale lesen', 'GET', '/api/jobs/provider')).map((entry) => [entry.id, entry]));
  const existing = new Map((await must('Suchen lesen', 'GET', '/api/jobs')).map((job) => [job.name, job]));
  const toProviders = (quellen) =>
    quellen.map(({ portal, url }) => {
      if (!known.has(portal)) throw new Error(`Unbekanntes Portal in suchen.json: ${portal}`);
      return { id: portal, name: known.get(portal).name, url };
    });
  // Ist die Suche schon in der App eingestellt, braucht es keine Startsuchen mehr
  const steeredByApp = existing.has('Unsere Hofsuche');
  for (const { name, quellen } of config.suchen) {
    if (steeredByApp && !existing.has(name)) continue;
    const job = existing.get(name);
    if (job) {
      const missing = channelId && !job.notificationAdapter.some((entry) => entry.configuredAdapterId === channelId);
      if (missing || replace) {
        await must(`Suche „${name}“ aktualisieren`, 'POST', '/api/jobs', {
          ...job,
          ...(replace ? { provider: toProviders(quellen), specFilter: { ...job.specFilter, maxPrice: config.hoechstpreis } } : {}),
          jobId: job.id,
          shareWithUsers: job.shared_with_user ?? [],
          notificationAdapter: missing ? [...job.notificationAdapter, { configuredAdapterId: channelId }] : job.notificationAdapter,
        });
      }
      console.log(`${replace ? 'Aktualisiert' : 'Schon vorhanden'}: ${name}${missing ? ', jetzt mit der App verbunden' : ''}`);
      continue;
    }
    await must(`Suche „${name}“ anlegen`, 'POST', '/api/jobs', {
      name,
      enabled: true,
      dealType: 'buy',
      provider: toProviders(quellen),
      notificationAdapter: channelId ? [{ configuredAdapterId: channelId }] : [],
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
