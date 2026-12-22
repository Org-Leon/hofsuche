import type { LockSymbol } from '../../../core/giftGame';

const SHAPES: Record<LockSymbol, { d: string; fill: string }> = {
  heart: { d: 'M16 27C3 18 4 8 10.5 7 14 6.5 16 11 16 11s2-4.5 5.5-4C28 8 29 18 16 27Z', fill: '--room-calendar' },
  star: { d: 'M16 4l3.6 7.6 8.4 1.1-6.2 5.8 1.6 8.3L16 22.7l-7.4 4.1 1.6-8.3L4 12.7l8.4-1.1Z', fill: '--room-sun' },
  moon: { d: 'M20 4a12 12 0 1 0 8 17A11 11 0 0 1 20 4Z', fill: '--room-steel' },
  house: { d: 'M4 16L16 5l12 11h-3.5v11h-17V16ZM13.5 27v-7h5v7', fill: '--room-wood' },
  tree: { d: 'M16 3l7 9h-3l6 8h-8v7h-4v-7H6l6-8H9Z', fill: '--room-plant' },
  cup: { d: 'M6 9h17v11q0 6-6 6h-5q-6 0-6-6ZM23 12h2.5q3.5 0 3.5 4t-3.5 4H23', fill: '--room-radio' },
};

export function LockSymbolArt({ symbol }: { symbol: LockSymbol }) {
  const { d, fill } = SHAPES[symbol];
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path d={d} fill={`var(${fill})`} stroke="var(--contour)" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
}
