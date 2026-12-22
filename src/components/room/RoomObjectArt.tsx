import type { HouseholdLoad } from '../../core/bubbles';
import type { ResolvedSkyScene } from '../../core/skyScene';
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

function Fridge({ notes, openShopping }: RoomArtState) {
  const papers = Math.min(4, notes + (openShopping > 0 ? 1 : 0));
  const spots = [
    { x: 20, y: 74, r: -5 },
    { x: 44, y: 80, r: 6 },
    { x: 24, y: 104, r: 4 },
    { x: 47, y: 110, r: -7 },
  ];
  return (
    <svg viewBox="0 0 88 164">
      <path d="M16 156v6M72 156v6" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <rect x="4" y="3" width="80" height="154" rx="17" fill="var(--room-fridge)" stroke={INK} strokeWidth="3" />
      <path d="M12 20q2-9 12-10" fill="none" stroke="var(--room-shine)" strokeWidth="4" strokeLinecap="round" />
      <path d="M4 53h80" stroke={INK} strokeWidth="3" />
      <rect x="68" y="30" width="6" height="16" rx="3" fill="var(--room-metal)" stroke={INK} strokeWidth="2" />
      <rect x="68" y="62" width="6" height="26" rx="3" fill="var(--room-metal)" stroke={INK} strokeWidth="2" />
      <rect x="22" y="26" width="26" height="9" rx="4.5" fill="var(--room-metal)" stroke={INK} strokeWidth="2" />
      {spots.slice(0, papers).map((spot, index) => (
        <g key={spot.x} transform={`rotate(${spot.r} ${spot.x + 10} ${spot.y + 11})`}>
          <rect x={spot.x} y={spot.y} width="20" height="22" rx="2" fill={index === 0 ? 'var(--room-paper)' : 'var(--room-sticky)'} stroke={INK} strokeWidth="1.8" />
          <path d={`M${spot.x + 4} ${spot.y + 10}h12M${spot.x + 4} ${spot.y + 15}h8`} stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
          <circle cx={spot.x + 10} cy={spot.y + 3} r="2.8" fill="var(--tone-1-solid)" stroke={INK} strokeWidth="1.4" />
        </g>
      ))}
    </svg>
  );
}

function WindowPane({ scene }: RoomArtState) {
  return (
    <>
      <span className="room-window-sky" aria-hidden="true" />
      <svg viewBox="0 0 112 98">
        {scene === 'sunny' || scene === 'birthday' ? (
          <circle cx="82" cy="28" r="10" fill="var(--room-sun)" stroke={INK} strokeWidth="2" />
        ) : (
          <path d="M84 16a11 11 0 1 0 9 18 9 9 0 0 1-9-18Z" fill="var(--room-sun)" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        )}
        {scene === 'christmas' && (
          <g fill="var(--room-snow)" className="room-snow">
            <circle cx="26" cy="22" r="2" /><circle cx="42" cy="38" r="2.4" /><circle cx="68" cy="20" r="1.8" />
            <circle cx="30" cy="56" r="1.8" /><circle cx="70" cy="50" r="2.2" /><circle cx="88" cy="58" r="1.8" />
          </g>
        )}
        {scene === 'rain' && (
          <path className="room-snow" d="M28 20l-4 9M46 30l-4 9M68 40l-4 9M36 50l-4 9M88 44l-4 9" stroke="var(--room-snow)" strokeWidth="2.4" strokeLinecap="round" />
        )}
        <path d="M14 78q18-20 36-8 18-16 48 4v6H14Z" fill={scene === 'christmas' ? 'var(--room-snow)' : 'var(--room-hill)'} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <rect x="11" y="9" width="90" height="72" rx="8" fill="none" stroke={INK} strokeWidth="9" />
        <rect x="11" y="9" width="90" height="72" rx="8" fill="none" stroke="var(--room-paper)" strokeWidth="4.5" />
        <path d="M56 12v66M14 44h84" stroke={INK} strokeWidth="6" />
        <path d="M56 11v68M13 44h86" stroke="var(--room-paper)" strokeWidth="2.6" />
        <rect x="2" y="82" width="108" height="11" rx="4" fill="var(--room-paper)" stroke={INK} strokeWidth="2.5" />
      </svg>
    </>
  );
}

function WallCalendar({ day }: RoomArtState) {
  return (
    <svg viewBox="0 0 56 62">
      <rect x="3" y="8" width="50" height="50" rx="7" fill="var(--room-paper)" stroke={INK} strokeWidth="2.6" />
      <path d="M3 24V15a7 7 0 0 1 7-7h36a7 7 0 0 1 7 7v9Z" fill="var(--room-calendar)" stroke={INK} strokeWidth="2.6" />
      <path d="M17 3v10M39 3v10" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <text x="28" y="49" textAnchor="middle" fontFamily="var(--f-mono)" fontWeight="700" fontSize="22" fill="var(--room-paper-ink)">
        {day}
      </text>
    </svg>
  );
}

