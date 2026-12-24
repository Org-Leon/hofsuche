import fs from 'node:fs';
import path from 'node:path';
import { createAuthGuard } from './auth.mjs';
import { MIME_TYPES, STORE_NAMES, isValidStoreName } from './constants.mjs';
import { receiveHomes } from './homes.mjs';
import { createSseHub } from './sse.mjs';

const MAX_BODY_BYTES = 10 * 1024 * 1024; // 10 MB (großzügig für komplette JSON-Backups)

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  });
  res.end(body);
}

async function readJsonBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_BODY_BYTES) {
      const err = new Error('Anfrage ist zu groß (max. 10 MB).');
      err.statusCode = 413;
      throw err;
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error('Ungültiges JSON im Request-Body.');
    err.statusCode = 400;
    throw err;
  }
}

function getCorsHeaders(req, corsOrigin) {
  if (!corsOrigin) return {};
  const origin = req.headers.origin;
  if (corsOrigin === '*') {
    return {
      'Access-Control-Allow-Origin': origin || '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      Vary: 'Origin',
    };
  }
  const allowed = corsOrigin
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (origin && allowed.includes(origin)) {
    return {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      Vary: 'Origin',
    };
  }
  return {};
}

function serveStaticFile(res, filePath, { noCache = false } = {}) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const cacheControl = noCache
    ? 'no-cache, no-store, must-revalidate'
    : filePath.includes(`${path.sep}assets${path.sep}`)
      ? 'public, max-age=31536000, immutable'
      : 'public, max-age=3600';

  const stat = fs.statSync(filePath);
  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': stat.size,
    'Cache-Control': cacheControl,
    'X-Content-Type-Options': 'nosniff',
  });
  fs.createReadStream(filePath).pipe(res);
}

/**
 * Erzeugt den kompletten HTTP-Request-Handler für das Haushaltsplaner Home-Server-Backend:
 * - `/api/health` (öffentlich für Docker/Monitoring)
 * - `/api/homes/inbox` (Eingang der Hofsuche mit eigenem Schlüssel)
 * - `/api/homes/search` (Stand der Haussuche, `/run` sucht sofort)
 * - `/api/events` (SSE Echtzeit-Push)
 * - `/api/sync` & `/api/sync/push` (Offline-first Delta-Sync mit Tombstones & LWW)
 * - `/api/stores/:store` & `/api/stores/:store/:id` (REST-CRUD, z. B. auch für Home Assistant)
 * - `/api/backup` (JSON-Export & Import)
 * - Statische Auslieferung der gebauten PWA (`dist/`) inkl. SPA-Fallback
 */
