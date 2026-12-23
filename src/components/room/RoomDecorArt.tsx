import type { ResolvedSkyScene } from '../../core/skyScene';

const INK = 'var(--contour)';

export function CatArt({ scene, purr = 0 }: { scene: ResolvedSkyScene; /** Zählt Streicheleinheiten, 0 = schläft */ purr?: number }) {
  const awake = purr > 0;
  return (
    <svg viewBox="0 0 84 68" aria-hidden="true">
      <ellipse cx="43" cy="62" rx="40" ry="5.5" fill="var(--room-shadow)" />
      <path d="M5 53q-3-11 10-12 28-5 56 0 13 1 10 12-2 10-14 10-24 3-48 0-12 0-14-10Z" fill="var(--tone-2-solid)" stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
      <path d="M10 55q32 7 66 0" fill="none" stroke="var(--room-shadow-strong)" strokeWidth="1.8" strokeLinecap="round" />
      <g className="room-cat-tail">
        <path d="M66 46q13-1 11-12-2-7-7-4" fill="none" stroke={INK} strokeWidth="10" strokeLinecap="round" />
        <path d="M66 46q13-1 11-12-2-7-7-4" fill="none" stroke="var(--room-cat)" strokeWidth="5.6" strokeLinecap="round" />
        <path d="M71.5 30.5q-1-.8-1.7-.4" fill="none" stroke="var(--room-cat-light)" strokeWidth="5.6" strokeLinecap="round" />
      </g>
      <g className="room-cat-body">
        <path d="M22 50q-4-24 20-26 29-1 30 20 0 7-7 8H28q-5 0-6-2Z" fill="var(--room-cat)" stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
        <path d="M46 25q3 4 2 9M54 26q4 4 3 9M61 29q4 4 4 8" fill="none" stroke="var(--room-cat-dark)" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M57 52q-2-10 8-11" fill="none" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
      </g>
      <g className="room-cat-head">
        <path d="M11 24l1-12 9 6q5-1.5 10 0l9-6 1 12q3 6 0 12-4 9-15 9t-15-9q-3-6 0-12Z" fill="var(--room-cat)" stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
        <path d="M14.5 19.5l.5-3.5 3 2ZM37.5 19.5l-.5-3.5-3 2Z" fill="var(--room-pig)" />
        <path d="M26 18v5M22 19l.6 3.4M30 19l-.6 3.4" stroke="var(--room-cat-dark)" strokeWidth="2.2" strokeLinecap="round" />
        <ellipse cx="26" cy="37.5" rx="7.5" ry="5.5" fill="var(--room-cat-light)" />
        <path d="M24.2 33.5h3.6L26 35.6Z" fill="var(--room-calendar)" stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M26 35.8q-.5 3-3.5 2.6M26 35.8q.5 3 3.5 2.6" fill="none" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
        {awake ? (
          <g fill={INK}>
            <ellipse cx="18.5" cy="29.5" rx="2.5" ry="3.1" />
            <ellipse cx="33.5" cy="29.5" rx="2.5" ry="3.1" />
            <circle cx="19.3" cy="28.5" r=".9" fill="var(--room-snow)" />
            <circle cx="34.3" cy="28.5" r=".9" fill="var(--room-snow)" />
          </g>
        ) : (
          <path d="M15.5 30q3 2.5 6 0M30.5 30q3 2.5 6 0" fill="none" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
        )}
        <path d="M12 35l-7-1M12 38l-6 2M40 35l7-1M40 38l6 2" stroke={INK} strokeWidth="1.1" strokeLinecap="round" />
        {scene === 'christmas' && (
          <g stroke={INK} strokeWidth="1.8" strokeLinejoin="round">
            <path d="M16 15Q21 1 36 4q-3 4-1 10Z" fill="var(--room-calendar)" />
            <circle cx="36.5" cy="5" r="3.2" fill="var(--room-snow)" />
            <rect x="13" y="13" width="25" height="5.5" rx="2.7" fill="var(--room-snow)" transform="rotate(-3 26 16)" />
          </g>
        )}
        {scene === 'birthday' && (
          <g stroke={INK} strokeWidth="1.8" strokeLinejoin="round">
            <path d="M18 16L27-1l8 17q-8 3-17 0Z" fill="var(--tone-3-solid)" />
            <path d="M22 9l11 2" stroke="var(--tone-2-solid)" strokeWidth="2.6" />
            <circle cx="27" cy="-1" r="2.8" fill="var(--tone-1-solid)" />
          </g>
        )}
      </g>
      {awake ? (
        <g key={purr} fill="var(--room-calendar)" stroke={INK} strokeWidth="1.3" strokeLinejoin="round">
          {[{ x: 50, y: 16 }, { x: 62, y: 8 }, { x: 74, y: 15 }].map(({ x, y }, i) => (
            <path key={x} className="room-heart" style={{ animationDelay: `${i * 0.18}s` }} d={`M${x} ${y + 7}q-7-4.5-4-8 3-2 4 1 1-3 4-1 3 3.5-4 8Z`} />
          ))}
        </g>
      ) : (
        <g className="room-zzz" fontFamily="var(--f-display)" fontWeight="800" fill="var(--ink)">
          <text x="46" y="18" fontSize="12">z</text>
          <text x="54" y="8" fontSize="14">z</text>
        </g>
      )}
    </svg>
  );
}

