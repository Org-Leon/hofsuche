import { afterEach, describe, expect, it } from 'vitest';
import { buildSearch, createFredyLink, JOB_NAME } from '../fredy.mjs';
import { HomeServerStorage } from '../storage.mjs';

const PORTALS = [
  { id: 'immoscout', name: 'ImmoScout', baseUrl: 'https://www.immobilienscout24.de/' },
  { id: 'kleinanzeigen', name: 'Kleinanzeigen', baseUrl: 'https://www.kleinanzeigen.de/' },
  { id: 'immowelt', name: 'Immowelt', baseUrl: 'https://www.immowelt.de/', hosts: ['immowelt.de', 'immowelt.at'] },
  { id: 'zvgPortal', name: 'ZVG', baseUrl: 'https://www.zvg-portal.de/' },
  { id: 'ohneMakler', name: 'ohne-makler', baseUrl: 'https://www.ohne-makler.net/' },
];
const search = (patch = {}) => ({
  id: 'suche', createdAt: '2026-12-24T00:00:00Z', updatedAt: '2026-12-24T00:00:00Z', active: true, regions: ['bb', 'th'], place: null,
  maxPrice: 300000, portals: ['immoscout', 'kleinanzeigen', 'immowelt', 'zvgPortal'], words: ['Resthof', 'Alter Gasthof'], blocked: ['Reihenhaus'], links: [], ...patch,
});
const urls = (built, id) => built.provider.filter((entry) => entry.id === id).map((entry) => entry.url);

describe('Suche für Fredy', () => {
  it('baut je Region und Portal eine Abfrage mit den gemeinsamen Grenzen', () => {
    const built = buildSearch(search(), { minPlot: 5000, minLivingSpace: 100 }, PORTALS);
    expect(urls(built, 'immoscout')[1]).toBe('https://www.immobilienscout24.de/Suche/de/thueringen/haus-kaufen?price=-300000.0&livingspace=100.0-&ground=5000.0-&sorting=2');
    expect(urls(built, 'kleinanzeigen')).toHaveLength(4);
    expect(urls(built, 'kleinanzeigen')[1]).toBe('https://www.kleinanzeigen.de/s-haus-kaufen/brandenburg/alter-gasthof/k0c208l7711');
    expect(urls(built, 'immowelt')[1]).toContain('/thueringen/ad04de16');
    expect(built).toMatchObject({ blacklist: ['Reihenhaus'], specFilter: { maxPrice: 300000, minSize: 100 }, spatialFilter: null });
  });

  it('nutzt beim Umkreis eine einzige ImmoScout-Suche und ein Gebiet für den Rest', () => {
    const built = buildSearch(search({ place: { name: 'Kyritz', lat: 52.94, lon: 12.4, km: 30 } }), null, PORTALS);
    expect(urls(built, 'immoscout')).toEqual([expect.stringContaining('/Suche/radius/haus-kaufen?geocoordinates=52.94;12.4;30.0&price=-300000.0&livingspace=120.0-&ground=3000.0-')]);
    const ring = built.spatialFilter.features[0].geometry.coordinates[0];
    expect(ring[0]).toEqual(ring.at(-1));
    expect(Math.max(...ring.map(([, lat]) => lat)) - 52.94).toBeCloseTo(30 / 111.32, 3);
  });

  it('lässt eigene Links nur zu bekannten Portalen zu', () => {
    const links = ['https://www.ohne-makler.net/immobilien/haus-kaufen/', 'http://192.168.178.1/admin', 'https://immowelt.de.evil.example/x', 'file:///etc/passwd', 'kaputt'];
    const built = buildSearch(search({ portals: [], links }), null, PORTALS);
    expect(built.provider).toEqual([{ id: 'ohneMakler', name: 'ohne-makler', url: links[0] }]);
  });
});

