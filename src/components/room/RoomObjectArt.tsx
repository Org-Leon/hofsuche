import { useId } from 'react';
import type { HouseholdLoad } from '../../core/bubbles';
import type { ResolvedSkyScene } from '../../core/skyScene';
import { ChessTableArt } from './ChessTableArt';
import type { RoomObjectId } from './roomMeta';

export interface RoomArtState {
  scene: ResolvedSkyScene;
  day: number;
  openShopping: number;
  notes: number;
  openTasks: number;
  jarCount: number;
  budgetOver: boolean;
  people: HouseholdLoad['people'];
}

const INK = 'var(--contour)';

/** Kühlschrank: Die Tür schwingt beim Zeigen auf, dahinter steht etwas zu essen */
function Fridge({ notes, openShopping }: RoomArtState) {
  const papers = Math.min(3, notes + (openShopping > 0 ? 1 : 0));
  const spots = [
    { x: 14, y: 104, r: -4 },
    { x: 41, y: 108, r: 5 },
    { x: 42, y: 78, r: -6 },
  ];
  return (
    <svg viewBox="0 0 88 166">
      <ellipse cx="46" cy="163" rx="44" ry="5" fill="var(--room-shadow)" />
      <path d="M17 154v7M71 154v7" stroke={INK} strokeWidth="8" strokeLinecap="round" />
      <rect x="4" y="3" width="80" height="154" rx="18" fill="var(--room-fridge)" stroke={INK} strokeWidth="2.8" />
      <path d="M12 22q1-10 11-11h16" fill="none" stroke="var(--room-shine)" strokeWidth="4" strokeLinecap="round" />
      <path d="M72 6q10 3 10 15v29H72Z" fill="var(--room-shadow)" />
      <rect x="67" y="26" width="6.5" height="19" rx="3.2" fill="var(--room-metal)" stroke={INK} strokeWidth="1.9" />
      <rect x="15" y="26" width="34" height="11" rx="5.5" fill="var(--room-metal)" stroke={INK} strokeWidth="1.9" />
      <path d="M21 33q3-6 5-1t5-1 5 1 6-2" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />

      <path d="M5.5 53h77v85a17 17 0 0 1-17 17h-43a17 17 0 0 1-17-17Z" fill="var(--room-light)" />
      <path d="M7 84h74M7 118h74" stroke="var(--room-metal)" strokeWidth="4" />
      <g stroke={INK} strokeWidth="1.7" strokeLinejoin="round">
        <path d="M52 82V64l3-5v-4h7v4l3 5v18Z" fill="var(--room-paper)" />
        <path d="M52 68h13v7H52Z" fill="var(--tone-1-solid)" />
        <path d="M55 116l18-13q6 5 5 13Z" fill="var(--room-sun)" />
        <circle cx="62" cy="144" r="6.5" fill="var(--room-calendar)" />
        <circle cx="74" cy="145" r="5.5" fill="var(--room-hill)" />
      </g>

      <g className="room-fridge-door">
        <path d="M4 52h80v87a18 18 0 0 1-18 18H22a18 18 0 0 1-18-18Z" fill="var(--room-fridge)" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M72 54h10.5v84q0 13-10.5 16.5Z" fill="var(--room-shadow)" />
        <path d="M10 62v50" stroke="var(--room-shine)" strokeWidth="3" strokeLinecap="round" />
        <rect x="67" y="62" width="6.5" height="33" rx="3.2" fill="var(--room-metal)" stroke={INK} strokeWidth="1.9" />
        <path d="M24 146h36M28 150h28" stroke={INK} strokeWidth="1.7" strokeLinecap="round" opacity="0.55" />
        <g transform="rotate(4 27 78)" stroke={INK} strokeWidth="1.6">
          <rect x="16" y="67" width="21" height="24" rx="1.5" fill="var(--room-paper)" />
          <rect x="18.5" y="69.5" width="16" height="15" fill="var(--tone-1-bar)" strokeWidth="1.2" />
          <circle cx="23.5" cy="79" r="3.2" fill="var(--person-1)" strokeWidth="1.2" />
          <circle cx="29.5" cy="78" r="3.2" fill="var(--person-2)" strokeWidth="1.2" />
          <path d="M26.5 69.5q-4-3-2-5 2-1 2 1 0-2 2-1 2 2-2 5Z" fill="var(--room-calendar)" strokeWidth="1.3" />
        </g>
        {spots.slice(0, papers).map((spot, index) => (
          <g key={spot.x} transform={`rotate(${spot.r} ${spot.x + 11} ${spot.y})`}>
            <g className="room-flutter" style={{ animationDelay: `${index * -2.7}s`, transformOrigin: `${spot.x + 11}px ${spot.y + 3}px` }}>
              <path d={`M${spot.x} ${spot.y}h22v20l-5 5h-17Z`} fill={index === 0 ? 'var(--room-paper)' : 'var(--room-sticky)'} stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
              <path d={`M${spot.x + 22} ${spot.y + 20}h-5v5`} fill="none" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
              <path d={`M${spot.x + 4} ${spot.y + 10}h14M${spot.x + 4} ${spot.y + 15}h11M${spot.x + 4} ${spot.y + 20}h7`} stroke={INK} strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
              <circle cx={spot.x + 11} cy={spot.y + 3} r="2.9" fill={index % 2 ? 'var(--tone-3-solid)' : 'var(--tone-1-solid)'} stroke={INK} strokeWidth="1.4" />
            </g>
          </g>
        ))}
      </g>
    </svg>
  );
}

