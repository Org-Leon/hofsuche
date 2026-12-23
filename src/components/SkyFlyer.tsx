import type { ReactNode } from 'react';
import type { ResolvedSkyScene } from '../core/skyScene';
import { Face } from './CompanionArt';
import { SleighArt } from './SleighArt';

const INK = 'var(--contour)';
const SHINE = 'var(--art-shine)';

function HotAirBalloon() {
  return (
    <svg viewBox="0 0 90 120">
      <g className="flyer-swing" stroke={INK} strokeLinejoin="round">
        <path d="M31 78l5 20M59 78l-5 20M45 82v16" strokeWidth="1.8" />
        <path d="M45 4c24 0 36 17 36 35 0 19-16 30-22 41H31C25 69 9 58 9 39 9 21 21 4 45 4Z" fill="var(--art-red)" strokeWidth="2.6" />
        <path d="M45 4C32 8 26 22 26 39c0 18 8 30 11 41h16c3-11 11-23 11-41C64 22 58 8 45 4Z" fill="var(--art-gold)" strokeWidth="2" />
        <path d="M45 4c-6 6-8 18-8 35 0 18 3 30 5 41h6c2-11 5-23 5-41 0-17-2-29-8-35Z" fill="var(--art-snow)" strokeWidth="1.8" />
        <path d="M17 34q2-13 9-19" fill="none" stroke={SHINE} strokeWidth="4" strokeLinecap="round" />
        <path d="M31 78h28v5H31Z" fill="var(--art-teal)" strokeWidth="2" />
        <path d="M33 97h24l-3 18H36Z" fill="var(--art-ginger)" strokeWidth="2.4" />
        <path d="M34 104h22M35 110h20M41 98v16M49 98v16" stroke="var(--art-wood-dark)" strokeWidth="1.5" />
      </g>
      <Face x={45} y={40} gap={8} size={2.8} />
    </svg>
  );
}

/** Eine Katze mit Schirm lässt sich vom Wind tragen */
function UmbrellaCat() {
  return (
    <svg viewBox="0 0 90 120">
      <g className="flyer-swing" stroke={INK} strokeLinejoin="round">
        <path d="M45 10v72" strokeWidth="5" /><path d="M45 12v68" stroke="var(--art-metal)" strokeWidth="1.9" />
        <path d="M6 42Q10 10 45 9t39 33q-6-6-13 0-6-6-13 0-6-7-13-7t-13 7q-7-6-13 0-7-6-13 0Z" fill="var(--art-red)" strokeWidth="2.6" />
        <path d="M45 9Q30 20 32 42q6-7 13-7t13 7Q60 20 45 9Z" fill="var(--art-snow)" strokeWidth="2" />
        <path d="M14 32q4-10 13-14" fill="none" stroke={SHINE} strokeWidth="3" strokeLinecap="round" />
        <path className="flyer-legs" d="M54 104q12 6 20-2" fill="none" strokeWidth="7" strokeLinecap="round" />
        <path className="flyer-legs" d="M54 104q12 6 20-2" fill="none" stroke="var(--room-cat)" strokeWidth="3" strokeLinecap="round" />
        <path d="M36 80q10-6 18 0 6 14 4 26-1 10-7 10l-2-8h-6l-2 8q-7 0-8-10-2-14 3-26Z" fill="var(--room-cat)" strokeWidth="2.4" />
        <path d="M39 84L43 70M52 84l-5-12" strokeWidth="6.5" strokeLinecap="round" /><path d="M39 84L43 70M52 84l-5-12" stroke="var(--room-cat)" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M30 78l1-9 6 4q8-3 16 0l6-4 1 9q3 13-15 14T30 78Z" fill="var(--room-cat)" strokeWidth="2.4" />
      </g>
      <Face x={45} y={81} gap={6} size={2.3} />
    </svg>
  );
}

function Geese() {
  return (
    <svg viewBox="0 0 170 80">
      {[{ x: 104, y: 30, s: 1 }, { x: 56, y: 12, s: 0.86 }, { x: 50, y: 50, s: 0.86 }, { x: 6, y: 0, s: 0.72 }, { x: 0, y: 62, s: 0.72 }].map(({ x, y, s }, i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`} stroke={INK} strokeWidth="2.3" strokeLinejoin="round">
          <path className="flyer-wing" style={{ animationDelay: `${i * -0.13}s` }} d="M20 12Q14-6 4-10q18-2 26 21Z" fill="var(--art-snow-shade)" />
          <path d="M4 13q8-6 22-4l22-7q5-3 9 1-3 4-8 4L34 18q-14 6-30-5Z" fill="var(--art-snow)" />
          <path d="M57 2l8 2-8 2Z" fill="var(--art-orange)" strokeWidth="1.7" />
          <circle cx="53" cy="2.5" r="1.3" fill={INK} stroke="none" />
          <path className="flyer-wing" style={{ animationDelay: `${i * -0.13}s` }} d="M18 12Q16-4 8-14q18 4 22 26-6 4-12 0Z" fill="var(--art-snow)" />
        </g>
      ))}
    </svg>
  );
}

function BannerPlane() {
  return (
    <svg viewBox="0 0 230 70">
      <path d="M118 34h34" stroke={INK} strokeWidth="1.8" />
      <g className="flyer-banner" stroke={INK} strokeWidth="2.2" strokeLinejoin="round">
        {['--art-pink', '--art-gold', '--art-teal', '--art-blue', '--art-pink', '--art-gold'].map((color, i) => (
          <path key={i} d={`M${4 + i * 19} ${24 + (i % 2) * 2}h18l-9 21Z`} fill={`var(${color})`} />
        ))}
        <path d="M2 24q58 5 118 2" fill="none" />
      </g>
      <g stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
        <path d="M150 34l-8-18h10l10 13Z" fill="var(--art-gold)" />
        <path d="M148 34q10-9 32-9h22q14 1 14 12t-14 11h-24q-22-3-30-14Z" fill="var(--art-red)" />
        <path d="M184 25q2-11 11-11t10 12Z" fill="var(--art-blue-light)" />
        <path d="M170 38h28q4 3-1 6h-32q-6-4 5-6Z" fill="var(--art-gold)" />
        <ellipse className="flyer-prop" cx="220" cy="37" rx="2.8" ry="15" fill="var(--art-metal)" />
        <path d="M158 32q9-4 18-4" fill="none" stroke={SHINE} strokeLinecap="round" />
      </g>
    </svg>
  );
}

const FLYERS: Record<ResolvedSkyScene, { Art: () => ReactNode; className: string }> = {
  christmas: { Art: SleighArt, className: 'is-sleigh' },
  sunny: { Art: HotAirBalloon, className: 'is-slow' },
  rain: { Art: UmbrellaCat, className: 'is-slow' },
  autumn: { Art: Geese, className: 'is-wide' },
  birthday: { Art: BannerPlane, className: 'is-wide' },
};

/** Zieht ab und zu hinter der App über den Himmel */
export function SkyFlyer({ scene }: { scene: ResolvedSkyScene }) {
  const { Art, className } = FLYERS[scene];
  return (
    <span key={scene} className={`sky-flyer ${className}`}>
      <Art />
    </span>
  );
}
