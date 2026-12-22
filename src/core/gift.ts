/**
 * Die App als Geschenk: Der gesamte Inhalt steckt hinter `#geschenk=` im Link.
 * Browser senden diesen Teil nicht an den Server.
 */

export interface GiftPayload {
  /** Name der beschenkten Person */
  to: string;
  from: string;
  message: string;
  /** Frühester Tag zum Öffnen (YYYY-MM-DD) oder leer */
  openFrom: string;
  /** Persönliche Zettel fürs Ideen-Glas */
  slips: string[];
}

export const GIFT_LIMITS = { name: 30, message: 600, slip: 70, slips: 3 } as const;
const HASH_KEY = 'geschenk=';
const PENDING_KEY = 'haushaltsplaner.gift.pending';
const DRAFT_KEY = 'haushaltsplaner.gift.draft';

function clean(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

/** Prüft fremde Eingaben (Link, Speicher) und kürzt auf die erlaubten Längen */
export function normalizeGift(raw: unknown): GiftPayload | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const value = raw as Record<string, unknown>;
  const to = clean(value.to, GIFT_LIMITS.name);
  if (!to) return null;
  const openFrom = clean(value.openFrom, 10);
  return {
    to,
    from: clean(value.from, GIFT_LIMITS.name),
    message: clean(value.message, GIFT_LIMITS.message),
    openFrom: /^\d{4}-\d{2}-\d{2}$/.test(openFrom) ? openFrom : '',
    slips: Array.isArray(value.slips)
      ? value.slips.map((s) => clean(s, GIFT_LIMITS.slip)).filter(Boolean).slice(0, GIFT_LIMITS.slips)
      : [],
  };
}

export function encodeGift(gift: GiftPayload): string {
  const compact = [gift.to, gift.from, gift.message, gift.openFrom, ...gift.slips];
  const bytes = new TextEncoder().encode(JSON.stringify(compact));
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeGift(encoded: string): GiftPayload | null {
  try {
    const binary = atob(encoded.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (!Array.isArray(parsed)) return null;
    const [to, from, message, openFrom, ...slips] = parsed as unknown[];
    return normalizeGift({ to, from, message, openFrom, slips });
  } catch {
    return null;
  }
}

export function buildGiftLink(gift: GiftPayload, baseUrl: string): string {
  return `${baseUrl.split('#')[0]}#${HASH_KEY}${encodeGift(gift)}`;
}

export function readGiftFromHash(hash: string): GiftPayload | null {
  const raw = hash.replace(/^#\/?/, '');
  return raw.startsWith(HASH_KEY) ? decodeGift(raw.slice(HASH_KEY.length)) : null;
}

/** Tage bis zum Öffnen, 0 = darf geöffnet werden */
export function daysUntilOpen(gift: GiftPayload, today: string): number {
  if (!gift.openFrom || gift.openFrom <= today) return 0;
  return Math.round((Date.parse(gift.openFrom) - Date.parse(today)) / 86_400_000);
}

/** Vorschlag für „Öffnen ab“: der nächste Heiligabend */
export function nextChristmasEve(today: string): string {
  const year = Number(today.slice(0, 4));
  return today <= `${year}-12-24` ? `${year}-12-24` : `${year + 1}-12-24`;
}

function readStored(key: string): GiftPayload | null {
  try {
    return normalizeGift(JSON.parse(localStorage.getItem(key) ?? 'null'));
  } catch {
    return null;
  }
}

function writeStored(key: string, gift: GiftPayload | null): void {
  try {
    if (gift) localStorage.setItem(key, JSON.stringify(gift));
    else localStorage.removeItem(key);
  } catch {
    // Ohne Speicher bleibt das Geschenk bis zum Neuladen erhalten
  }
}

/** Noch nicht ausgepacktes Geschenk auf diesem Gerät */
export const readPendingGift = () => readStored(PENDING_KEY);
export const storePendingGift = (gift: GiftPayload | null) => writeStored(PENDING_KEY, gift);

/** Entwurf der schenkenden Person */
export const readGiftDraft = () => readStored(DRAFT_KEY);
export const storeGiftDraft = (gift: GiftPayload) => writeStored(DRAFT_KEY, gift);