function WindowPane({ scene }: RoomArtState) {
  const clip = useId();
  const snowy = scene === 'christmas';
  const day = scene === 'sunny' || scene === 'birthday';
  const curtain = 'M8 9h27c0 25-5 40-20 52 5 9 6 19 5 32H8q-3-42 0-84Z';
  return (
    <>
      <span className="room-window-sky" aria-hidden="true" />
      <svg viewBox="0 0 124 108">
        <clipPath id={clip}>
          <rect x="20" y="13" width="84" height="72" rx="5" />
        </clipPath>
        <g clipPath={`url(#${clip})`}>
          {day ? (
            <g>
              <g className="room-sunrays" stroke="var(--room-sun)" strokeWidth="2.8" strokeLinecap="round">
                {Array.from({ length: 8 }, (_, i) => (
                  <path key={i} d="M80 17v-4" transform={`rotate(${i * 45} 80 32)`} />
                ))}
              </g>
              <circle cx="80" cy="32" r="9.5" fill="var(--room-sun)" stroke={INK} strokeWidth="1.9" />
            </g>
          ) : (
            <g>
              <path d="M82 20a11 11 0 1 0 10 17 9.5 9.5 0 0 1-10-17Z" fill="var(--room-sun)" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
              {scene !== 'rain' && (
                <path className="room-twinkle" d="M36 24v5M33.5 26.5h5M53 20v3.6M51.2 21.8h3.6M70 46v3.6M68.2 47.8h3.6" stroke="var(--room-snow)" strokeWidth="1.6" strokeLinecap="round" />
              )}
            </g>
          )}
          <g className="room-cloud">
            <path d="M22 45q-5 0-5-4.5t5-4.5q1-6 7.5-6t8 5q6.5-1 6.5 5t-6 5Z" fill="var(--room-snow)" stroke={INK} strokeWidth="1.7" opacity="0.92" />
          </g>
          <path d="M14 74q14-16 34-8t26-4 36 6v24H14Z" fill={snowy ? 'var(--room-snow-shade)' : 'var(--room-hill-far)'} stroke={INK} strokeWidth="1.7" />
          <path d="M14 82q20-14 44-5t52-5v20H14Z" fill={snowy ? 'var(--room-snow)' : 'var(--room-hill)'} stroke={INK} strokeWidth="1.7" />
          <g stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
            <path className="room-smoke" d="M80 57q-3-3 0-6t0-6" fill="none" stroke="var(--room-snow)" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M78 65v-7h4v9" fill="var(--room-calendar)" />
            <path d="M71 78V68l8-6 8 6v10Z" fill="var(--room-paper)" />
            <path d="M68.5 69.5L79 61l10.5 8.5-2 1.5-8.5-6.5L70.5 71Z" fill={snowy ? 'var(--room-snow)' : 'var(--room-calendar)'} />
            <rect className={day ? undefined : 'room-lit'} x="76.5" y="69.5" width="5" height="5" fill={day ? 'var(--tone-1-bar)' : 'var(--room-sun)'} strokeWidth="1.3" />
            <path d="M31 81v-4M31 60l-7 9h3.5l-5 8.5h17l-5-8.5H38Z" fill="var(--room-plant)" />
            {snowy && <path d="M31 60l-3.5 4.5q3.5 1.8 7 0Z" fill="var(--room-snow)" />}
          </g>
          {snowy && (
            <g fill="var(--room-snow)">
              {[0, 1].map((layer) => (
                <g key={layer} className="room-snowfall" style={{ animationDelay: `${layer * -4}s` }}>
                  {[26, 38, 49, 60, 72, 86, 97].map((x, i) => (
                    <circle key={x} cx={x + layer * 5} cy={-2 - ((i * 29) % 60)} r={1.5 + (i % 3) * 0.5} />
                  ))}
                </g>
              ))}
            </g>
          )}
          {scene === 'rain' && (
            <g className="room-rainfall" stroke="var(--room-snow)" strokeWidth="1.9" strokeLinecap="round">
              {Array.from({ length: 22 }, (_, i) => (
                <path key={i} d={`M${22 + ((i * 17) % 84)} ${-66 + ((i * 41) % 144)}l-2 7`} />
              ))}
            </g>
          )}
          {scene === 'autumn' && (
            <path className="room-leaf" d="M60 14q7 1 6 8-7 0-6-8Z" fill="var(--tone-1-solid)" stroke={INK} strokeWidth="1.3" />
          )}
          <path d="M34 13l-14 26M44 13L20 58" stroke="var(--room-shine)" strokeWidth="3.5" opacity="0.45" />
        </g>
        <rect x="20" y="13" width="84" height="72" rx="6" fill="none" stroke={INK} strokeWidth="8.5" />
        <path d="M62 15v68M22 47h80" stroke={INK} strokeWidth="6.5" />
        <rect x="20" y="13" width="84" height="72" rx="6" fill="none" stroke="var(--room-paper)" strokeWidth="4.2" />
        <path d="M62 14v70M21 47h82" stroke="var(--room-paper)" strokeWidth="2.8" />
        {[undefined, 'translate(124 0) scale(-1 1)'].map((transform) => (
          <g key={transform ?? 'links'} transform={transform}>
            <g className="room-curtain">
              <path d={curtain} fill="var(--room-curtain)" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
              <path d="M15 12q0 28-4 44M23 12q-1 26-9 42M12 68q3 10 3 22" fill="none" stroke="var(--room-shadow-strong)" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M6 58q5 4 11 2" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
              <path d="M6 58q5 4 11 2" fill="none" stroke="var(--room-sun)" strokeWidth="2.6" strokeLinecap="round" />
            </g>
          </g>
        ))}
        <path d="M5 8h114" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
        <path d="M5 8h114" stroke="var(--room-wood)" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="4" cy="8" r="3.8" fill="var(--room-wood)" stroke={INK} strokeWidth="1.9" />
        <circle cx="120" cy="8" r="3.8" fill="var(--room-wood)" stroke={INK} strokeWidth="1.9" />
        <rect x="12" y="88" width="100" height="9" rx="3" fill="var(--room-paper)" stroke={INK} strokeWidth="2.2" />
        <g stroke={INK} strokeWidth="1.6" strokeLinejoin="round">
          {snowy ? (
            <g>
              <path d="M86 88V76h7v12Z" fill="var(--room-calendar)" />
              <path className="room-flame" d="M89.5 75q-4-4 0-9 4 5 0 9Z" fill="var(--room-sun)" />
            </g>
          ) : (
            <g>
              <path d="M88 80q-7-1-6-8 6 0 7 6 0-9 4-11 3 6-1 11 4-5 8-3-1 6-9 6Z" fill="var(--room-plant)" />
              <path d="M83.5 79h13l-2 9h-9Z" fill="var(--room-pot)" />
            </g>
          )}
        </g>
      </svg>
    </>
  );
}

