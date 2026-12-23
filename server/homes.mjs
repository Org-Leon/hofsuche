import crypto from 'node:crypto';

/**
 * Eingang für die Hofsuche: Fredy liefert hier neue Inserate ab (HTTP-Webhook).
 * Der Eingang hat einen eigenen Schlüssel und kann nur Höfe anlegen und Preise aktualisieren.
 * Inserate sind fremder Text: Es werden nur bekannte Felder übernommen und alles gekürzt.
 */

const LIMITS = { listings: 500, title: 200, description: 6000, address: 200, images: 12, url: 600 };

const PORTALS = [
  { source: 'ImmoScout24', key: 'immoscout', host: /(^|\.)immobilienscout24\.de$/, id: /\/expose\/(\d{5,})/ },
  { source: 'Kleinanzeigen', key: 'kleinanzeigen', host: /(^|\.)kleinanzeigen\.de$/, id: /\/(\d{8,})(?:-\d+)*\/?$/ },
  { source: 'Immowelt', key: 'immowelt', host: /(^|\.)immowelt\.de$/, id: /\/expose\/([\w-]{6,})/ },
  { source: 'ohne-makler.net', key: 'ohnemakler', host: /(^|\.)ohne-makler\.net$/, id: /\/immobilie\/(\d{4,})/ },
  { source: 'ZVG-Portal', key: 'zvg', host: /(^|\.)zvg-portal\.de$/, id: /[?&]zvg_id=(\d+)/ },
];

function text(value, max) {
  return typeof value === 'string' ? value.replaceAll('\0', '').trim().slice(0, max) : '';
}

function webUrl(value, protocols = ['https:', 'http:']) {
  if (typeof value !== 'string' || value.length > LIMITS.url) return null;
  try {
    const url = new URL(value);
    return protocols.includes(url.protocol) && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

/** Zahl oder Text wie „249.000 €“ und „183,5 m²“ */
function amount(value) {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : undefined;
  const match = typeof value === 'string' ? /\d[\d.\s\u00a0]*(?:,\d+)?/.exec(value) : null;
  if (!match) return undefined;
  const raw = match[0].replace(/[\s\u00a0]/g, '');
  const parsed = Number(raw.includes(',') || /^\d{1,3}(\.\d{3})+$/.test(raw) ? raw.replaceAll('.', '').replace(',', '.') : raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

export function readListing(raw) {
  if (typeof raw !== 'object' || raw === null) return null;
  const url = webUrl(raw.url);
  if (!url) return null;
  const portal = PORTALS.find((entry) => entry.host.test(url.hostname));
  const number = (portal?.id.exec(url.pathname) ?? portal?.id.exec(url.search))?.[1];
  const id = number
    ? `home-${portal.key}-${number}`
    : `home-${crypto.createHash('sha256').update(url.origin + url.pathname + url.search).digest('hex').slice(0, 20)}`;
  const pictures = [raw.imageUrl, ...(Array.isArray(raw.images) ? raw.images.map((image) => image?.url) : [])]
    // Ohne https blockiert der Browser die Bilder ohnehin
    .map((entry) => webUrl(entry, ['https:'])?.href)
    .filter(Boolean);
  return {
    id,
    url: url.href,
    source: portal?.source ?? url.hostname.replace(/^www\./, ''),
    title: text(raw.title, LIMITS.title) || 'Hof ohne Namen',
    description: text(raw.description, LIMITS.description),
    images: [...new Set(pictures)].slice(0, LIMITS.images),
    address: text(raw.address, LIMITS.address) || undefined,
    price: amount(raw.newPrice ?? raw.price),
    livingSpace: amount(raw.size),
  };
}

/** Bekannte Höfe behalten eure Notizen und Korrekturen; Neues ergänzt nur */
function mergeHome(existing, incoming, now) {
  if (!existing) return { ...incoming, createdAt: now, updatedAt: now };
  const merged = { ...existing };
  for (const key of ['title', 'description', 'address', 'livingSpace']) {
    if (!merged[key] && incoming[key]) merged[key] = incoming[key];
  }
  if (!merged.images?.length && incoming.images.length) merged.images = incoming.images;
  if (incoming.price && incoming.price !== existing.price) {
    merged.price = incoming.price;
    if (existing.price) merged.previousPrice = existing.price;
  }
  const changed = JSON.stringify(merged) !== JSON.stringify(existing);
  return changed ? { ...merged, updatedAt: now } : null;
}

export function receiveHomes(storage, body) {
  const entries = Array.isArray(body?.listings) ? body.listings : Array.isArray(body?.priceChanges) ? body.priceChanges : null;
  if (!entries) {
    const error = new Error('Erwartet wird eine Liste „listings“.');
    error.statusCode = 400;
    throw error;
  }
  const known = new Map(storage.listStore('homes').map((home) => [home.id, home]));
  const now = new Date().toISOString();
  const upserts = [];
  let added = 0;
  let skipped = Math.max(0, entries.length - LIMITS.listings);
  for (const raw of entries.slice(0, LIMITS.listings)) {
    const incoming = readListing(raw);
    if (!incoming) {
      skipped += 1;
      continue;
    }
    const existing = known.get(incoming.id);
    const record = mergeHome(existing, incoming, now);
    if (!record) continue;
    if (!existing) added += 1;
    known.set(record.id, record);
    upserts.push({ store: 'homes', record });
  }
  const result = upserts.length ? storage.applySyncPush({ upserts, deletes: [] }) : { serverRev: storage.getRev(), applied: 0 };
  return { added, updated: upserts.length - added, skipped, rev: result.serverRev };
}