function Laundry({ openTasks }: RoomArtState) {
  const pile = [
    <path key="a" d="M14 40q4-18 24-15 14 2 14 16Z" fill="var(--tone-1-solid)" />,
    <path key="b" d="M42 40q2-18 20-16 18 1 18 17Z" fill="var(--tone-3-solid)" />,
    <path key="c" d="M26 27q6-16 22-12 14 3 12 15-16 6-34-3Z" fill="var(--room-paper)" />,
    <path key="d" d="M36 15q8-13 21-7 8 5 3 13-13 4-24-6Z" fill="var(--tone-2-solid)" />,
  ];
  return (
    <svg viewBox="0 0 92 82">
      <g stroke={INK} strokeWidth="2.5" strokeLinejoin="round">{pile.slice(0, Math.min(4, openTasks))}</g>
      <path d="M8 40h76l-8 34a6 6 0 0 1-6 5H22a6 6 0 0 1-6-5Z" fill="var(--room-wood)" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M14 52h64M17 64h58M30 44l4 32M46 44v32M62 44l-4 32" stroke="var(--room-wood-dark)" strokeWidth="2.4" />
      <rect x="4" y="35" width="84" height="10" rx="5" fill="var(--room-wood)" stroke={INK} strokeWidth="3" />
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
      <path d="M54 0v17" stroke={INK} strokeWidth="2.4" />
      <g className="room-mobile-arm" style={{ transform: `rotate(${tilt}deg)` }}>
        <path d="M20 20q34-10 68 0" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <circle cx="54" cy="16" r="4" fill="var(--room-sun)" stroke={INK} strokeWidth="2" />
        {balls.map(({ x, person, tone }) => {
          const r = radius(person?.head);
          return (
            // Gegendrehung hält die Kugeln senkrecht unter dem Faden
            <g key={x} className="room-mobile-ball" style={{ transformOrigin: `${x}px 20px`, transform: `rotate(${-tilt}deg)` }}>
              <path d={`M${x} 20v14`} stroke={INK} strokeWidth="2" />
              <circle cx={x} cy={34 + r} r={r} fill={`var(--${tone})`} stroke={INK} strokeWidth="2.6" />
              <text x={x} y={34 + r + 4.5} textAnchor="middle" fontFamily="var(--f-display)" fontWeight="800" fontSize="13" fill={INK}>
                {person?.member.initials ?? ''}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

function Piggy({ budgetOver }: RoomArtState) {
  return (
    <svg viewBox="0 0 52 42">
      <path d="M14 34v5M34 34v5" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M41 10l-1-8-8 5Z" fill="var(--room-pig)" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <ellipse cx="25" cy="22" rx="20" ry="15" fill={budgetOver ? 'var(--danger-solid)' : 'var(--room-pig)'} stroke={INK} strokeWidth="2.6" />
      <rect x="42" y="17" width="8" height="10" rx="4" fill="var(--room-pig)" stroke={INK} strokeWidth="2.2" />
      <circle cx="36" cy="17" r="2.2" fill={INK} />
      <path d="M18 11q7-3 13 0" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
      <path d="M5 20q-5-1-3-6" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function ChessTable() {
  const squares = [];
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      if ((row + col) % 2 === 0) continue;
      const left = 30 + col * 13 - row * 3;
      squares.push(<path key={`${row}-${col}`} d={`M${left} ${24 + row * 6}h13l-3 6h-13Z`} fill="var(--tone-1-solid)" />);
    }
  }
  return (
    <svg viewBox="0 0 112 92">
      <path d="M26 46l-8 42M86 46l8 42" stroke={INK} strokeWidth="9" strokeLinecap="round" />
      <path d="M26 46l-8 42M86 46l8 42" stroke="var(--room-wood-dark)" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M14 20h84l11 25a5 5 0 0 1-5 7H8a5 5 0 0 1-5-7Z" fill="var(--room-wood)" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M30 24h52l-9 24H21Z" transform="translate(4 0)" fill="var(--room-paper)" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <g transform="translate(3 0)">{squares}</g>
      <path d="M43 36h12l-2-6 3-8q-1-7-7-7t-7 7l3 8Z" fill="var(--room-paper)" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M66 32h12l-2-7V13h-3v3h-2v-3h-3v3h-2v9Z" fill="var(--room-dark-piece)" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
    </svg>
  );
}

function Jar({ jarCount }: RoomArtState) {
  const slips = [
    { x: 14, y: 38, c: 'date' }, { x: 25, y: 40, c: 'cook' }, { x: 36, y: 38, c: 'trip' }, { x: 19, y: 30, c: 'home' },
    { x: 31, y: 30, c: 'surprise' }, { x: 13, y: 24, c: 'trip' }, { x: 25, y: 22, c: 'date' },
  ];
  return (
    <svg viewBox="0 0 50 55">
      <ellipse cx="25" cy="50" rx="17" ry="4" fill="var(--idea-coaster)" stroke={INK} strokeWidth="2.2" />
      <path d="M14 8C5 14 2 22 2 30c0 11 9 20 23 20s23-9 23-20c0-8-3-16-12-22Z" fill="var(--room-glass)" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      {slips.slice(0, Math.min(slips.length, jarCount)).map((slip) => (
        <path
          key={`${slip.x}-${slip.y}`}
          d={`M${slip.x - 6} ${slip.y}l4-6 6 1 3 5-3 6-7-1Z`}
          fill={`var(--idea-seal-${slip.c})`}
          stroke={INK}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      ))}
      <ellipse cx="25" cy="8" rx="13" ry="4" fill="var(--room-glass)" stroke={INK} strokeWidth="2.6" />
      <path d="M8 24q1-5 5-9" fill="none" stroke="var(--room-shine)" strokeWidth="3" strokeLinecap="round" />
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
  chess: ChessTable,
  jar: Jar,
};

export function RoomObjectArt({ id, state }: { id: RoomObjectId; state: RoomArtState }) {
  const Art = ART[id];
  return <Art {...state} />;
}