function WallCalendar({ day }: RoomArtState) {
  return (
    <svg viewBox="0 0 56 62">
      <path d="M28 1L14 10M28 1l14 9" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="28" cy="1.5" r="2" fill="var(--room-metal)" stroke={INK} strokeWidth="1.4" />
      <path d="M6 14h48v46H6Z" fill="var(--room-shadow)" />
      <rect x="4" y="11" width="48" height="48" rx="6" fill="var(--room-paper)" stroke={INK} strokeWidth="2.2" />
      <path className="room-page" d="M4 24h48v29a6 6 0 0 1-2 4.5L41 59H10a6 6 0 0 1-6-6Z" fill="var(--room-paper)" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M52 48v5q0 6-9 6 3-3 2-8 4 0 7-3Z" fill="var(--room-metal)" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M4 25v-8a7 7 0 0 1 7-7h34a7 7 0 0 1 7 7v8Z" fill="var(--room-calendar)" stroke={INK} strokeWidth="2.2" />
      <path d="M9 16q1-2 4-2h9" fill="none" stroke="var(--room-shine)" strokeWidth="2" strokeLinecap="round" />
      {[14, 23, 33, 42].map((x) => (
        <path key={x} d={`M${x} 7v7`} stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
      ))}
      {[14, 23, 33, 42].map((x) => (
        <path key={x} d={`M${x} 7.5v5.5`} stroke="var(--room-metal)" strokeWidth="1.3" strokeLinecap="round" />
      ))}
      <text x="27" y="49" textAnchor="middle" fontFamily="var(--f-mono)" fontWeight="700" fontSize="22" fill="var(--room-paper-ink)">
        {day}
      </text>
    </svg>
  );
}

