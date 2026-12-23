import type { CSSProperties } from 'react';

const INK = 'var(--contour)';
const SHINE = 'var(--art-shine)';
const SHADE = 'var(--art-shade)';

/** Vier Beine im Galopp; hinten liegende dunkler */
const LEGS = [
  { d: 'M17 38l-7 9-7 1', hoof: 'M4.5 47.8l-1.5.2', back: true, group: 'b' },
  { d: 'M47 37l10 7 7-3', hoof: 'M62.7 41.6l1.3-.6', back: true, group: 'a' },
  { d: 'M21 39l-3 11-8 4', hoof: 'M11.4 53.3L10 54', back: false, group: 'a' },
  { d: 'M44 38l5 11 9 1', hoof: 'M56.5 49.8l1.5.2', back: false, group: 'b' },
] as const;

function FlyingReindeer({ x, y, delay, rudolph = false }: { x: number; y: number; delay: number; rudolph?: boolean }) {
  const antler = 'M59 9Q53 2 55-9M55-1Q48-3 46-10M57 4Q50 4 47 0';
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="sleigh-deer" style={{ animationDelay: `${delay}s` } as CSSProperties} strokeLinejoin="round">
        {LEGS.map(({ d, hoof, back, group }) => (
          <g key={d} className={`sleigh-leg sleigh-leg-${group}`} fill="none" strokeLinecap="round">
            <path d={d} stroke={INK} strokeWidth="6.8" />
            <path d={d} stroke={back ? 'var(--art-antler)' : 'var(--art-fur)'} strokeWidth="3.2" />
            <path d={hoof} stroke="var(--art-wood-dark)" strokeWidth="3.4" />
          </g>
        ))}
        {/* Schwanz, Rumpf mit hellem Bauch, Hals */}
        <path d="M9 25q-8-3-7-10 7 0 11 7Z" fill="var(--art-snow)" stroke={INK} strokeWidth="2.1" />
        <path d="M8 31q0-13 16-13 12 0 19 2 5-4 9-12l14 7q-6 8-9 18-4 10-18 9-10 2-20 1Q8 41 8 31Z" fill="var(--art-fur)" stroke={INK} strokeWidth="2.5" />
        <path d="M14 39q18 4 32-1 6-3 9-12 1 14-9 16-22 4-32-3Z" fill="var(--art-fur-light)" />
        <path d="M51 22q4 1 6 5l3-7q-3-4-6-4Z" fill="var(--art-fur-light)" />
        <path d="M18 23h1M25 22h1M22 27h1" stroke="var(--art-fur-light)" strokeWidth="2.6" strokeLinecap="round" />
        {/* Geschirr mit Decke und Glöckchen */}
        <path d="M22 19q8-1 15 1l1 14q-9 2-17 0Z" fill="var(--art-red)" stroke={INK} strokeWidth="2" />
        <path d="M21.5 31q8 2 16.5 0" fill="none" stroke="var(--art-gold)" strokeWidth="2.4" />
        <path d="M29.5 22l1.2 2.5 2.7.4-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.4Z" fill="var(--art-gold)" />
        <path d="M46 19q3 9 11 11" fill="none" stroke={INK} strokeWidth="5.4" strokeLinecap="round" />
        <path d="M46 19q3 9 11 11" fill="none" stroke="var(--art-green)" strokeWidth="2.6" strokeLinecap="round" />
        <g fill="var(--art-gold)" stroke={INK} strokeWidth="1.3">
          <circle cx="47.5" cy="24" r="2.2" /><circle cx="51" cy="28.5" r="2.2" /><circle cx="56.5" cy="31" r="2.2" />
        </g>
        {/* Geweih, Ohr und Kopf */}
        <g fill="none" strokeLinecap="round">
          <path d={antler} stroke={INK} strokeWidth="5" />
          <path d={antler} stroke="var(--art-antler)" strokeWidth="2.2" />
          <path d="M64 8Q63 0 67-8M65 1l6-3" stroke={INK} strokeWidth="5" />
          <path d="M64 8Q63 0 67-8M65 1l6-3" stroke="var(--art-antler)" strokeWidth="2.2" />
        </g>
        <path className="sleigh-ear" d="M57 12q-8-1-11 3 6 5 12 1Z" fill="var(--art-fur)" stroke={INK} strokeWidth="1.9" />
        <path d="M56 13q2-7 10-6 7 1 10 6 7 1 7 6-1 5-9 5-7 2-13-1-6-4-5-10Z" fill="var(--art-fur)" stroke={INK} strokeWidth="2.4" />
        <path d="M73 15q9-1 9 4-1 4-8 4-4-3-1-8Z" fill="var(--art-fur-light)" />
        <path d="M74 21q3 1 6-.5" fill="none" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
        <g className="anim-blink">
          <ellipse cx="68.5" cy="13.5" rx="1.8" ry="2.3" fill={INK} />
          <circle cx="69.2" cy="12.6" r=".7" fill="var(--art-snow)" />
        </g>
        <path d="M62 9q-1 7 3 13" fill="none" stroke="var(--art-red)" strokeWidth="2" />
        {rudolph && <circle className="sleigh-nose" cx="83" cy="17" r="10" fill="var(--art-red-light)" opacity="0.5" />}
        <ellipse cx="82.5" cy="17" rx={rudolph ? 3.8 : 2.7} ry={rudolph ? 3.5 : 2.4} fill={rudolph ? 'var(--art-red)' : 'var(--art-dark)'} stroke={INK} strokeWidth="1.5" />
        <circle cx="81.6" cy="15.9" r=".9" fill={SHINE} />
      </g>
    </g>
  );
}