/** Nachgestelltes Fredy mit Anmeldung, Suchen und einem Kanal */
function fakeFredy({ password = 'geheim-geheim', channels = [{ id: 'kanal', name: 'Haushaltsplaner' }] } = {}) {
  const state = { down: false, logins: 0, saves: 0, runs: 0, jobs: [{ id: 'alt', name: 'Höfe Sachsen', enabled: true }, { id: 'eigen', name: 'Meine Suche', enabled: true }] };
  const answer = (status, data, headers = {}) => new Response(data === undefined ? null : JSON.stringify(data), { status, headers });
  state.fetch = async (target, { method, headers, body }) => {
    if (state.down) throw new TypeError('weg');
    const path = new URL(target).pathname;
    const data = body ? JSON.parse(body) : null;
    if (path === '/api/login') {
      state.logins += 1;
      return data.password === password ? answer(200, {}, { 'set-cookie': 'sitzung=1; Path=/' }) : answer(401, {});
    }
    if (headers.Cookie !== 'sitzung=1') return answer(401, {});
    if (path === '/api/notificationChannels') return answer(200, channels);
    if (path === '/api/jobs/provider') return answer(200, PORTALS);
    if (path === '/api/jobs' && method === 'GET') return answer(200, state.jobs);
    if (path === '/api/jobs') {
      state.saves += 1;
      const known = state.jobs.find((job) => job.id === data.jobId);
      if (known) Object.assign(known, data);
      else state.jobs.push({ ...data, id: 'neu' });
      return answer(200, {});
    }
    const [, id, action] = /^\/api\/jobs\/([^/]+)\/(\w+)$/.exec(path);
    const job = state.jobs.find((entry) => entry.id === id);
    if (action === 'status') job.enabled = data.status;
    if (action === 'run') {
      state.runs += 1;
      job.lastRunAt = Date.now();
    }
    return answer(200, {});
  };
  return state;
}

describe('Verbindung zu Fredy', () => {
  let link;
  let storage;
  const connect = (fredy, password = 'geheim-geheim') => {
    storage = new HomeServerStorage(':memory:');
    link = createFredyLink({ storage, url: 'http://fredy:9998', password, fetchImpl: fredy.fetch, delayMs: 5, retryMs: 20 });
  };
  const save = (patch) => {
    storage.upsertRecord('homeSearch', search(patch));
    link.touched(['homeSearch']);
  };
  afterEach(() => {
    link?.close();
    storage?.close();
  });

  it('übernimmt die Suche, löst nur die Startsuchen ab und behält Fredys eigene Filter', async () => {
    const fredy = fakeFredy();
    connect(fredy);
    save();
    expect(await link.status()).toMatchObject({ state: 'ready', enabled: true, queries: 10 });
    expect(fredy.jobs.map((job) => [job.name, job.enabled])).toEqual([['Höfe Sachsen', false], ['Meine Suche', true], [JOB_NAME, true]]);

    Object.assign(fredy.jobs[2], { commuteFilter: { minutes: 60 } });
    save({ maxPrice: 200000, updatedAt: '2026-12-24T01:00:00Z' });
    await link.status();
    expect(fredy.jobs).toHaveLength(3);
    expect(fredy.jobs[2]).toMatchObject({ commuteFilter: { minutes: 60 }, specFilter: { maxPrice: 200000 } });
    expect(fredy.logins).toBe(1);

    save({ active: false, updatedAt: '2026-12-24T02:00:00Z' });
    expect(await link.status()).toMatchObject({ enabled: false });
    await expect(link.run()).rejects.toThrow('keine aktive Suche');
  });

  it('sucht auf Wunsch sofort, aber nicht zweimal hintereinander', async () => {
    const fredy = fakeFredy();
    connect(fredy);
    save();
    await link.run();
    await expect(link.run()).rejects.toMatchObject({ statusCode: 429 });
    expect(fredy.runs).toBe(1);
  });

  it('holt die Übergabe nach, wenn Fredy später startet', async () => {
    const fredy = fakeFredy();
    fredy.down = true;
    connect(fredy);
    save();
    expect(await link.status()).toMatchObject({ state: 'unreachable' });
    fredy.down = false;
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(fredy.jobs.some((job) => job.name === JOB_NAME)).toBe(true);
    expect(await link.status()).toMatchObject({ state: 'ready' });
  });

  it('versucht ein falsches Passwort nicht ständig und meldet fehlende Einrichtung', async () => {
    const wrong = fakeFredy();
    connect(wrong, 'falsch-falsch');
    save();
    await link.status();
    expect(await link.status()).toMatchObject({ state: 'login' });
    expect(wrong.logins).toBe(1);
    link.close();

    connect(fakeFredy({ channels: [] }));
    save();
    expect(await link.status()).toMatchObject({ state: 'setup' });
    link.close();

    connect(fakeFredy(), '');
    expect(await link.status()).toEqual({ state: 'off' });
  });
});