const WEAVE = Array.from({ length: 5 }, (_, row) =>
  Array.from({ length: 9 }, (__, col) => ({ x: 4 + col * 11 + (row % 2) * 5.5, y: 47 + row * 7, row, col })),
).flat();

function Laundry({ openTasks }: RoomArtState) {
  const clip = useId();
  // Der Berg wächst: erst ein Pulli, dann Hose, Handtuch und obenauf ein Hemd
  const pile = [
    <path key="a" d="M13 42q0-14 12-17 10-4 18 2 6 6 5 15Z" fill="var(--tone-1-solid)" />,
    <path key="b" d="M42 42q-1-14 11-18 14-3 21 5 6 6 5 13Z" fill="var(--tone-3-solid)" />,
    <g key="c">
      <path d="M24 29q3-13 17-14 15-1 22 6 5 6 3 12-20 8-42-4Z" fill="var(--room-paper)" />
      <path d="M29 23q14 7 35 5M33 18q12 6 30 5" fill="none" stroke="var(--tone-1-solid)" strokeWidth="2.2" />
    </g>,
    <g key="d">
      <path d="M33 17L27 11l8-7 7 3q4 3 8 0l8-2 7 8-7 6-3-2-2 8q-9 2-18-1Z" fill="var(--tone-2-solid)" />
      <path d="M42 7q4 5 8 0" fill="none" />
    </g>,
  ];
  return (
    <svg viewBox="0 0 94 84">
      <clipPath id={clip}>
        <path d="M9 42h76l-7 33a6 6 0 0 1-6 5H22a6 6 0 0 1-6-5Z" />
      </clipPath>
      <ellipse cx="47" cy="80" rx="40" ry="5" fill="var(--room-shadow)" />
      <g className="room-pile" stroke={INK} strokeWidth="2.1" strokeLinejoin="round">{pile.slice(0, Math.min(4, openTasks))}</g>
      <path d="M9 42h76l-7 33a6 6 0 0 1-6 5H22a6 6 0 0 1-6-5Z" fill="var(--room-wood-dark)" />
      <g clipPath={`url(#${clip})`}>
        {WEAVE.map(({ x, y, row, col }) => (
          <rect key={`${row}-${col}`} x={x} y={y} width="9.4" height="5.4" rx="2.2" fill={(row + col) % 2 ? 'var(--room-wood)' : 'var(--room-wood-light)'} />
        ))}
        <path d="M78 42h8l-7 38h-8Z" fill="var(--room-shadow)" />
      </g>
      <path d="M9 42h76l-7 33a6 6 0 0 1-6 5H22a6 6 0 0 1-6-5Z" fill="none" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <rect x="4" y="37" width="86" height="10" rx="5" fill="var(--room-wood)" stroke={INK} strokeWidth="2.6" />
      <path d="M11 44l5-5M20 44l5-5M29 44l5-5M38 44l5-5M47 44l5-5M56 44l5-5M65 44l5-5M74 44l5-5" stroke="var(--room-wood-dark)" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M38 55q9 5 18 0" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M38 55q9 5 18 0" fill="none" stroke="var(--room-wood-light)" strokeWidth="2.6" strokeLinecap="round" />
      {openTasks > 0 && (
        <g className="room-sock" stroke={INK} strokeWidth="1.9" strokeLinejoin="round">
          <path d="M14 38h11v15q0 3 3 4l4 2q3 2 2 5-2 4-7 3l-8-3q-5-2-5-7Z" fill="var(--room-paper)" />
          <path d="M14 42h11v4H14Z" fill="var(--room-calendar)" strokeWidth="1.3" />
        </g>
      )}
    </svg>
  );
}

