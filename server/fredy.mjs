/**
 * Gibt die in der App eingestellte Suche an Fredy weiter.
 * Der Home-Server meldet sich bei Fredy an, nicht umgekehrt: Fredy bekommt dadurch keinen Zugriff auf Haushaltsdaten.
 */

export const JOB_NAME = 'Unsere Hofsuche';
/** Suchen aus fredy/suchen.json, die unsere Suche beim ersten Speichern ablöst */
const STARTER_JOBS = ['Höfe Brandenburg', 'Höfe Sachsen', 'Zwangsversteigerungen'];
const CHANNEL = 'Haushaltsplaner';
/** Abstand zwischen zwei von Hand ausgelösten Suchen, damit die Portale nicht sperren */
const RUN_PAUSE_MS = 30 * 60_000;
const LOGIN_PAUSE_MS = 60_000;

const REGIONS = {
  bb: { slug: 'brandenburg', kleinanzeigen: 7711, immowelt: 12, zvg: 'br' },
  sn: { slug: 'sachsen', kleinanzeigen: 3799, immowelt: 14, zvg: 'sn' },
  st: { slug: 'sachsen-anhalt', kleinanzeigen: 2165, immowelt: 15, zvg: 'st' },
  th: { slug: 'thueringen', kleinanzeigen: 3548, immowelt: 16, zvg: 'th' },
  mv: { slug: 'mecklenburg-vorpommern', kleinanzeigen: 61, immowelt: 13, zvg: 'mv' },
};
const PORTALS = ['immoscout', 'kleinanzeigen', 'immowelt', 'zvgPortal'];

const number = (value, fallback, max) =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.min(Math.round(value), max) : fallback;
const words = (value, max) =>
  Array.isArray(value)
    ? [...new Set(value.filter((word) => typeof word === 'string').map((word) => word.trim().slice(0, 40)).filter((word) => word.length > 1))].slice(0, max)
    : [];
const bareHost = (url) => {
  try {
    const parsed = new URL(url);
    return /^https?:$/.test(parsed.protocol) && !parsed.username ? parsed.hostname.replace(/^www\./, '') : null;
  } catch {
    return null;
  }
};

function readPlace(raw) {
  const { lat, lon, km } = raw ?? {};
  if (![lat, lon, km].every(Number.isFinite) || Math.abs(lat) > 85 || Math.abs(lon) > 180 || km <= 0) return null;
  return { lat, lon, km: Math.min(km, 200) };
}

/** Kreis als Vieleck, weil Fredy Gebiete als GeoJSON erwartet */
function circle({ lat, lon, km }) {
  const ring = Array.from({ length: 49 }, (_, index) => {
    const angle = ((index % 48) / 48) * 2 * Math.PI;
    return [lon + ((km / 111.32) * Math.cos(angle)) / Math.cos((lat * Math.PI) / 180), lat + (km / 111.32) * Math.sin(angle)];
  });
  return { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } }] };
}

const wordSlug = (word) => encodeURIComponent(word.toLocaleLowerCase('de').replace(/[^a-z0-9äöüß]+/g, '-').replace(/^-+|-+$/g, ''));

