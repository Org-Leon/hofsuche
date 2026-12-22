import type { ResolvedSkyScene } from '../../core/skyScene';
import { ROOM_HEIGHT, ROOM_WIDTH } from './roomMeta';

const INK = 'var(--contour)';

/** Wand, Boden, Regal und Teppich – die leere Bühne für die Gegenstände */
export function RoomBackdrop({ scene }: { scene: ResolvedSkyScene }) {
  const bulbs = ['--room-calendar', '--room-sun', '--tone-1-solid'];
  return (
    <svg className="room-backdrop" viewBox={`0 0 ${ROOM_WIDTH} ${ROOM_HEIGHT}`} aria-hidden="true">
      <rect width={ROOM_WIDTH} height="236" fill="var(--room-wall)" />
      <path
        d={Array.from({ length: 9 }, (_, i) => `M${20 + i * 40} 0v236`).join('')}
        stroke="var(--room-wall-stripe)"
        strokeWidth="14"
      />
      <rect y="232" width={ROOM_WIDTH} height="104" fill="var(--room-floor)" />
      <path
        d="M0 262h360M0 294h360M60 241v21M210 241v21M120 262v32M290 262v32M40 294v42M190 294v42M330 294v42"
        stroke="var(--room-floor-line)"
        strokeWidth="2"
      />
      <rect x="-4" y="226" width="368" height="13" fill="var(--room-paper)" stroke={INK} strokeWidth="2.5" />
      <ellipse cx="180" cy="294" rx="98" ry="33" fill="var(--room-rug)" stroke={INK} strokeWidth="2.5" />
      <ellipse cx="180" cy="294" rx="80" ry="24" fill="none" stroke="var(--room-paper)" strokeWidth="3" strokeDasharray="7 7" />
      <path d="M262 178v13M338 178v13" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <rect x="240" y="172" width="118" height="10" rx="4" fill="var(--room-wood)" stroke={INK} strokeWidth="2.6" />
      {scene === 'christmas' && (
        <g>
          <path d="M108 10q18 20 35 6t35 0 35 0 35-6" fill="none" stroke="var(--tone-1-solid)" strokeWidth="4" strokeLinecap="round" />
          {[116, 134, 152, 170, 188, 206, 224, 240].map((x, i) => (
            <circle
              key={x}
              className={`garland-bulb-${'abc'[i % 3]}`}
              cx={x}
              cy={i % 2 === 0 ? 18 : 21}
              r="4"
              fill={`var(${bulbs[i % 3]})`}
              stroke={INK}
              strokeWidth="1.6"
            />
          ))}
        </g>
      )}
      {scene === 'birthday' && (
        <path d="M104 6l12 16 10-14 12 15 10-14 12 15 10-14 12 15 10-14 12 15 10-14 12 15 12-16Z" fill="var(--tone-2-solid)" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      )}
    </svg>
  );
}