/** Mobile an der Decke: kippt zur Person, die gerade mehr im Kopf trägt */
function Mobile({ people }: RoomArtState) {
  const [left, right] = people;
  const total = (left?.head ?? 0) + (right?.head ?? 0);
  const lean = total > 0 ? ((right?.head ?? 0) - (left?.head ?? 0)) / total : 0;
  const tilt = Math.max(-16, Math.min(16, lean * 42));
  const radius = (points: number | undefined) =>
    total > 0 ? 11 + 9 * Math.sqrt((points ?? 0) / total) : 14;
  const balls = [
    { x: 20, person: left, tone: left?.member.tone ?? 'person-1' },
    { x: 88, person: right, tone: right?.member.tone ?? 'person-2' },
  ];
  return (
    <svg viewBox="0 0 108 88" className="room-mobile">
      <path d="M46 0h16l-3 5H49Z" fill="var(--room-wood)" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
      <g className="room-sway">
        <path d="M54 4v13" stroke={INK} strokeWidth="1.9" />
        <g className="room-mobile-arm" style={{ transform: `rotate(${tilt}deg)` }}>
          <path d="M20 20q34-10 68 0" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
          <path d="M20 20q34-10 68 0" fill="none" stroke="var(--room-wood)" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M54 16v18" stroke={INK} strokeWidth="1.5" />
          <path d="M54 32l2.6 5.3 5.9.8-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.8Z" fill="var(--room-sun)" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
          <circle cx="54" cy="15.5" r="3.6" fill="var(--room-sun)" stroke={INK} strokeWidth="1.7" />
          {balls.map(({ x, person, tone }) => {
            const r = radius(person?.head);
            return (
              // Gegendrehung hält die Kugeln senkrecht unter dem Faden
              <g key={x} className="room-mobile-ball" style={{ transformOrigin: `${x}px 20px`, transform: `rotate(${-tilt}deg)` }}>
                <path d={`M${x} 20v14`} stroke={INK} strokeWidth="1.6" />
                <rect x={x - 4} y="30.5" width="8" height="5.5" rx="1.8" fill="var(--room-wood)" stroke={INK} strokeWidth="1.6" />
                <circle cx={x} cy={34 + r} r={r} fill={`var(--${tone})`} stroke={INK} strokeWidth="2.3" />
                <path d={`M${x - r * 0.62} ${34 + r * 0.8}a${r * 0.7} ${r * 0.7} 0 0 1 ${r * 0.42}-${r * 0.42}`} fill="none" stroke="var(--room-shine)" strokeWidth="2.4" strokeLinecap="round" />
                <text x={x} y={34 + r + 4.5} textAnchor="middle" fontFamily="var(--f-display)" fontWeight="800" fontSize="13" fill={INK}>
                  {person?.member.initials ?? ''}
                </text>
              </g>
            );
          })}
        </g>
      </g>
    </svg>
  );
}