function Santa() {
  return (
    <g strokeLinejoin="round" stroke={INK}>
      {/* Mantel mit Pelzkante, Gürtel */}
      <path d="M79 70q-4-26 15-29 19 1 18 29Z" fill="var(--art-red)" strokeWidth="2.5" />
      <path d="M104 45q8 8 7 25h-9q5-14 2-25Z" fill={SHADE} stroke="none" />
      <path d="M94 44q5 12 3 26" fill="none" stroke="var(--art-snow)" strokeWidth="5" />
      <path d="M80 60q16 5 31-1v6q-15 5-32 1Z" fill="var(--art-dark)" strokeWidth="1.9" />
      <rect x="92" y="58.5" width="9" height="8" rx="1.5" fill="var(--art-gold)" strokeWidth="1.7" />
      {/* Kopf, Mütze, Bart */}
      <circle cx="95" cy="30" r="11" fill="var(--art-skin)" strokeWidth="2.3" />
      <path d="M85 32q-3 13 5 18 7 5 13 0 7-6 4-18-2 5-6 4-3-3-6 0-3-2-5 0-3 0-5-4Z" fill="var(--art-snow)" strokeWidth="2.2" />
      <path d="M88 43q3 4 6 5M101 42q-1 4-4 6" fill="none" stroke="var(--art-snow-shade)" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M92 40q4 4 8 0Z" fill="var(--art-red-dark)" strokeWidth="1.3" />
      <path d="M97.5 34.5q-7-1-9 4 7 2 9-2 3 4 9 1-2-4-9-3Z" fill="var(--art-snow)" strokeWidth="1.5" />
      <circle cx="98.5" cy="33" r="2.5" fill="var(--art-pink-light)" strokeWidth="1.4" />
      <g className="anim-blink" fill={INK} stroke="none"><circle cx="93" cy="28.5" r="1.6" /><circle cx="102" cy="28.5" r="1.6" /></g>
      <circle cx="90" cy="33" r="2.2" fill="var(--art-blush)" stroke="none" />
      <g className="sleigh-hat">
        <path d="M84 22Q82 4 65 9q-4 2-3 7 8-3 12 8Z" fill="var(--art-red)" strokeWidth="2.2" />
        <path d="M84 23Q86 7 98 10q9 3 9 13Z" fill="var(--art-red)" strokeWidth="2.3" />
        <path d="M84 21Q80 10 70 11q12-7 26-1 4 2 5 6-9-6-17 5Z" fill="var(--art-red)" stroke="none" />
        <path d="M89 14q3-3 7-2" fill="none" stroke={SHINE} strokeWidth="1.9" strokeLinecap="round" />
        <circle cx="62" cy="17" r="4.6" fill="var(--art-snow)" strokeWidth="1.9" />
      </g>
      <path d="M83 21q12-5 25 0 3 1 2 4t-4 2q-11-4-22 0-3 1-4-2t3-4Z" fill="var(--art-snow)" strokeWidth="2.1" />
    </g>
  );
}

