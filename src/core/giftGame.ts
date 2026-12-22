/**
 * Auspacken als Spiel: vier Schichten, vier Rätsel. Hier stehen nur die Regeln,
 * die Darstellung liegt in `src/components/gift/games/`.
 */

export const GIFT_LAYERS = ['knot', 'seal', 'paper', 'lock'] as const;
export type GiftLayer = (typeof GIFT_LAYERS)[number];

export type Rng = () => number;

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/* ---------- Schicht 1: Knoten entwirren ---------- */

export interface Point {
  x: number;
  y: number;
}
/** Zwei Perlen, die eine Schnur verbindet */
export type Cord = readonly [number, number];

export interface Tangle {
  /** Verknotete Ausgangslage, Koordinaten 0–1 */
  start: Point[];
  /** Eine Lage ohne Kreuzung – beweist, dass der Knoten lösbar ist, und speist die Tipps */
  solved: Point[];
  cords: Cord[];
}

/** Perlen je Runde */
export const KNOT_ROUNDS = [7, 10] as const;

const side = (a: Point, b: Point, c: Point) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

/** Kreuzen sich zwei Schnüre? Gemeinsame Perlen zählen nicht. */
export function cordsCross(points: readonly Point[], first: Cord, second: Cord): boolean {
  if (first.some((pin) => second.includes(pin))) return false;
  const [a, b, c, d] = [points[first[0]], points[first[1]], points[second[0]], points[second[1]]];
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** So nah dürfen sich zwei Perlen und eine Perle und eine fremde Schnur kommen */
const PIN_GAP = 0.075;
const CORD_GAP = 0.032;

function distanceToCord(point: Point, a: Point, b: Point): number {
  const length = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
  if (length === 0) return distance(point, a);
  const t = Math.max(0, Math.min(1, ((point.x - a.x) * (b.x - a.x) + (point.y - a.y) * (b.y - a.y)) / length));
  return distance(point, { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
}

/**
 * Zählt alles, was noch verknotet ist: gekreuzte Schnüre, aber auch Perlen, die aufeinander
 * oder auf fremden Schnüren liegen. Sonst wäre ein Haufen in der Ecke schon die Lösung.
 */
export function findKnots(points: readonly Point[], cords: readonly Cord[]): { count: number; tangled: Set<number> } {
  const tangled = new Set<number>();
  let count = 0;
  for (let i = 0; i < cords.length; i += 1) {
    for (let j = i + 1; j < cords.length; j += 1) {
      if (!cordsCross(points, cords[i], cords[j])) continue;
      count += 1;
      tangled.add(i).add(j);
    }
    for (let pin = 0; pin < points.length; pin += 1) {
      if (cords[i].includes(pin)) continue;
      if (distanceToCord(points[pin], points[cords[i][0]], points[cords[i][1]]) >= CORD_GAP) continue;
      count += 1;
      tangled.add(i);
    }
  }
  for (let a = 0; a < points.length; a += 1) {
    for (let b = a + 1; b < points.length; b += 1) {
      if (distance(points[a], points[b]) < PIN_GAP) count += 1;
    }
  }
  return { count, tangled };
}

/** Streut Perlen mit Abstand und Zufall über ein Raster */
function scatter(pins: number, rng: Rng): Point[] {
  const cols = Math.ceil(Math.sqrt(pins));
  const rows = Math.ceil(pins / cols);
  const cells = shuffle(Array.from({ length: cols * rows }, (_, i) => i), rng).slice(0, pins);
  return cells.map((cell) => ({
    x: 0.1 + (0.8 * ((cell % cols) + 0.25 + rng() * 0.5)) / cols,
    y: 0.1 + (0.8 * (Math.floor(cell / cols) + 0.25 + rng() * 0.5)) / rows,
  }));
}

/** Kurze Schnüre zuerst, solange sie nichts kreuzen: ergibt ein dichtes, aber lösbares Netz */
function weave(solved: readonly Point[], rng: Rng): Cord[] {
  const pins = solved.length;
  const candidates: Cord[] = [];
  for (let a = 0; a < pins; a += 1) for (let b = a + 1; b < pins; b += 1) candidates.push([a, b]);
  const length = ([a, b]: Cord) => distance(solved[a], solved[b]);
  candidates.sort((p, q) => length(p) - length(q));

  const cords: Cord[] = [];
  const degree = solved.map(() => 0);
  const limit = Math.round(pins * 1.6);
  const fits = (cord: Cord) =>
    !cords.some((other) => other === cord || cordsCross(solved, cord, other)) &&
    // Etwas mehr Luft als nötig, damit die Lösung nicht auf den Millimeter stimmen muss
    !solved.some((pin, i) => !cord.includes(i) && distanceToCord(pin, solved[cord[0]], solved[cord[1]]) < CORD_GAP * 1.6);
  const tie = (cord: Cord) => {
    cords.push(cord);
    degree[cord[0]] += 1;
    degree[cord[1]] += 1;
  };
  // Erst hängt jede Perle an zwei Schnüren, dann wird aufgefüllt
  for (const cord of candidates) if (cord.some((pin) => degree[pin] < 2) && fits(cord)) tie(cord);
  for (const cord of shuffle(candidates, rng)) if (cords.length < limit && fits(cord)) tie(cord);
  return degree.every((count) => count >= 2) ? cords : [];
}

export function createTangle(pins: number, rng: Rng = Math.random): Tangle {
  let solved = scatter(pins, rng);
  let cords = weave(solved, rng);
  while (cords.length === 0) {
    solved = scatter(pins, rng);
    cords = weave(solved, rng);
  }

  // Auf einem Kreis verteilt liegt nichts mehr, wie es soll. Der verworrenste von einigen Versuchen gewinnt.
  let start: Point[] = [];
  let most = -1;
  for (let attempt = 0; attempt < 14; attempt += 1) {
    const order = shuffle(solved.map((_, i) => i), rng);
    const circle: Point[] = [];
    order.forEach((pin, slot) => {
      const angle = (slot / pins) * Math.PI * 2 - Math.PI / 2;
      circle[pin] = { x: 0.5 + Math.cos(angle) * 0.41, y: 0.5 + Math.sin(angle) * 0.41 };
    });
    const { count } = findKnots(circle, cords);
    if (count > most) {
      most = count;
      start = circle;
    }
  }
  return { start, solved, cords };
}

/* ---------- Schicht 2: Wachssiegel ---------- */

export const SEAL_COUNT = 3;
export const SEAL_HITS = 4;

/** Nach jedem Treffer wird der Zeiger schneller und das Feld schmaler */
export function sealPace(seal: number, hits: number): { speed: number; width: number } {
  const step = seal * SEAL_HITS + hits;
  return { speed: 125 + step * 13, width: Math.max(30, 66 - step * 3.4) };
}

/** Winkel in Grad; `width` ist die ganze Breite des Feldes */
export function isSealHit(angle: number, target: number, width: number): boolean {
  const gap = (((angle - target) % 360) + 540) % 360 - 180;
  return Math.abs(gap) <= width / 2;
}

/** Neues Feld, nie direkt vor dem Zeiger */
export function nextSealTarget(angle: number, rng: Rng = Math.random): number {
  return (angle + 100 + rng() * 160) % 360;
}

/* ---------- Schicht 4: Schloss ---------- */

export const LOCK_SYMBOLS = ['heart', 'star', 'moon', 'house', 'tree', 'cup'] as const;
export type LockSymbol = (typeof LOCK_SYMBOLS)[number];
export const LOCK_LENGTH = 4;

export interface LockScore {
  /** Richtig und am richtigen Platz */
  exact: number;
  /** Kommt vor, aber woanders */
  present: number;
}

export function createLockCode(rng: Rng = Math.random): LockSymbol[] {
  return shuffle(LOCK_SYMBOLS, rng).slice(0, LOCK_LENGTH);
}

export function scoreLockGuess(code: readonly LockSymbol[], guess: readonly LockSymbol[]): LockScore {
  const exact = guess.filter((symbol, i) => code[i] === symbol).length;
  const shared = guess.filter((symbol) => code.includes(symbol)).length;
  return { exact, present: shared - exact };
}

/* ---------- Fortschritt ---------- */

export interface GiftProgress {
  /** Gelöste Schichten */
  solved: number;
  /** Spielzeit in Sekunden */
  seconds: number;
}

const PROGRESS_KEY = 'haushaltsplaner.gift.progress';
const NO_PROGRESS: GiftProgress = { solved: 0, seconds: 0 };

/** Der Fortschritt gilt nur für genau dieses Geschenk (`giftKey`) */
export function readGiftProgress(giftKey: string): GiftProgress {
  try {
    const raw = JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? 'null') as (GiftProgress & { giftKey: string }) | null;
    if (!raw || raw.giftKey !== giftKey || !Number.isInteger(raw.solved) || !Number.isFinite(raw.seconds)) return NO_PROGRESS;
    return { solved: Math.max(0, Math.min(GIFT_LAYERS.length, raw.solved)), seconds: Math.max(0, raw.seconds) };
  } catch {
    return NO_PROGRESS;
  }
}

export function storeGiftProgress(giftKey: string, progress: GiftProgress | null): void {
  try {
    if (progress) localStorage.setItem(PROGRESS_KEY, JSON.stringify({ giftKey, ...progress }));
    else localStorage.removeItem(PROGRESS_KEY);
  } catch {
    // Ohne Speicher beginnt das Auspacken nach dem Neuladen von vorn
  }
}

export function formatPlayTime(seconds: number): string {
  const whole = Math.round(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}
