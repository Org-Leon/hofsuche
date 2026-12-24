/**
 * Zentrale Konstanten für das Haushaltsplaner Home-Server-Backend.
 * STORE_NAMES und DB_SCHEMA_VERSION entsprechen exakt `src/core/types.ts` und `src/core/db.ts`.
 */

export const DB_SCHEMA_VERSION = 11;

export const STORE_NAMES = Object.freeze([
  'transactions',
  'shoppingItems',
  'tasks',
  'members',
  'responsibilities',
  'calendarEvents',
  'budgets',
  'chessGames',
  'notifications',
  'ideas',
  'notes',
  'doneLog',
  'checkins',
  'homes',
  'homeVotes',
  'homeCriteria',
  'homeSearch',
]);

export const STORE_NAME_SET = new Set(STORE_NAMES);

export const MIME_TYPES = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
});

export function isValidStoreName(value) {
  return typeof value === 'string' && STORE_NAME_SET.has(value);
}