/** Prall gefüllter Sack: Teddy, Zuckerstange und Päckchen schauen heraus */
function Sack() {
  const cane = 'M52 40V20q0-8 7-8t7 7';
  return (
    <g className="sleigh-sack" strokeLinejoin="round" stroke={INK}>
      <g fill="none" strokeLinecap="round">
        <path d={cane} strokeWidth="8.4" />
        <path d={cane} stroke="var(--art-snow)" strokeWidth="4.6" />
        <path d={cane} stroke="var(--art-red)" strokeWidth="4.6" strokeDasharray="3.5 4" strokeLinecap="butt" />
      </g>
      <g strokeWidth="2">
        <path d="M12 24l15-4 4 16-15 4Z" fill="var(--art-teal)" />
        <path d="M18.5 22.3l4-1 4 16-4 1Z" fill="var(--art-gold)" strokeWidth="1.5" />
        <path d="M20 21q-9-5-8-9 5-2 8 9 1-11 7-11 4 4-7 11Z" fill="var(--art-gold)" strokeWidth="1.7" />
        <circle cx="33.5" cy="19" r="3.8" fill="var(--art-ginger)" /><circle cx="46" cy="19" r="3.8" fill="var(--art-ginger)" />
        <circle cx="40" cy="26" r="9" fill="var(--art-ginger)" />
        <ellipse cx="40" cy="29" rx="4" ry="3" fill="var(--art-fur-light)" strokeWidth="1.3" />
        <path d="M40 28.2v1.2M36.6 24v.6M43.4 24v.6" strokeWidth="2.4" strokeLinecap="round" />
      </g>
      <path d="M12 38q22-8 46 0 14 18 5 36H9q-9-18 3-36Z" fill="var(--art-ginger-light)" strokeWidth="2.5" />
      <path d="M52 41q14 14 8 32H46q12-14 6-32Z" fill={SHADE} stroke="none" />
      <path d="M11 36q24-9 48 0 4 2 1 5-25-6-50 0-3-3 1-5Z" fill="var(--art-ginger)" strokeWidth="2.2" />
      <path d="M18 46q-4 8-4 15M27 44q-2 5-2 10" fill="none" stroke={SHINE} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M36 47l2.6 5.3 5.9.8-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.8Z" fill="var(--art-red)" strokeWidth="1.7" />
    </g>
  );
}

