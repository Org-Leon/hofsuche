import { describe, expect, it } from 'vitest';
import {
  createLockCode,
  createTangle,
  findKnots,
  formatPlayTime,
  isSealHit,
  KNOT_ROUNDS,
  LOCK_LENGTH,
  nextSealTarget,
  SEAL_COUNT,
  SEAL_HITS,
  scoreLockGuess,
  sealPace,
  shuffle,
} from '../giftGame';
import { parseTune, tuneForScene } from '../roomTune';

/** Wiederholbarer Zufall */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

describe('Knoten', () => {
  it('ist immer verworren und immer lösbar', () => {
    for (let seed = 1; seed <= 200; seed += 1) {
      for (const pins of KNOT_ROUNDS) {
        const tangle = createTangle(pins, seeded(seed));
        expect(findKnots(tangle.solved, tangle.cords).count).toBe(0);
        expect(findKnots(tangle.start, tangle.cords).count).toBeGreaterThanOrEqual(pins === 7 ? 4 : 10);
        // Jede Perle hängt an mindestens zwei Schnüren und liegt im Feld
        for (let pin = 0; pin < pins; pin += 1) {
          expect(tangle.cords.filter((cord) => cord.includes(pin)).length).toBeGreaterThanOrEqual(2);
          expect(tangle.solved[pin].x).toBeGreaterThan(0.05);
          expect(tangle.solved[pin].y).toBeLessThan(0.95);
        }
      }
    }
  });

  it('zählt gemeinsame Perlen nicht als Kreuzung', () => {
    const square = [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 1, y: 0 }, { x: 0, y: 1 }];
    expect(findKnots(square, [[0, 1], [2, 3]]).count).toBe(1);
    expect(findKnots(square, [[0, 1], [1, 2]]).count).toBe(0);
  });

  it('lässt sich nicht durch einen Haufen austricksen', () => {
    const { cords } = createTangle(10, seeded(3));
    const heap = Array.from({ length: 10 }, () => ({ x: 0.1, y: 0.1 }));
    const line = Array.from({ length: 10 }, (_, i) => ({ x: 0.05 + i * 0.1, y: 0.5 }));
    expect(findKnots(heap, cords).count).toBeGreaterThan(0);
    expect(findKnots(line, cords).count).toBeGreaterThan(0);
  });
});

describe('Siegel', () => {
  it('trifft auch über 0 Grad hinweg', () => {
    expect(isSealHit(355, 5, 30)).toBe(true);
    expect(isSealHit(5, 355, 30)).toBe(true);
    expect(isSealHit(40, 5, 30)).toBe(false);
    expect(isSealHit(-350, 10, 10)).toBe(true);
  });

  it('wird schwerer, bleibt aber treffbar', () => {
    const first = sealPace(0, 0);
    const last = sealPace(SEAL_COUNT - 1, SEAL_HITS - 1);
    expect(last.speed).toBeGreaterThan(first.speed);
    expect(last.width).toBeLessThan(first.width);
    // Das Feld ist auch am Ende länger als eine Zehntelsekunde offen
    expect(last.width / last.speed).toBeGreaterThan(0.1);
  });

  it('legt das nächste Feld nie unter den Zeiger', () => {
    for (let i = 0; i < 50; i += 1) expect(isSealHit(200, nextSealTarget(200), 66)).toBe(false);
  });
});

describe('Schloss', () => {
  it('bewertet Treffer und falsche Plätze getrennt', () => {
    expect(scoreLockGuess(['heart', 'star', 'moon', 'house'], ['heart', 'moon', 'star', 'cup'])).toEqual({ exact: 1, present: 2 });
    expect(scoreLockGuess(['heart', 'star', 'moon', 'house'], ['heart', 'star', 'moon', 'house'])).toEqual({ exact: 4, present: 0 });
  });

  it('würfelt vier verschiedene Zeichen', () => {
    expect(new Set(createLockCode()).size).toBe(LOCK_LENGTH);
  });
});

it('mischt, ohne etwas zu verlieren', () => {
  expect(shuffle([1, 2, 3, 4, 5]).sort()).toEqual([1, 2, 3, 4, 5]);
});

it('zeigt die Spielzeit in Minuten', () => {
  expect(formatPlayTime(5)).toBe('0:05');
  expect(formatPlayTime(312.4)).toBe('5:12');
  expect(formatPlayTime(59.8)).toBe('1:00');
});

describe('Radio', () => {
  it('rechnet Noten in Frequenzen um', () => {
    expect(parseTune('A4 1')[0]).toEqual({ frequency: 440, beats: 1 });
    expect(Math.round(parseTune('C5 .5')[0].frequency)).toBe(523);
  });

  it('hat für jede Szene eine vollständige Melodie', () => {
    for (const scene of ['sunny', 'rain', 'autumn', 'christmas', 'birthday'] as const) {
      const notes = tuneForScene(scene);
      expect(notes.length).toBeGreaterThan(10);
      expect(notes.every((n) => Number.isFinite(n.frequency) && n.beats > 0)).toBe(true);
    }
  });
});
