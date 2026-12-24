import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import { createAppHandler } from './app.mjs';
import { createFredyLink } from './fredy.mjs';
import { HomeServerStorage } from './storage.mjs';

/**
 * Lädt optionale `.env`-Datei im Projektverzeichnis ohne externe Abhängigkeit.
 * Bereits gesetzte Umgebungsvariablen (z. B. aus Docker Compose) haben Vorrang.
 */
function loadDotEnv(envPath) {
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function getLocalLanIps() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const list of Object.values(nets)) {
    if (!list) continue;
    for (const info of list) {
      if (info.family === 'IPv4' && !info.internal) {
        ips.push(info.address);
      }
    }
  }
  return ips;
}

const cwd = process.cwd();
loadDotEnv(path.resolve(cwd, '.env'));

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const DATA_DIR = path.resolve(cwd, process.env.DATA_DIR || './data');
const DIST_DIR = path.resolve(cwd, process.env.DIST_DIR || './dist');
const HOUSEHOLD_TOKEN = process.env.HOUSEHOLD_TOKEN || '';
const HOFSUCHE_TOKEN = process.env.HOFSUCHE_TOKEN || '';
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';
const BACKUP_KEEP_DAYS = Math.max(1, Number(process.env.BACKUP_KEEP_DAYS || 14));

const pkgPath = path.resolve(cwd, 'package.json');
const appVersion = fs.existsSync(pkgPath)
  ? JSON.parse(fs.readFileSync(pkgPath, 'utf8')).version || '0.1.0'
  : '0.1.0';

const dbPath = path.join(DATA_DIR, 'haushalt.db');
const backupDir = path.join(DATA_DIR, 'backups');
const storage = new HomeServerStorage(dbPath);
const fredy = createFredyLink({
  storage,
  url: process.env.FREDY_URL || 'http://fredy:9998',
  password: process.env.FREDY_PASSWORT || '',
});
const app = createAppHandler({
  storage,
  distDir: DIST_DIR,
  householdToken: HOUSEHOLD_TOKEN,
  homesToken: HOFSUCHE_TOKEN,
  fredy,
  corsOrigin: CORS_ORIGIN,
  appVersion,
});

// Optionales lokales HTTPS (z. B. via mkcert in ./certs/ oder TLS_KEY_PATH/TLS_CERT_PATH)
const keyPath = process.env.TLS_KEY_PATH
  ? path.resolve(cwd, process.env.TLS_KEY_PATH)
  : path.resolve(cwd, 'certs/key.pem');
const certPath = process.env.TLS_CERT_PATH
  ? path.resolve(cwd, process.env.TLS_CERT_PATH)
  : path.resolve(cwd, 'certs/cert.pem');
const useHttps = fs.existsSync(keyPath) && fs.existsSync(certPath);

const server = useHttps
  ? https.createServer(
      { key: fs.readFileSync(keyPath), cert: fs.readFileSync(certPath) },
      (req, res) => void app.handleRequest(req, res),
    )
  : http.createServer((req, res) => void app.handleRequest(req, res));

// Automatisches tägliches JSON-Backup (beim Start + alle 24 h)
let lastBackupDay = '';
function maybeWriteDailyBackup() {
  const today = new Date().toISOString().slice(0, 10);
  if (today === lastBackupDay) return;
  try {
    const written = storage.writeDailyBackup(backupDir, BACKUP_KEEP_DAYS);
    lastBackupDay = today;
    console.log(`[Backup] Gespeichert: ${path.relative(cwd, written)}`);
  } catch (err) {
    console.error('[Backup] Fehler beim Schreiben:', err);
  }
}

const backupInterval = setInterval(maybeWriteDailyBackup, 60 * 60 * 1000);
backupInterval.unref?.();

server.listen(PORT, HOST, () => {
  const proto = useHttps ? 'https' : 'http';
  const stats = storage.getStats();
  console.log('');
  console.log(`Haushaltsplaner Home-Server v${appVersion}`);
  console.log(`  Lokal:     ${proto}://localhost:${PORT}`);
  for (const ip of getLocalLanIps()) {
    console.log(`  Heimnetz:  ${proto}://${ip}:${PORT}`);
  }
  console.log(`  Datenbank: ${dbPath} (${stats.recordCount} Einträge, Rev ${stats.rev})`);
  console.log(`  PWA-Build: ${fs.existsSync(DIST_DIR) ? DIST_DIR : 'nicht gefunden (npm run build)'}`);
  console.log(
    `  Schutz:    ${HOUSEHOLD_TOKEN ? 'HOUSEHOLD_TOKEN aktiv' : 'Offen im Heimnetz (HOUSEHOLD_TOKEN leer)'}`,
  );
  console.log('');
  maybeWriteDailyBackup();
});

function shutdown(signal) {
  console.log(`\n[Server] ${signal} empfangen — fahre sauber herunter …`);
  clearInterval(backupInterval);
  fredy.close();
  app.close();
  server.close(() => {
    storage.close();
    process.exit(0);
  });
  setTimeout(() => {
    storage.close();
    process.exit(0);
  }, 4000).unref?.();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
