import type { CSSProperties } from 'react';

const INK = 'var(--contour)';

/** Brett in echter Zentralperspektive: nahe Reihen sind breiter und höher als ferne */
const NEAR = { width: 70, y: 63 };
const FAR = { width: 53, y: 32 };
const CENTER = 56;

function boardPoint(col: number, row: number) {
  const depth = row / 8;
  const width = 1 / (1 / NEAR.width + depth * (1 / FAR.width - 1 / NEAR.width));
  const y = NEAR.y + ((width - NEAR.width) / (FAR.width - NEAR.width)) * (FAR.y - NEAR.y);
  return { x: CENTER + (col / 8 - 0.5) * width, y, scale: width / NEAR.width };
}

function quad(col: number, row: number, size = 1): string {
  const corners = [
    boardPoint(col, row), boardPoint(col + size, row), boardPoint(col + size, row + size), boardPoint(col, row + size),
  ];
  return `M${corners.map((p) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join('L')}Z`;
}

const DARK_SQUARES = Array.from({ length: 64 }, (_, i) => [i % 8, Math.floor(i / 8)])
  .filter(([col, row]) => (col + row) % 2 === 0)
  .map(([col, row]) => quad(col, row))
  .join('');

const FRAME = (() => {
  const [a, b, c, d] = [boardPoint(-0.4, -0.35), boardPoint(8.4, -0.35), boardPoint(8.4, 8.4), boardPoint(-0.4, 8.4)];
  return `M${a.x} ${a.y}L${b.x} ${b.y}L${c.x} ${c.y}L${d.x} ${d.y}Z`;
})();

/** Figuren stehen mit dem Fuß auf 0|0 */
const SHAPES = {
  pawn: 'M-3.4 0q0-2 1.7-2.8L-1-6.2a2.7 2.7 0 1 1 2 0l.7 3.4Q3.4-2 3.4 0Z',
  rook: 'M-3.9 0q0-2.2 1.5-3l.4-6-1.3-1v-3.6h1.9v1.5h1.3v-1.5h1.2v1.5h1.3v-1.5h1.9V-10l-1.3 1 .4 6q1.5.8 1.5 3Z',
  knight: 'M-3.8 0q0-2.2 1.4-3 .2-3 2-4.8l-2.7.8-1.2-2.2 3.6-3.6.5-1.7 1.6 1.4q3.2 2 2.4 6.9-.5 2-.6 3.2Q4-2 4 0Z',
  bishop: 'M-3.7 0q0-2.2 1.7-3l.8-4.2q-2.2-2.3-.4-5.2L0-15l1.6 2.6q1.8 2.9-.4 5.2l.8 4.2q1.7.8 1.7 3Z',
  king: 'M-4.2 0q0-2.4 1.7-3.2L-1.8-9l-1.7-3.6q1.5-1.7 2.9-1.5v-1.6h-1.3v-1.5h1.3v-1.5H.6v1.5h1.3v1.5H.6v1.6q1.4-.2 2.9 1.5L1.8-9l.7 5.8Q4.2-2.4 4.2 0Z',
} as const;

type Piece = { shape: keyof typeof SHAPES; col: number; row: number; dark?: boolean; hopTo?: [number, number] };

/** Von hinten nach vorn, damit nahe Figuren ferne überdecken */
const PIECES: Piece[] = [
  { shape: 'rook', col: 0, row: 7, dark: true },
  { shape: 'king', col: 4, row: 7, dark: true },
  { shape: 'rook', col: 7, row: 7, dark: true },
  { shape: 'pawn', col: 1, row: 6, dark: true },
  { shape: 'pawn', col: 6, row: 6, dark: true },
  { shape: 'bishop', col: 3, row: 5, dark: true },
  { shape: 'pawn', col: 4, row: 4, dark: true },
  { shape: 'pawn', col: 3, row: 3 },
  { shape: 'knight', col: 5, row: 2, hopTo: [6, 4] },
  { shape: 'pawn', col: 1, row: 1 },
  { shape: 'pawn', col: 7, row: 1 },
  { shape: 'rook', col: 0, row: 0 },
  { shape: 'king', col: 4, row: 0 },
];

function PieceArt({ shape, col, row, dark, hopTo }: Piece) {
  const at = boardPoint(col + 0.5, row + 0.35);
  const target = hopTo && boardPoint(hopTo[0] + 0.5, hopTo[1] + 0.35);
  return (
    <g transform={`translate(${at.x} ${at.y})`}>
      <g
        className={target ? 'room-knight' : undefined}
        style={target && ({ '--hop-x': `${target.x - at.x}px`, '--hop-y': `${target.y - at.y}px` } as CSSProperties)}
      >
        <path
          d={SHAPES[shape]}
          transform={`scale(${at.scale * 1.12})`}
          fill={dark ? 'var(--room-dark-piece)' : 'var(--room-paper)'}
          stroke={INK}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </g>
    </g>
  );
}

export function ChessTableArt() {
  return (
    <svg viewBox="0 0 112 106">
      <ellipse cx="56" cy="102" rx="50" ry="6" fill="var(--room-shadow)" />
      <g fill="var(--room-wood-dark)" stroke={INK} strokeWidth="2.2" strokeLinejoin="round">
        <path d="M27 78h7l-1 15h-5ZM78 78h7l-1 15h-5Z" />
        <path d="M13 76h11l-1 6 1 5-2 15h-6l-3-15 1-5ZM88 76h11l-1 6 1 5-3 15h-6l-2-15 1-5Z" fill="var(--room-wood)" />
        <path d="M10 73h92v9q-46 5-92 0Z" />
      </g>
      <path d="M22 24h68q3 0 4 2l13 40q1 4-3 4H8q-4 0-3-4l13-40q1-2 4-2Z" fill="var(--room-wood)" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M5 68v4q0 4 4 4h94q4 0 4-4v-4q0 2-3 2H8q-3 0-3-2Z" fill="var(--room-wood-dark)" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M16 46l4-14M12 60l2-6M96 38l3 10M99 56l2 6" stroke="var(--room-wood-dark)" strokeWidth="1.5" strokeLinecap="round" />
      <path d={FRAME} fill="var(--room-wood-dark)" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      <path d={quad(0, 0, 8)} fill="var(--room-paper)" />
      <path d={DARK_SQUARES} fill="var(--room-board)" />
      {PIECES.map((piece) => (
        <PieceArt key={`${piece.col}-${piece.row}`} {...piece} />
      ))}
      <g className="room-steam" fill="none" stroke="var(--room-steam)" strokeWidth="1.9" strokeLinecap="round">
        <path d="M11.5 47q-2-3 0-6t0-6" />
        <path d="M15.5 47q-2-3 0-6t0-6" />
      </g>
      <g stroke={INK} strokeWidth="1.8" strokeLinejoin="round">
        <path d="M9 53H7.5q-3 0-3 3t4 3" fill="none" />
        <path d="M8 51h11v8q0 4-4 4h-3q-4 0-4-4Z" fill="var(--tone-2-solid)" />
        <ellipse cx="13.5" cy="51" rx="5.5" ry="1.9" fill="var(--room-wood-dark)" />
      </g>
    </svg>
  );
}