/** Übersetzt die Einstellungen aus der App in eine Fredy-Suche. `portals` ist Fredys Liste der bekannten Portale. */
export function buildSearch(search, criteria, portals) {
  const known = new Map(portals.map((portal) => [portal.id, portal]));
  const regions = (Array.isArray(search.regions) ? search.regions : []).filter((id) => Object.hasOwn(REGIONS, id)).map((id) => REGIONS[id]);
  const wanted = PORTALS.filter((id) => known.has(id) && Array.isArray(search.portals) && search.portals.includes(id));
  const place = readPlace(search.place);
  const maxPrice = number(search.maxPrice, 400_000, 10_000_000);
  // Ohne eigene Kriterien gelten die Startwerte aus src/core/homes.ts, 0 heißt „egal“
  const minSize = number(criteria?.minLivingSpace ?? 120, 0, 2000);
  const minPlot = number(criteria?.minPlot ?? 3000, 0, 5_000_000);
  const provider = [];
  const add = (id, url) => {
    if (!provider.some((entry) => entry.url === url)) provider.push({ id, name: known.get(id).name, url });
  };

  if (wanted.includes('immoscout')) {
    const filters = `price=-${maxPrice}.0${minSize ? `&livingspace=${minSize}.0-` : ''}${minPlot ? `&ground=${minPlot}.0-` : ''}&sorting=2`;
    if (place) {
      add('immoscout', `https://www.immobilienscout24.de/Suche/radius/haus-kaufen?geocoordinates=${place.lat};${place.lon};${place.km}.0&${filters}`);
    } else {
      for (const region of regions) add('immoscout', `https://www.immobilienscout24.de/Suche/de/${region.slug}/haus-kaufen?${filters}`);
    }
  }
  for (const region of regions) {
    if (wanted.includes('kleinanzeigen')) {
      for (const slug of words(search.words, 5).map(wordSlug).filter(Boolean)) {
        add('kleinanzeigen', `https://www.kleinanzeigen.de/s-haus-kaufen/${region.slug}/${slug}/k0c208l${region.kleinanzeigen}`);
      }
    }
    if (wanted.includes('immowelt')) add('immowelt', `https://www.immowelt.de/suche/kaufen/landwirtschaft/farm/${region.slug}/ad04de${region.immowelt}`);
    if (wanted.includes('zvgPortal')) add('zvgPortal', `https://www.zvg-portal.de/index.php?button=Suchen&land_abk=${region.zvg}&obj_arr=3`);
  }
  // Eigene Links nur zu Portalen, die Fredy kennt
  for (const link of (Array.isArray(search.links) ? search.links : []).slice(0, 10)) {
    const host = bareHost(link);
    const portal = host && portals.find((entry) => [entry.baseUrl, ...(entry.hosts ?? [])].some((base) => base && bareHost(/^https?:/.test(base) ? base : `https://${base}`) === host));
    if (portal) add(portal.id, link);
  }
  return {
    provider,
    blacklist: words(search.blocked, 60),
    spatialFilter: place ? circle(place) : null,
    specFilter: { maxPrice, ...(minSize ? { minSize } : {}) },
  };
}

class FredyError extends Error {
  constructor(state, message) {
    super(message);
    this.state = state;
  }
}

