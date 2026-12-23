import http from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import { createAppHandler } from '../app.mjs';
import { DB_SCHEMA_VERSION, STORE_NAMES } from '../constants.mjs';
import { HomeServerStorage } from '../storage.mjs';

/**
 * Startet einen isolierten Test-HTTP-Server auf einem freien Port mit In-Memory-SQLite.
 */
async function startTestServer({ householdToken = '', homesToken = '' } = {}) {
  const storage = new HomeServerStorage(':memory:');
  const app = createAppHandler({
    storage,
    householdToken,
    homesToken,
    appVersion: '0.1.0-test',
  });
  const server = http.createServer((req, res) => void app.handleRequest(req, res));

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  const baseUrl = `http://127.0.0.1:${port}`;

  return {
    baseUrl,
    storage,
    async close() {
      app.close();
      await new Promise((resolve) => server.close(resolve));
      storage.close();
    },
  };
}

describe('Home-Server Backend (SQLite + Sync + REST)', () => {
  /** @type {Awaited<ReturnType<typeof startTestServer>> | null} */
  let active = null;

  afterEach(async () => {
    if (active) {
      await active.close();
      active = null;
    }
  });

  it('liefert /api/health und schützt API-Routen bei gesetztem HOUSEHOLD_TOKEN', async () => {
    active = await startTestServer({ householdToken: 'geheim-123' });

    const healthRes = await fetch(`${active.baseUrl}/api/health`);
    expect(healthRes.status).toBe(200);
    const health = await healthRes.json();
    expect(health.status).toBe('ok');
    expect(health.app).toBe('haushaltsplaner');
    expect(health.schemaVersion).toBe(DB_SCHEMA_VERSION);
    expect(health.authRequired).toBe(true);
    expect(health.authorized).toBe(false);
    expect(health.stores).toEqual(STORE_NAMES);

    // Ohne Token: 401
    const unauth = await fetch(`${active.baseUrl}/api/sync?since=0`);
    expect(unauth.status).toBe(401);

    // Mit falschem Token: 401
    const wrong = await fetch(`${active.baseUrl}/api/sync?since=0`, {
      headers: { Authorization: 'Bearer falsch' },
    });
    expect(wrong.status).toBe(401);

    // Mit gültigem Token: 200
    const ok = await fetch(`${active.baseUrl}/api/sync?since=0`, {
      headers: { Authorization: 'Bearer geheim-123' },
    });
    expect(ok.status).toBe(200);
    const data = await ok.json();
    expect(data.serverRev).toBe(0);
    expect(data.upserts).toEqual([]);
  });

  it('beherrscht Delta-Sync, Last-Write-Wins und Tombstone-Löschungen zwischen Geräten', async () => {
    active = await startTestServer();

    // Gerät A pusht zwei Einträge
    const push1Res = await fetch(`${active.baseUrl}/api/sync/push`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clientId: 'handy-a',
        upserts: [
          {
            store: 'shoppingItems',
            record: {
              id: 'item-1',
              name: 'Hafermilch',
              quantity: '2x',
              category: 'Kühlregal',
              checked: false,
              createdAt: '2026-12-13T10:00:00.000Z',
              updatedAt: '2026-12-13T10:00:00.000Z',
            },
          },
          {
            store: 'ideas',
            record: {
              id: 'idea-1',
              title: 'Ramen kochen',
              category: 'cook',
              weather: 'indoor',
              done: false,
              createdAt: '2026-12-13T10:01:00.000Z',
              updatedAt: '2026-12-13T10:01:00.000Z',
            },
          },
        ],
      }),
    });
    expect(push1Res.status).toBe(200);
    const push1 = await push1Res.json();
    expect(push1.applied).toBe(2);
    expect(push1.serverRev).toBe(2);

    // Gerät B holt Voll-Snapshot (since=0)
    const pullB1 = await (await fetch(`${active.baseUrl}/api/sync?since=0`)).json();
    expect(pullB1.serverRev).toBe(2);
    expect(pullB1.upserts).toHaveLength(2);
    expect(pullB1.deletes).toHaveLength(0);

    // Gerät B versucht älteren Stand zu pushen → Last-Write-Wins lehnt still ab (skipped: 1)
    const stalePush = await (
      await fetch(`${active.baseUrl}/api/sync/push`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          upserts: [
            {
              store: 'shoppingItems',
              record: {
                id: 'item-1',
                name: 'Veraltete Milch',
                quantity: '1x',
                category: 'Kühlregal',
                checked: false,
                createdAt: '2026-12-13T09:00:00.000Z',
                updatedAt: '2026-12-13T09:30:00.000Z',
              },
            },
          ],
        }),
      })
    ).json();
    expect(stalePush.applied).toBe(0);
    expect(stalePush.skipped).toBe(1);

    // Gerät A löscht item-1 (neuerer Zeitstempel)
    const delPush = await (
      await fetch(`${active.baseUrl}/api/sync/push`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deletes: [
            {
              store: 'shoppingItems',
              id: 'item-1',
              updatedAt: '2026-12-13T10:05:00.000Z',
            },
          ],
        }),
      })
    ).json();
    expect(delPush.applied).toBe(1);
    expect(delPush.serverRev).toBe(3);

    // Gerät B holt Delta seit Rev 2 → bekommt genau den Tombstone für item-1
    const pullB2 = await (await fetch(`${active.baseUrl}/api/sync?since=2`)).json();
    expect(pullB2.serverRev).toBe(3);
    expect(pullB2.upserts).toHaveLength(0);
    expect(pullB2.deletes).toHaveLength(1);
    expect(pullB2.deletes[0].id).toBe('item-1');
  });

  it('unterstützt Store-CRUD und Backup-Export/Import (kompatibel zur PWA)', async () => {
    active = await startTestServer();

    // Ungültiger Store → 404
    const badStore = await fetch(`${active.baseUrl}/api/stores/nichtVorhanden`);
    expect(badStore.status).toBe(404);

    // Einzelnen Eintrag per PUT anlegen (wie Home Assistant / Kurzbefehl)
    const putRes = await fetch(`${active.baseUrl}/api/stores/shoppingItems/ha-1`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Bio-Äpfel',
        quantity: '1 kg',
        category: 'Obst & Gemüse',
        checked: false,
        bio: true,
      }),
    });
    expect(putRes.status).toBe(200);

    const listRes = await (await fetch(`${active.baseUrl}/api/stores/shoppingItems`)).json();
    expect(listRes.items).toHaveLength(1);
    expect(listRes.items[0].name).toBe('Bio-Äpfel');

    // Backup exportieren & im replace-Modus neu importieren
    const backup = await (await fetch(`${active.baseUrl}/api/backup`)).json();
    expect(backup.app).toBe('haushaltsplaner');
    expect(backup.stores.shoppingItems).toHaveLength(1);

    backup.stores.tasks = [
      {
        id: 't-1',
        title: 'Altglas wegbringen',
        area: 'Küche',
        frequency: 'weekly',
        dueDate: '',
        done: false,
        createdAt: '2026-12-13T11:00:00.000Z',
        updatedAt: '2026-12-13T11:00:00.000Z',
      },
    ];
    const importRes = await (
      await fetch(`${active.baseUrl}/api/backup?mode=replace`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(backup),
      })
    ).json();
    expect(importRes.importedCount).toBe(2);

    const tasksList = await (await fetch(`${active.baseUrl}/api/stores/tasks`)).json();
    expect(tasksList.items).toHaveLength(1);
    expect(tasksList.items[0].title).toBe('Altglas wegbringen');
  });

  describe('Eingang der Hofsuche', () => {
    const post = (token, body) =>
      fetch(`${active.baseUrl}/api/homes/inbox`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(body),
      });
    const listing = {
      url: 'https://www.kleinanzeigen.de/s-anzeige/hof/3478186960-208-26604', title: 'Vierseitenhof',
      price: '249.999 €', size: '183 m²', description: 'Grundstück 8.000 m²', address: '14913 Beispiel',
      imageUrl: 'https://bilder.example/1.jpg', images: [{ url: 'https://bilder.example/1.jpg' }, { url: 'http://unsicher.example/2.jpg' }],
    };

    it('ist ohne Schlüssel abgeschaltet und trennt die Rechte', async () => {
      active = await startTestServer({ householdToken: 'haushalt' });
      expect((await post('haushalt', { listings: [] })).status).toBe(404);
      await active.close();
      active = await startTestServer({ householdToken: 'haushalt', homesToken: 'nur-hoefe' });
      expect((await post('', { listings: [] })).status).toBe(401);
      expect((await post('haushalt', { listings: [] })).status).toBe(401);
      expect((await post('nur-hoefe', { listings: [] })).status).toBe(200);
      // Der Schlüssel der Hofsuche öffnet sonst nichts
      const other = await fetch(`${active.baseUrl}/api/sync?since=0`, { headers: { Authorization: 'Bearer nur-hoefe' } });
      expect(other.status).toBe(401);
    });

    it('übernimmt Inserate, erkennt Doppelte und bewahrt eure Notizen', async () => {
      active = await startTestServer({ homesToken: 'x' });
      expect(await (await post('x', { listings: [listing, { ...listing, url: `${listing.url}?ref=mail` }] })).json()).toMatchObject({ added: 1, skipped: 0 });
      const [home] = active.storage.listStore('homes');
      expect(home).toMatchObject({ id: 'home-kleinanzeigen-3478186960', source: 'Kleinanzeigen', price: 249999, livingSpace: 183, images: ['https://bilder.example/1.jpg'] });

      const later = new Date(Date.now() + 1000).toISOString();
      active.storage.upsertRecord('homes', { ...home, note: 'Dach ansehen', facts: { train: 2 }, updatedAt: later });
      await new Promise((resolve) => setTimeout(resolve, 1100));
      const change = await (await post('x', { event: 'priceChange', priceChanges: [{ ...listing, newPrice: 229000 }] })).json();
      expect(change).toMatchObject({ added: 0, updated: 1 });
      expect(active.storage.listStore('homes')[0]).toMatchObject({ price: 229000, previousPrice: 249999, note: 'Dach ansehen', facts: { train: 2 } });
    });

    it('weist Unbrauchbares ab', async () => {
      active = await startTestServer({ homesToken: 'x' });
      const bad = { listings: [{ url: 'javascript:alert(1)' }, { title: 'ohne Adresse' }, null, { url: 'https://hof.example/1', title: 'x'.repeat(900), extra: 'weg' }] };
      expect(await (await post('x', bad)).json()).toMatchObject({ added: 1, skipped: 3 });
      const [home] = active.storage.listStore('homes');
      expect(home.title).toHaveLength(200);
      expect(home).not.toHaveProperty('extra');
      expect((await post('x', { nix: true })).status).toBe(400);
    });
  });
});