function Piggy({ budgetOver }: RoomArtState) {
  const skin = budgetOver ? 'var(--danger-solid)' : 'var(--room-pig)';
  return (
    <svg viewBox="0 0 54 44">
      <g stroke={INK} strokeWidth="1.9" strokeLinejoin="round">
        <circle className="room-coin" cx="24" cy="1" r="4.5" fill="var(--room-sun)" />
        <path className="room-tail" d="M7 22c-6 1-7-6-3-6s3 5-1 5" fill="none" strokeLinecap="round" />
        <path d="M19 33h6v9h-6ZM36 33h5v9h-5Z" fill={skin} />
        <path d="M6 24C6 14 14 8 25 8c3 0 6 .4 8.5 1.3L41 5l.5 8.5q2.5 2.5 3.5 5.5h2.5q3.5 0 3.5 5.5t-3.5 5.5H45q-6 8-20 8C13 38 6 33 6 24Z" fill={skin} />
        <path d="M12 34h6.5v9H12ZM30 35h6v8h-6Z" fill={skin} />
        <path d="M34 9.5q4 .5 7 4L41 5Z" fill="var(--room-pig-dark)" />
      </g>
      <path d="M12 18q3-5 9-6" fill="none" stroke="var(--room-shine)" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M22 11h8" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M46.7 22.5v3.5M49 22.5v3.5" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
      <ellipse className="room-blink" cx="39.5" cy="20" rx="1.7" ry="2.2" fill={INK} />
      <ellipse cx="36.5" cy="26" rx="2.8" ry="1.7" fill="var(--room-pig-dark)" opacity="0.7" />
      <path d="M41 29q2 2 4 .5" fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function Jar({ jarCount }: RoomArtState) {
  const slips = [
    { x: 13, y: 44, r: -12, c: 'date' }, { x: 25, y: 46, r: 6, c: 'cook' }, { x: 38, y: 43, r: 18, c: 'trip' },
    { x: 19, y: 36, r: 22, c: 'home' }, { x: 32, y: 36, r: -14, c: 'surprise' }, { x: 11, y: 33, r: -28, c: 'trip' },
    { x: 26, y: 28, r: 8, c: 'date' },
  ];
  return (
    <svg viewBox="0 0 52 58">
      <ellipse cx="26" cy="53" rx="20" ry="4.5" fill="var(--idea-coaster)" stroke={INK} strokeWidth="1.9" />
      <path d="M13 11C4 17 2 25 2 32c0 12 9 21 24 21s24-9 24-21c0-7-2-15-11-21Z" fill="var(--room-glass)" />
      <path d="M13 12q13 4 26 0" fill="none" stroke={INK} strokeWidth="1.3" opacity="0.4" />
      {slips.slice(0, Math.min(slips.length, jarCount)).map((slip, index) => (
        <g key={slip.x} transform={`translate(${slip.x} ${slip.y}) rotate(${slip.r})`}>
          <g className="room-slip" style={{ animationDelay: `${index * -1.3}s` }} stroke={INK} strokeWidth="1.4" strokeLinejoin="round">
            <path d="M-6-4L5-4.5 6.5 4-5.5 4.5Z" fill={`var(--idea-seal-${slip.c})`} />
            <path d="M-6-4L.5.5 5-4.5" fill="none" strokeWidth="1.2" />
          </g>
        </g>
      ))}
      <path d="M13 11C4 17 2 25 2 32c0 12 9 21 24 21s24-9 24-21c0-7-2-15-11-21Z" fill="none" stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
      <rect x="10" y="5" width="32" height="7" rx="3.5" fill="var(--room-glass)" stroke={INK} strokeWidth="2.1" />
      <path d="M7 32q0-8 5-13M9 40q-1-2-1.5-4" fill="none" stroke="var(--room-shine)" strokeWidth="2.8" strokeLinecap="round" />
      <path className="room-twinkle" d="M42 21v6M39 24h6" stroke="var(--room-snow)" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

/** Gerahmtes Bild vom Traumhof */
function HomePicture() {
  return (
    <svg viewBox="0 0 52 42">
      <path d="M26 1L15 8M26 1l11 7" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M5 11h45v31H5Z" fill="var(--room-shadow)" />
      <rect x="3" y="8" width="46" height="32" rx="3" fill="var(--room-wood)" stroke={INK} strokeWidth="2.2" />
      <rect x="7" y="12" width="38" height="24" fill="var(--art-blue-light)" stroke={INK} strokeWidth="1.5" />
      <path d="M7 28q10-7 20-2t18-3v13H7Z" fill="var(--room-hill)" stroke={INK} strokeWidth="1.3" />
      <circle className="room-twinkle" cx="39" cy="17" r="2.8" fill="var(--room-sun)" stroke={INK} strokeWidth="1.1" />
      <g stroke={INK} strokeWidth="1.3" strokeLinejoin="round">
        <path d="M14 33v-8l6-5 6 5v8Z" fill="var(--room-paper)" />
        <path d="M12 26l8-7 8 7-1.5 1.5-6.5-5.5-6.5 5.5Z" fill="var(--room-calendar)" />
        <path d="M18 33v-5h4v5Z" fill="var(--room-wood-dark)" />
        <path d="M28 33v-9l5-3 5 3v9Z" fill="var(--art-red)" />
        <path d="M31 33v-5h4v5M31 28l4 5M35 28l-4 5" fill="none" stroke="var(--room-paper)" strokeWidth="1" />
      </g>
    </svg>
  );
}

const ART: Record<RoomObjectId, (state: RoomArtState) => React.ReactNode> = {
  fridge: Fridge,
  window: WindowPane,
  calendar: WallCalendar,
  laundry: Laundry,
  mobile: Mobile,
  piggy: Piggy,
  chess: ChessTableArt,
  homes: HomePicture,
  jar: Jar,
};

export function RoomObjectArt({ id, state }: { id: RoomObjectId; state: RoomArtState }) {
  const Art = ART[id];
  return <Art {...state} />;
}