export function createFredyLink({ storage, url = 'http://fredy:9998', password = '', fetchImpl = fetch, retryMs = 60_000, delayMs = 1200 }) {
  const enabled = password.trim().length > 0;
  let cookie = '';
  let loginBlockedUntil = 0;
  let timer = null;
  let pending = false;
  let problem = null;
  let closed = false;
  let queue = Promise.resolve();

  const readOne = (store) => storage.listStore(store)[0] ?? null;

  async function send(method, path, body) {
    let response;
    try {
      response = await fetchImpl(url + path, {
        method,
        headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(15_000),
      });
    } catch {
      throw new FredyError('unreachable', 'Fredy ist nicht erreichbar.');
    }
    const fresh = response.headers.getSetCookie().map((entry) => entry.split(';')[0]);
    if (fresh.length) cookie = fresh.join('; ');
    const raw = await response.text();
    let data = null;
    try {
      data = raw ? JSON.parse(raw) : null;
    } catch {
      // Kein JSON, zum Beispiel eine Fehlerseite
    }
    return { ok: response.ok, status: response.status, data };
  }

  async function call(method, path, body) {
    let result = cookie ? await send(method, path, body) : { ok: false, status: 401 };
    if (result.status === 401) {
      if (Date.now() < loginBlockedUntil) throw new FredyError('login', 'Fredy nimmt das Passwort nicht an.');
      cookie = '';
      const login = await send('POST', '/api/login', { username: 'admin', password: password.trim() });
      if (!login.ok) {
        cookie = '';
        // Fredy schreibt abgelehnte Passwörter in sein Protokoll, deshalb nicht ständig neu versuchen
        loginBlockedUntil = Date.now() + LOGIN_PAUSE_MS;
        throw new FredyError('login', 'Fredy nimmt das Passwort nicht an.');
      }
      result = await send(method, path, body);
    }
    if (!result.ok) throw new FredyError('error', String(result.data?.error ?? result.data?.message ?? `Fredy meldet HTTP ${result.status}.`).slice(0, 200));
    return result.data;
  }

  const readJobs = () => call('GET', '/api/jobs');

  async function apply() {
    const search = readOne('homeSearch');
    if (!search) return;
    const channel = (await call('GET', '/api/notificationChannels')).find((entry) => entry.name === CHANNEL);
    if (!channel) throw new FredyError('setup', 'Fredy ist noch nicht mit der App verbunden.');
    const built = buildSearch(search, readOne('homeCriteria'), await call('GET', '/api/jobs/provider'));
    const jobs = await readJobs();
    const existing = jobs.find((job) => job.name === JOB_NAME);
    const active = search.active !== false && built.provider.length > 0;
    if (built.provider.length === 0) {
      // Fredy lehnt Suchen ohne Quelle ab: nur anhalten
      if (existing?.enabled) await call('PUT', `/api/jobs/${encodeURIComponent(existing.id)}/status`, { status: false });
      return;
    }
    await call('POST', '/api/jobs', {
      // Was nur in Fredy eingestellt ist (Fahrzeit-Limit, Marktziel …), bleibt erhalten
      ...existing,
      ...built,
      specFilter: { minRooms: existing?.specFilter?.minRooms, ...built.specFilter },
      jobId: existing?.id ?? null,
      name: JOB_NAME,
      enabled: active,
      dealType: 'buy',
      shareWithUsers: existing?.shared_with_user ?? [],
      notificationAdapter: [{ configuredAdapterId: channel.id }],
    });
    if (!existing) {
      for (const job of jobs.filter((entry) => entry.enabled && STARTER_JOBS.includes(entry.name))) {
        await call('PUT', `/api/jobs/${encodeURIComponent(job.id)}/status`, { status: false });
      }
    }
  }

  function schedule(ms) {
    if (!enabled || closed) return;
    pending = true;
    clearTimeout(timer);
    timer = setTimeout(() => void flush(), ms);
    timer.unref?.();
  }

  /** Läuft nie doppelt; bei Fehlern wird später erneut versucht */
  function flush() {
    clearTimeout(timer);
    queue = queue.then(async () => {
      if (!pending || closed) return;
      pending = false;
      try {
        await apply();
        problem = null;
      } catch (error) {
        problem = error;
        schedule(retryMs);
      }
    });
    return queue;
  }

  if (enabled && readOne('homeSearch')) schedule(delayMs);

  return {
    /** Nach jeder Änderung im Haushalt aufrufen */
    touched(stores) {
      if (stores.includes('homeSearch') || (stores.includes('homeCriteria') && readOne('homeSearch'))) schedule(delayMs);
    },
    async status() {
      if (!enabled) return { state: 'off' };
      if (pending) await flush();
      try {
        const job = (await readJobs()).find((entry) => entry.name === JOB_NAME);
        return {
          state: problem ? (problem.state ?? 'error') : 'ready',
          message: problem?.message,
          queries: job?.provider?.length ?? 0,
          enabled: Boolean(job?.enabled),
          running: Boolean(job?.running),
          lastRunAt: job?.lastRunAt ?? null,
          runAgainAt: job?.lastRunAt ? job.lastRunAt + RUN_PAUSE_MS : null,
        };
      } catch (error) {
        return { state: error.state ?? 'error', message: error.message };
      }
    },
    async run() {
      if (!enabled) throw Object.assign(new Error('Fredy ist nicht eingerichtet.'), { statusCode: 409 });
      if (pending) await flush();
      const job = (await readJobs()).find((entry) => entry.name === JOB_NAME);
      if (!job?.enabled) throw Object.assign(new Error('Es gibt noch keine aktive Suche.'), { statusCode: 409 });
      if (job.lastRunAt && Date.now() - job.lastRunAt < RUN_PAUSE_MS) {
        throw Object.assign(new Error('Gerade erst gesucht. Kurz warten schützt vor Sperren.'), { statusCode: 429 });
      }
      await call('POST', `/api/jobs/${encodeURIComponent(job.id)}/run`);
    },
    close() {
      closed = true;
      clearTimeout(timer);
    },
  };
}