export function createAppHandler({
  storage,
  distDir = '',
  householdToken = '',
  homesToken = '',
  /** Verbindung zu Fredy (`createFredyLink`) oder null */
  fredy = null,
  corsOrigin = '*',
  appVersion = '0.1.0',
} = {}) {
  const startedAt = Date.now();
  const auth = createAuthGuard(householdToken);
  const homesAuth = createAuthGuard(homesToken);
  const sse = createSseHub();
  const resolvedDist = distDir ? path.resolve(distDir) : '';

  async function handleRequest(req, res) {
    const method = (req.method || 'GET').toUpperCase();
    const host = req.headers.host || 'localhost';
    const url = new URL(req.url || '/', `http://${host}`);
    const pathname = decodeURIComponent(url.pathname);
    const corsHeaders = getCorsHeaders(req, corsOrigin);

    // CORS Preflight
    if (method === 'OPTIONS') {
      res.writeHead(204, corsHeaders);
      res.end();
      return;
    }

    // -----------------------------------------------------------------------
    // API-ROUTEN (/api/*)
    // -----------------------------------------------------------------------
    if (pathname.startsWith('/api/')) {
      // 1) Öffentlicher Health-Check (Docker / Uptime-Kuma / Verbindungsprüfung)
      if (pathname === '/api/health' && method === 'GET') {
        const stats = storage.getStats();
        sendJson(
          res,
          200,
          {
            status: 'ok',
            app: 'haushaltsplaner',
            version: appVersion,
            schemaVersion: stats.schemaVersion,
            rev: stats.rev,
            recordCount: stats.recordCount,
            authRequired: auth.enabled,
            authorized: auth.isAuthorized(req, url),
            sseClients: sse.clientCount,
            uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
            stores: STORE_NAMES,
          },
          corsHeaders,
        );
        return;
      }

      // Eingang der Hofsuche: eigener Schlüssel nur für diese Route, ohne Schlüssel abgeschaltet
      if (pathname === '/api/homes/inbox') {
        if (!homesAuth.enabled) {
          sendJson(res, 404, { error: 'Hofsuche-Eingang ist nicht eingerichtet (HOFSUCHE_TOKEN fehlt).' });
          return;
        }
        if (method !== 'POST') {
          sendJson(res, 405, { error: 'HTTP-Methode nicht erlaubt.' });
          return;
        }
        if (!homesAuth.isAuthorized(req, url)) {
          sendJson(res, 401, { error: 'Nicht autorisiert.' });
          return;
        }
        try {
          const result = receiveHomes(storage, await readJsonBody(req));
          if (result.added + result.updated > 0) sse.broadcast('sync', { rev: result.rev, stores: ['homes'] });
          sendJson(res, 200, result);
        } catch (err) {
          sendJson(res, err?.statusCode ?? 400, { error: err instanceof Error ? err.message : 'Ungültige Anfrage' });
        }
        return;
      }

      // Alle weiteren API-Routen prüfen optionales HOUSEHOLD_TOKEN
      if (!auth.isAuthorized(req, url)) {
        sendJson(
          res,
          401,
          {
            error: 'Nicht autorisiert. Bitte gültiges Haushalts-Token (Bearer) senden.',
          },
          { ...corsHeaders, 'WWW-Authenticate': 'Bearer realm="Haushaltsplaner"' },
        );
        return;
      }

      try {
        // 2) Echtzeit-Event-Stream (Server-Sent Events)
        if (pathname === '/api/events' && method === 'GET') {
          for (const [k, v] of Object.entries(corsHeaders)) {
            res.setHeader(k, v);
          }
          sse.addClient(req, res, {
            rev: storage.getRev(),
            connectedAt: new Date().toISOString(),
          });
          return;
        }

        // 3) Delta-Sync Pull: GET /api/sync?since=<rev>
        if (pathname === '/api/sync' && method === 'GET') {
          const since = Number(url.searchParams.get('since') ?? '0');
          const delta = storage.getChangesSince(since);
          sendJson(res, 200, delta, corsHeaders);
          return;
        }

        // 4) Delta-Sync Push: POST /api/sync/push
        if (pathname === '/api/sync/push' && method === 'POST') {
          const body = await readJsonBody(req);
          const result = storage.applySyncPush({
            upserts: Array.isArray(body.upserts) ? body.upserts : [],
            deletes: Array.isArray(body.deletes) ? body.deletes : [],
          });
          if (result.applied > 0) {
            fredy?.touched(result.touchedStores);
            sse.broadcast('sync', {
              rev: result.serverRev,
              stores: result.touchedStores,
              clientId: typeof body.clientId === 'string' ? body.clientId : null,
            });
          }
          sendJson(res, 200, result, corsHeaders);
          return;
        }

        // 5) Backup Export & Import: GET / POST /api/backup
        if (pathname === '/api/backup' && method === 'GET') {
          const backup = storage.exportBackup();
          sendJson(res, 200, backup, corsHeaders);
          return;
        }

        if (pathname === '/api/backup' && method === 'POST') {
          const body = await readJsonBody(req);
          const mode = url.searchParams.get('mode') === 'merge' ? 'merge' : 'replace';
          const result = storage.importBackup(body, mode);
          fredy?.touched([...STORE_NAMES]);
          sse.broadcast('sync', {
            rev: result.serverRev,
            stores: [...STORE_NAMES],
            reason: 'backup-import',
          });
          sendJson(res, 200, result, corsHeaders);
          return;
        }

        // Haussuche: Stand abfragen und sofort suchen. Die Einstellungen selbst kommen über den Sync.
        if (pathname === '/api/homes/search' && method === 'GET') {
          sendJson(res, 200, fredy ? await fredy.status() : { state: 'off' }, corsHeaders);
          return;
        }

        if (pathname === '/api/homes/search/run' && method === 'POST') {
          if (!fredy) {
            sendJson(res, 409, { error: 'Fredy ist nicht eingerichtet.' }, corsHeaders);
            return;
          }
          await fredy.run();
          sendJson(res, 202, { started: true }, corsHeaders);
          return;
        }

        // 6) Store-CRUD: /api/stores/:store und /api/stores/:store/:id
        const storeMatch = pathname.match(/^\/api\/stores\/([^/]+)(?:\/([^/]+))?$/);
        if (storeMatch) {
          const store = storeMatch[1];
          const id = storeMatch[2];

          if (!isValidStoreName(store)) {
            sendJson(res, 404, { error: `Unbekannter Store: ${store}` }, corsHeaders);
            return;
          }

          if (!id && method === 'GET') {
            sendJson(
              res,
              200,
              {
                store,
                rev: storage.getRev(),
                items: storage.listStore(store),
              },
              corsHeaders,
            );
            return;
          }

          if (id && method === 'PUT') {
            const body = await readJsonBody(req);
            const resUpsert = storage.upsertRecord(store, { ...body, id });
            if (resUpsert.applied) {
              fredy?.touched([store]);
              sse.broadcast('sync', { rev: resUpsert.rev, stores: [store] });
            }
            sendJson(res, 200, resUpsert, corsHeaders);
            return;
          }

          if (id && method === 'DELETE') {
            const updatedAt = url.searchParams.get('updatedAt') || new Date().toISOString();
            const resDel = storage.deleteRecord(store, id, updatedAt);
            if (resDel.applied) {
              fredy?.touched([store]);
              sse.broadcast('sync', { rev: resDel.rev, stores: [store] });
            }
            sendJson(res, 200, resDel, corsHeaders);
            return;
          }

          sendJson(res, 405, { error: 'HTTP-Methode nicht erlaubt.' }, corsHeaders);
          return;
        }

        sendJson(res, 404, { error: `API-Endpunkt nicht gefunden: ${pathname}` }, corsHeaders);
      } catch (err) {
        const statusCode =
          err && typeof err === 'object' && 'statusCode' in err && typeof err.statusCode === 'number'
            ? err.statusCode
            : 400;
        sendJson(
          res,
          statusCode,
          { error: err instanceof Error ? err.message : 'Interner Serverfehler' },
          corsHeaders,
        );
      }
      return;
    }

    // -----------------------------------------------------------------------
    // STATISCHE PWA-AUSLIEFERUNG AUS dist/ (inkl. SPA-Fallback)
    // -----------------------------------------------------------------------
    if (method !== 'GET' && method !== 'HEAD') {
      sendJson(res, 405, { error: 'Nur GET/HEAD für statische Dateien erlaubt.' }, corsHeaders);
      return;
    }

    if (!resolvedDist || !fs.existsSync(resolvedDist)) {
      sendJson(
        res,
        503,
        {
          error: 'Frontend-Build (dist/) fehlt. Bitte zuerst `npm run build` ausführen.',
        },
        corsHeaders,
      );
      return;
    }

    const relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const candidate = path.resolve(resolvedDist, relPath);

    // Path-Traversal-Schutz
    if (!candidate.startsWith(resolvedDist + path.sep) && candidate !== resolvedDist) {
      sendJson(res, 403, { error: 'Zugriff verweigert.' });
      return;
    }

    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      const noCache =
        relPath === 'index.html' ||
        relPath === 'sw.js' ||
        relPath === 'manifest.webmanifest' ||
        relPath.startsWith('workbox-');
      serveStaticFile(res, candidate, { noCache });
      return;
    }

    // SPA-Fallback für Client-Routing (nur wenn kein konkreter Datei-Asset-Pfad)
    const indexHtml = path.join(resolvedDist, 'index.html');
    if (fs.existsSync(indexHtml)) {
      serveStaticFile(res, indexHtml, { noCache: true });
      return;
    }

    sendJson(res, 404, { error: 'Datei nicht gefunden.' });
  }

  return {
    handleRequest,
    close() {
      sse.closeAll();
    },
  };
}
