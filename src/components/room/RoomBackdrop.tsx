import type { ResolvedSkyScene } from '../../core/skyScene';
import { ROOM_FLOOR_Y, ROOM_HEIGHT, ROOM_WIDTH } from './roomMeta';

const INK = 'var(--contour)';
const RUG = { x: 180, y: 326, rx: 110, ry: 37 };

/** Dielen laufen auf einen Fluchtpunkt über der Wand zu */
const plankX = (index: number, y: number) => {
  const depth = (y - ROOM_FLOOR_Y) / (ROOM_HEIGHT - ROOM_FLOOR_Y);
  return ROOM_WIDTH / 2 + (index - 4) * (46 + 24 * depth);
};
const PLANKS = Array.from({ length: 9 }, (_, i) => `M${plankX(i, ROOM_FLOOR_Y)} ${ROOM_FLOOR_Y}L${plankX(i, ROOM_HEIGHT)} ${ROOM_HEIGHT}`).join('');
const JOINTS = [
  [0, 300], [1, 268], [2, 350], [3, 262], [4, 372], [5, 276], [6, 356], [7, 270], [7, 340], [0, 362], [1, 338],
].map(([i, y]) => `M${plankX(i, y)} ${y}H${plankX(i + 1, y)}`).join('');

const FRINGE = Array.from({ length: 56 }, (_, i) => {
  const angle = (i / 56) * Math.PI * 2;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return `M${RUG.x + cos * RUG.rx} ${RUG.y + sin * RUG.ry}l${cos * 6} ${sin * 4.5}`;
}).join('');

const SPRIGS = Array.from({ length: 10 }, (_, col) =>
  Array.from({ length: 6 }, (__, row) => ({ x: col * 40, y: 22 + row * 40 + (col % 2) * 20 })),
).flat();

const SWAGS = [0, 72, 144, 216, 288];

/** Wand, Boden, Regal und Teppich – die leere Bühne für die Gegenstände */
export function RoomBackdrop({ scene }: { scene: ResolvedSkyScene }) {
  const bulbs = ['--room-calendar', '--room-sun', '--tone-1-solid'];
  return (
    <svg className="room-backdrop" viewBox={`0 0 ${ROOM_WIDTH} ${ROOM_HEIGHT}`} aria-hidden="true">
      <rect width={ROOM_WIDTH} height={ROOM_FLOOR_Y} fill="var(--room-wall)" />
      <path d={Array.from({ length: 9 }, (_, i) => `M${20 + i * 40} 0v${ROOM_FLOOR_Y}`).join('')} stroke="var(--room-wall-stripe)" strokeWidth="14" />
      <g fill="var(--room-wall-stripe)">
        {SPRIGS.map(({ x, y }) => (
          <path key={`${x}-${y}`} d={`M${x} ${y - 5}q3 2.5 0 5-3-2.5 0-5Zm0 10q-3-2.5 0-5 3 2.5 0 5Zm-5-5q2.5-3 5 0-2.5 3-5 0Zm10 0q-2.5 3-5 0 2.5-3 5 0Z`} />
        ))}
      </g>

      <rect y={ROOM_FLOOR_Y} width={ROOM_WIDTH} height={ROOM_HEIGHT - ROOM_FLOOR_Y} fill="var(--room-floor)" />
      <path d={PLANKS + JOINTS} fill="none" stroke="var(--room-floor-line)" strokeWidth="1.8" />
      {scene === 'sunny' && <path d="M150 252h30l-8 34h-36ZM186 252h30l8 34h-46Z" fill="var(--room-shine)" opacity="0.4" />}

      <rect y={ROOM_FLOOR_Y} width={ROOM_WIDTH} height="7" fill="var(--room-shadow)" />
      <rect x="-4" y={ROOM_FLOOR_Y - 13} width="368" height="14" fill="var(--room-paper)" stroke={INK} strokeWidth="2.4" />
      <path d={`M0 ${ROOM_FLOOR_Y - 8}h360`} stroke="var(--room-shadow)" strokeWidth="1.8" />

      <g>
        <path d={FRINGE} stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <path d={FRINGE} stroke="var(--room-paper)" strokeWidth="1.8" strokeLinecap="round" />
        <ellipse cx={RUG.x} cy={RUG.y} rx={RUG.rx} ry={RUG.ry} fill="var(--room-rug)" stroke={INK} strokeWidth="2.4" />
        <ellipse cx={RUG.x} cy={RUG.y} rx="97" ry="31" fill="none" stroke="var(--tone-3-solid)" strokeWidth="5" opacity="0.55" />
        <ellipse cx={RUG.x} cy={RUG.y} rx="84" ry="26" fill="none" stroke="var(--room-paper)" strokeWidth="2.4" strokeDasharray="6 6" />
        <ellipse cx={RUG.x} cy={RUG.y} rx="58" ry="17" fill="var(--tone-3-solid)" opacity="0.28" />
      </g>

      <path d="M246 190h108v5H246Z" fill="var(--room-shadow)" />
      <path d="M260 188v10q0 5-6 5M340 188v10q0 5 6 5" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M260 188v10q0 5-6 5M340 188v10q0 5 6 5" fill="none" stroke="var(--room-wood-dark)" strokeWidth="2.6" strokeLinecap="round" />
      <rect x="240" y="179" width="118" height="10" rx="3" fill="var(--room-wood)" stroke={INK} strokeWidth="2.4" />
      <path d="M248 184h34M292 185h22M324 183h26" stroke="var(--room-wood-dark)" strokeWidth="1.5" strokeLinecap="round" />

      {scene === 'christmas' && (
        <g>
          {[INK, 'var(--tone-1-solid)'].map((color, i) => (
            <path key={color} d={SWAGS.map((x) => `M${x} 0q36 26 72 0`).join('')} fill="none" stroke={color} strokeWidth={i ? 5 : 9} />
          ))}
          <path d={SWAGS.map((x) => `M${x} 0q36 26 72 0`).join('')} fill="none" stroke="var(--room-hill)" strokeWidth="4" strokeDasharray="2 6" />
          {SWAGS.flatMap((x, s) =>
            [0.2, 0.5, 0.8].map((t, i) => (
              <circle
                key={`${x}-${t}`}
                className={`garland-bulb-${'abc'[(s + i) % 3]}`}
                cx={x + 72 * t}
                cy={52 * t * (1 - t) + 4}
                r="4"
                fill={`var(${bulbs[(s + i) % 3]})`}
                stroke={INK}
                strokeWidth="1.6"
              />
            )),
          )}
        </g>
      )}
      {scene === 'birthday' && (
        <g stroke={INK} strokeWidth="2" strokeLinejoin="round">
          {SWAGS.flatMap((x, s) =>
            [0.08, 0.38, 0.68].map((t, i) => {
              const y = (at: number) => 44 * at * (1 - at);
              const [a, b] = [x + 72 * t, x + 72 * (t + 0.26)];
              return <path key={`${x}-${t}`} d={`M${a} ${y(t)}L${b} ${y(t + 0.26)}L${(a + b) / 2 + 1} ${y(t + 0.13) + 16}Z`} fill={`var(--tone-${((s + i) % 3) + 1}-solid)`} />;
            }),
          )}
          <path d={SWAGS.map((x) => `M${x} 0q36 22 72 0`).join('')} fill="none" strokeWidth="2.4" />
        </g>
      )}
    </svg>
  );
}