export function LampArt({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 38 134" aria-hidden="true">
      <ellipse cx="19" cy="130" rx="15" ry="3.5" fill="var(--room-shadow)" />
      <path d="M19 28v98" stroke={INK} strokeWidth="5.5" />
      <path d="M19 28v98" stroke="var(--room-wood)" strokeWidth="2.2" />
      <path d="M7 129q1-6 12-6t12 6Z" fill="var(--room-wood)" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path className="room-lamp-chain" d="M27 29v12" stroke={INK} strokeWidth="1.4" />
      <circle className="room-lamp-chain" cx="27" cy="42.5" r="2.1" fill="var(--room-sun)" stroke={INK} strokeWidth="1.3" />
      <path d="M11 3h16q2 0 2.5 2L36 27q.5 2.5-2 2.5H4Q1.5 29.5 2 27L8.5 5Q9 3 11 3Z" fill={on ? 'var(--room-lamp-on)' : 'var(--room-lamp)'} stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
      <path d="M13 6L8.5 27M19 6v21M25 6l4.5 21" stroke="var(--room-shadow-strong)" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M3 25h32" stroke="var(--tone-3-solid)" strokeWidth="2.6" />
    </svg>
  );
}

export function ClockArt({ hours, minutes, call = 0 }: { hours: number; minutes: number; call?: number }) {
  return (
    <svg viewBox="0 0 34 74" aria-hidden="true">
      <path d="M11 44v19M23 44v13" stroke={INK} strokeWidth="1.2" />
      <path d="M8.5 62h5l-.6 7q-1.9 2.5-3.8 0ZM20.5 56h5l-.6 7q-1.9 2.5-3.8 0Z" fill="var(--room-wood-dark)" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <g className="room-pendulum">
        <path d="M17 42v19" stroke={INK} strokeWidth="1.7" />
        <circle cx="17" cy="63" r="4.2" fill="var(--room-sun)" stroke={INK} strokeWidth="1.6" />
      </g>
      <path d="M6 19h22v25H6Z" fill="var(--room-wood)" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
      <path d="M17 2L33 20h-5L17 8.5 6 20H1Z" fill="var(--room-calendar)" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
      <path d="M8.5 19L17 10l8.5 9Z" fill="var(--room-wood-light)" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M13.5 19v-2.5a3.5 3.5 0 0 1 7 0V19Z" fill="var(--room-dark-piece)" stroke={INK} strokeWidth="1.3" />
      {call > 0 && (
        <g key={call} className="room-cuckoo" stroke={INK} strokeWidth="1.3" strokeLinejoin="round">
          <path d="M11 17q0-6 6-6t6 6q-1 4-6 4t-6-4Z" fill="var(--room-sun)" />
          <circle cx="19" cy="14.8" r=".9" fill={INK} stroke="none" />
          <path d="M22.5 15.5l5 1.5-5 1.5Z" fill="var(--room-calendar)" />
        </g>
      )}
      <circle cx="17" cy="31.5" r="9" fill="var(--room-paper)" stroke={INK} strokeWidth="1.8" />
      <path d="M17 24.5v1.5M17 37v1.5M10 31.5h1.5M22.5 31.5H24" stroke={INK} strokeWidth="1.3" strokeLinecap="round" />
      <path d="M17 31.5v-4" stroke={INK} strokeWidth="2" strokeLinecap="round" transform={`rotate(${hours * 30} 17 31.5)`} />
      <path d="M17 31.5v-6" stroke={INK} strokeWidth="1.3" strokeLinecap="round" transform={`rotate(${minutes * 6} 17 31.5)`} />
    </svg>
  );
}