/** Weihnachtsschlitten: Rudolf und zwei Rentiere ziehen, der Weihnachtsmann lenkt */
export function SleighArt() {
  return (
    <svg viewBox="0 0 420 116">
      {/* Sternenstaub hinter den Kufen */}
      <path d="M-46 96q26-14 60-2" fill="none" stroke="var(--art-gold-light)" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 9" />
      <g fill="var(--art-gold)" stroke={INK} strokeWidth="1.2" strokeLinejoin="round">
        {[{ x: -38, y: 78, s: 1 }, { x: -18, y: 98, s: 0.75 }, { x: -58, y: 94, s: 0.7 }, { x: -6, y: 74, s: 0.6 }, { x: -76, y: 82, s: 0.55 }].map(({ x, y, s }, i) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
            <path className="sleigh-dust" style={{ animationDelay: `${i * -0.31}s` }} d="M0-9l2.4 6.3L9 0 2.4 2.7 0 9-2.4 2.7-9 0l6.6-2.7Z" />
          </g>
        ))}
      </g>

      {/* Ab und zu fällt ein Päckchen */}
      <g className="sleigh-drop" stroke={INK} strokeWidth="2" strokeLinejoin="round">
        <path d="M8 84h15v13H8Z" fill="var(--art-green-mid)" /><path d="M13.5 84h4v13h-4Z" fill="var(--art-red)" strokeWidth="1.4" />
        <path d="M15.5 84q-8-4-6-8 4-1 6 8 2-9 6-8 2 4-6 8Z" fill="var(--art-red)" strokeWidth="1.5" />
      </g>

      {/* Zugleine */}
      <path className="sleigh-reins" d="M134 86Q160 78 176 72T262 62 352 52" fill="none" stroke="var(--art-wood-dark)" strokeWidth="2.6" />
      <FlyingReindeer x={148} y={42} delay={0} />
      <FlyingReindeer x={232} y={32} delay={-0.21} />
      <FlyingReindeer x={316} y={22} delay={-0.42} rudolph />

      <g className="sleigh-body" strokeLinejoin="round" stroke={INK}>
        <Sack />
        <Santa />

        {/* Kufen mit Streben */}
        <g fill="none" strokeLinecap="round">
          <path d="M30 88l-4 15M62 91l-2 13M96 91l4 12" strokeWidth="6" />
          <path d="M30 88l-4 15M62 91l-2 13M96 91l4 12" stroke="var(--art-gold)" strokeWidth="2.4" />
          <path d="M4 98q2 7 14 7h94q26 0 29-19 1-9-7-9t-6 7" strokeWidth="7.4" />
          <path d="M4 98q2 7 14 7h94q26 0 29-19 1-9-7-9t-6 7" stroke="var(--art-gold)" strokeWidth="3.4" />
        </g>

        {/* Rumpf mit hochgezogener Lehne und geschwungenem Bug */}
        <path d="M4 52q-9-7-2-12 9-4 13 8 5 12 20 14h50q17 0 25-9 5-7 13-4 9 4 5 15-7 27-38 28H36Q9 91 4 52Z" fill="var(--art-red)" strokeWidth="2.8" />
        <path d="M126 58q3 5 1 10-7 23-37 24H38q-17-1-26-16 36 14 72 7 32-6 42-25Z" fill={SHADE} stroke="none" />
        <path d="M5 45q4-4 7 4 6 15 23 17h51q18 0 27-10 4-5 9-4" fill="none" strokeWidth="6.4" strokeLinecap="round" />
        <path d="M5 45q4-4 7 4 6 15 23 17h51q18 0 27-10 4-5 9-4" fill="none" stroke="var(--art-gold)" strokeWidth="3" strokeLinecap="round" />
        <path d="M22 86q30 5 68 0 20-4 28-18" fill="none" stroke="var(--art-gold)" strokeWidth="2.2" strokeLinecap="round" />
        <g stroke="var(--art-snow)" strokeWidth="2" strokeLinecap="round">
          {[32, 62, 92].map((x) => (
            <path key={x} d={`M${x} 70.5v12M${x - 5.2} 73.5l10.4 6M${x + 5.2} 73.5l-10.4 6`} />
          ))}
        </g>
        <path d="M11 62q3 9 10 14" fill="none" stroke={SHINE} strokeWidth="3" strokeLinecap="round" />

        {/* Laterne am Bug */}
        <circle className="anim-halo" cx="127" cy="40" r="13" fill="var(--art-glow)" stroke="none" />
        <path d="M122 34h10l2 13h-14Z" fill="var(--art-flame)" strokeWidth="2" />
        <path d="M121 34q6-8 12 0ZM119 47h16v3h-16Z" fill="var(--art-gold)" strokeWidth="1.8" />

        {/* Zügel und winkender Arm */}
        <path d="M112 58Q140 52 194 64" fill="none" stroke="var(--art-wood-dark)" strokeWidth="2.2" />
        <path d="M100 50q4 9 12 9" fill="none" strokeWidth="11" strokeLinecap="round" />
        <path d="M100 50q4 9 12 9" fill="none" stroke="var(--art-red)" strokeWidth="6.4" strokeLinecap="round" />
        <circle cx="114.5" cy="58.5" r="4.6" fill="var(--art-green)" strokeWidth="1.9" />
        <g className="sleigh-wave">
          <path d="M84 50Q74 46 72 34" fill="none" strokeWidth="11" strokeLinecap="round" />
          <path d="M84 50Q74 46 72 34" fill="none" stroke="var(--art-red)" strokeWidth="6.4" strokeLinecap="round" />
          <path d="M67.5 34.5l9-1.5" stroke="var(--art-snow)" strokeWidth="4" strokeLinecap="round" />
          <path d="M66 32q-6-1-5-4 2-1 5 1-1-8 5-8 6 0 5.5 8l-1 4Z" fill="var(--art-green)" strokeWidth="1.9" />
        </g>
      </g>
    </svg>
  );
}