export function RadioArt({ playing = false }: { playing?: boolean }) {
  return (
    <svg viewBox="0 0 70 64" aria-hidden="true">
      <ellipse cx="35" cy="61" rx="32" ry="4" fill="var(--room-shadow)" />
      <path d="M13 49l-3 12M57 49l3 12" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M13 49l-3 12M57 49l3 12" stroke="var(--room-wood-dark)" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="4" y="44" width="62" height="7.5" rx="3.5" fill="var(--room-wood)" stroke={INK} strokeWidth="2.2" />
      <g className="room-radio-body">
        <path d="M50 16L60 1" stroke={INK} strokeWidth="1.9" strokeLinecap="round" />
        <circle cx="60.5" cy="1" r="1.9" fill="var(--room-metal)" stroke={INK} strokeWidth="1.3" />
        <path d="M22 15q0-6 6-6h14q6 0 6 6" fill="none" stroke={INK} strokeWidth="5" />
        <path d="M22 15q0-6 6-6h14q6 0 6 6" fill="none" stroke="var(--room-metal)" strokeWidth="1.9" />
        <rect x="9" y="14" width="52" height="30" rx="8" fill="var(--room-radio)" stroke={INK} strokeWidth="2.3" />
        <path d="M14 20q1-2.5 4-2.5h12" fill="none" stroke="var(--room-shine)" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="23" cy="30.5" r="8.5" fill="var(--room-paper)" stroke={INK} strokeWidth="1.8" />
        <path d="M17.5 27.5h11M16 30.5h14M17.5 33.5h11" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
        <rect x="35.5" y="20" width="20" height="8" rx="2" fill={playing ? 'var(--room-lamp-on)' : 'var(--room-paper)'} stroke={INK} strokeWidth="1.6" />
        <path d="M39 26v-2M42.5 26v-2M46 26v-2M52 26v-2" stroke={INK} strokeWidth="1.1" />
        <path className="room-radio-needle" d="M48.5 21v6" stroke="var(--room-calendar)" strokeWidth="1.9" />
        <circle cx="40" cy="36" r="3.7" fill="var(--room-metal)" stroke={INK} strokeWidth="1.6" />
        <circle cx="51" cy="36" r="3.7" fill="var(--room-metal)" stroke={INK} strokeWidth="1.6" />
        <path d="M40 36v-3M51 36l2.2-2" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
      </g>
      {playing && (
        <g fill="var(--ink)" stroke="var(--ink)" strokeWidth="1.7" strokeLinecap="round">
          {[{ x: 8, y: 6 }, { x: 28, y: 0 }, { x: 47, y: 4 }].map(({ x, y }, i) => (
            <g key={x} className="room-note" style={{ animationDelay: `${i * 0.55}s` }}>
              <ellipse cx={x} cy={y} rx="3.2" ry="2.4" transform={`rotate(-20 ${x} ${y})`} />
              <path d={`M${x + 3} ${y - 1}v-10q4 1 4 5`} fill="none" />
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}
