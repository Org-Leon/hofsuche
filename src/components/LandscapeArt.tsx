import { useId } from 'react';
import type { ResolvedSkyScene } from '../core/skyScene';
import { Flame, Holly } from './CompanionArt';
import { CatArt } from './room/RoomDecorArt';

const INK = 'var(--contour)';
const SHINE = 'var(--art-shine)';
const SHADE = 'var(--art-shade)';

/** Euer Haus von außen – dasselbe wie im Zimmer. Beim Antippen geht die Tür auf. */
export function HouseArt({ scene, open }: { scene: ResolvedSkyScene; open: number }) {
  const snowy = scene === 'christmas';
  const day = scene === 'sunny' || scene === 'birthday';
  const clip = useId();
  return (
    <svg viewBox="0 0 170 146" aria-hidden="true">
      <g className="land-smoke" fill="var(--art-snow)" stroke={INK} strokeWidth="2">
        <circle cx="122" cy="10" r="6" />
        <circle cx="129" cy="-2" r="8" />
      </g>
      <g stroke={INK} strokeLinejoin="round">
        <path d="M113 48V20h18v42Z" fill="var(--art-terra)" strokeWidth="2.6" />
        <path d="M114 30h8M122 38h8M114 46h8" strokeWidth="1.5" />
        <rect x="110" y="15" width="24" height="7" rx="2" fill={snowy ? 'var(--art-snow)' : 'var(--art-terra-light)'} strokeWidth="2.4" />

        <path d="M26 62h118v80H26Z" fill="var(--art-cream)" strokeWidth="2.8" />
        <path d="M118 62h24.5v78H118Z" fill={SHADE} stroke="none" />
        <path d="M85 18L144 66H26Z" fill="var(--art-cream)" strokeWidth="2.6" />
        <path d="M28 124h116M34 132h12M126 131h14M50 126.5v5M132 126v5" stroke="var(--art-ginger-light)" strokeWidth="2" strokeLinecap="round" />

        <path d="M85 4L8 64q-3 3 0 6t7 1L85 18l70 53q4 2 7-1t0-6Z" fill={snowy ? 'var(--art-snow)' : 'var(--art-red)'} strokeWidth="2.8" />
        {snowy ? (
          <path d="M15 72q-1 9 3 9t3-13M32 59q0 7 3 7t3-11M136 57q0 9 3 9t3-5M152 69q0 8 3 8t3-7" fill="var(--art-snow)" strokeWidth="2.2" />
        ) : (
          <path d="M85 11L17 63M85 11l68 52" fill="none" stroke="var(--art-red-light)" strokeWidth="2.4" strokeLinecap="round" />
        )}
        <circle cx="85" cy="42" r="10" fill={day ? 'var(--art-blue-light)' : 'var(--art-flame)'} strokeWidth="2.6" />
        <path d="M85 32v20M75 42h20" strokeWidth="2" />

        {/* Fenster mit Blumenkasten */}
        {[34, 110].map((x) => (
          <g key={x}>
            <rect className={day ? undefined : 'land-lit'} x={x} y="80" width="26" height="28" rx="3" fill={day ? 'var(--art-blue-light)' : 'var(--art-flame)'} strokeWidth="2.6" />
            <path d={`M${x + 13} 80v28M${x} 93h26`} strokeWidth="2.2" />
            <path d={`M${x + 1} 81h7q0 9-7 12ZM${x + 25} 81h-7q0 9 7 12Z`} fill="var(--art-pink-light)" strokeWidth="1.6" />
            <g fill={snowy ? 'var(--art-snow)' : 'var(--art-green-mid)'} strokeWidth="1.8">
              <circle cx={x + 5} cy="108" r="4.5" /><circle cx={x + 13} cy="106.5" r="5" /><circle cx={x + 21} cy="108" r="4.5" />
            </g>
            {!snowy && (
              <g fill="var(--art-pink)" strokeWidth="1.3">
                <circle cx={x + 6} cy="105" r="2.4" /><circle cx={x + 19} cy="105" r="2.4" />
              </g>
            )}
            <rect x={x - 3} y="109" width="32" height="8" rx="2.5" fill="var(--art-wood)" strokeWidth="2.2" />
          </g>
        ))}

        {/* Tür: dahinter wartet die Katze */}
        <path d="M68 142V98q0-15 17-15t17 15v44Z" fill="var(--art-wood-dark)" strokeWidth="2.8" />
        <clipPath id={clip}><path d="M69 141V98q0-14 16-14t16 14v43Z" /></clipPath>
        <g clipPath={`url(#${clip})`}>
          <path d="M69 141V98q0-14 16-14t16 14v43Z" fill="var(--art-flame)" stroke="none" />
          <svg x="66" y="96" width="58" height="47" viewBox="0 0 84 68">
            <CatArt scene={scene} purr={open} />
          </svg>
        </g>
        <g className="land-door">
          <path d="M68 142V98q0-15 17-15t17 15v44Z" fill="var(--art-teal)" strokeWidth="2.8" />
          <path d="M75 137v-37q0-9 10-9t10 9v37Z" fill="none" stroke={SHADE} strokeWidth="2.4" />
          <circle cx="96" cy="117" r="2.3" fill="var(--art-gold)" strokeWidth="1.5" />
          {snowy ? (
            <g>
              <circle cx="85" cy="104" r="7.5" fill="none" strokeWidth="7.5" />
              <circle cx="85" cy="104" r="7.5" fill="none" stroke="var(--art-green-mid)" strokeWidth="4" strokeDasharray="3 1.5" />
              <path d="M85 112l-5 4v-7ZM85 112l5 4v-7Z" fill="var(--art-red)" strokeWidth="1.5" />
            </g>
          ) : (
            <path d="M85 110q-9-6-6-11 4-3 6 1 2-4 6-1 3 5-6 11Z" fill="var(--art-red)" strokeWidth="1.7" />
          )}
        </g>
        <path d="M60 142h50v5H60Z" fill="var(--art-metal)" strokeWidth="2.3" />
      </g>
    </svg>
  );
}

/** Baum der Jahreszeit */
export function TreeArt({ scene, variant = 0 }: { scene: ResolvedSkyScene; variant?: number }) {
  if (scene === 'christmas') {
    return (
      <svg viewBox="0 0 80 120" aria-hidden="true">
        <g className="land-tree" stroke={INK} strokeWidth="2.6" strokeLinejoin="round">
          <path d="M35 98h10v18H35Z" fill="var(--art-wood)" />
          <path d="M40 46Q34 70 8 92q8 11 18 5 7 9 15 3 8 6 15-3 9 6 16-5Q46 70 40 46Z" fill="var(--art-green-dark)" />
          <path d="M40 26Q34 48 14 66q7 9 14 4 6 7 12 2 7 5 13-2 7 4 13-4Q46 48 40 26Z" fill="var(--art-green)" />
          <path d="M40 4Q36 26 21 40q5 7 10 3 5 6 9 2 5 4 9-2 6 3 10-3Q44 26 40 4Z" fill="var(--art-green-mid)" />
          <path d="M40 5q-2 10-7 18 4 4 7 0 4 4 8 0-6-8-8-18ZM30 58q-7 9-14 9M52 60q6 7 12 6M24 88q-6 5-13 5M56 88q6 5 13 4" fill="var(--art-snow)" stroke="var(--art-snow)" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      </svg>
    );
  }
  const crown =
    scene === 'autumn'
      ? (['--art-orange', '--art-orange-light', '--art-orange-dark'] as const)
      : scene === 'birthday' && variant % 2
        ? (['--art-pink', '--art-pink-light', '--art-pink'] as const)
        : (['--art-green-mid', '--art-green-light', '--art-green'] as const);
  return (
    <svg viewBox="0 0 80 120" aria-hidden="true">
      <g className="land-tree" stroke={INK} strokeWidth="2.6" strokeLinejoin="round">
        <path d="M34 116q3-14 2-34l-9-11M46 116q-3-14-2-34l8-9" fill="none" strokeWidth="5" strokeLinecap="round" />
        <path d="M33 117q4-14 3-38h8q-1 24 3 38Z" fill="var(--art-wood)" />
        <path d="M40 6q15-2 20 11 14 3 13 18 7 13-5 22-6 13-22 9-8 6-17 0-15 2-19-11Q0 45 8 33q0-13 13-15 5-12 19-12Z" fill={`var(${crown[0]})`} />
        <path d="M72 36q5 12-6 19-6 12-20 8-6 5-14 2 28-2 40-29Z" fill={SHADE} stroke="none" />
        <path d="M19 32q4-9 12-10M36 16q4-3 9-2" fill="none" stroke={`var(${crown[1]})`} strokeWidth="4" strokeLinecap="round" />
        {scene === 'autumn' && <path d="M24 46l4 4M46 34l4-3M54 48l3 4M34 40l-3 3" stroke="var(--art-gold)" strokeWidth="3.4" strokeLinecap="round" />}
        {scene !== 'autumn' && variant % 2 === 0 && (
          <g fill="var(--art-red)" strokeWidth="1.7">
            <circle cx="24" cy="46" r="4" /><circle cx="46" cy="34" r="4" /><circle cx="55" cy="52" r="4" />
          </g>
        )}
      </g>
      {scene === 'autumn' && (
        <g stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
          <path className="land-leaf" d="M22 66q8 0 8 8-8 0-8-8Z" fill="var(--art-orange)" />
          <path className="land-leaf land-leaf-2" d="M54 62q8 0 8 8-8 0-8-8Z" fill="var(--art-gold)" />
        </g>
      )}
    </svg>
  );
}

/** Lattenzaun, in Weihnachten mit Schneehauben und Lichterkette */
export function FenceArt({ scene }: { scene: ResolvedSkyScene }) {
  const slats = [6, 24, 42, 60, 78, 96];
  const snowy = scene === 'christmas';
  const lights = ['--art-gold-light', '--art-red-light', '--art-green-light', '--art-blue-light', '--art-gold-light'];
  return (
    <svg viewBox="0 0 114 50" aria-hidden="true">
      <g stroke={INK} strokeWidth="2.3" strokeLinejoin="round">
        <path d="M0 19h114v6H0ZM0 35h114v6H0Z" fill="var(--art-wood)" />
        {slats.map((x) => (
          <path key={x} d={`M${x} 48V13l6-7 6 7v35Z`} fill="var(--art-cream)" />
        ))}
        {snowy && slats.map((x) => <path key={x} d={`M${x - 1} 15l7-10 7 10q-3 4-6 1-4 4-8-1Z`} fill="var(--art-snow)" strokeWidth="2" />)}
        {snowy && <path d="M4 26q14 12 26 0t26 0 26 0 28 0" fill="none" strokeWidth="1.7" />}
      </g>
      {snowy &&
        lights.map((color, i) => (
          <circle key={i} className={`garland-bulb-${'abc'[i % 3]}`} cx={11 + i * 23} cy={i % 2 ? 29 : 32} r="4" fill={`var(${color})`} stroke={INK} strokeWidth="1.6" />
        ))}
    </svg>
  );
}

/** Blickfang neben dem Haus: Laterne, Briefkasten, Pfützenschild, Baumstumpf oder Geschenkestapel */
export function PropArt({ scene }: { scene: ResolvedSkyScene }) {
  if (scene === 'christmas') {
    return (
      <svg viewBox="0 0 50 110" aria-hidden="true">
        <circle className="anim-halo" cx="25" cy="26" r="30" fill="var(--art-glow)" />
        <g stroke={INK} strokeWidth="2.5" strokeLinejoin="round">
          <path d="M22 42h6v58h-6Z" fill="var(--art-dark)" />
          <path d="M14 106q0-8 11-8t11 8Z" fill="var(--art-dark)" />
          <path d="M14 14h22l-4 28H18Z" fill="var(--art-flame)" />
          <path d="M25 14v28" strokeWidth="1.7" />
          <path d="M9 16q4-12 16-12t16 12q-3 4-7 0-5 5-9 0-5 5-9 0-4 4-7 0Z" fill="var(--art-snow)" />
        </g>
        <g transform="translate(14 -6) scale(.5)"><Flame x={22} y={92} /></g>
        <Holly x={25} y={52} scale={0.8} />
      </svg>
    );
  }
  if (scene === 'autumn') {
    return (
      <svg viewBox="0 0 80 60" aria-hidden="true">
        <g stroke={INK} strokeWidth="2.5" strokeLinejoin="round">
          <path d="M12 18q4 22-6 36 14-3 18 2 14-5 30 0 6-6 18-3-10-14-6-35Z" fill="var(--art-wood)" />
          <path d="M22 30q2 10-1 16M58 28q-2 10 2 18" fill="none" stroke="var(--art-wood-dark)" strokeLinecap="round" />
          <ellipse cx="39" cy="18" rx="28" ry="9" fill="var(--art-ginger-light)" />
          <ellipse cx="39" cy="18" rx="17" ry="5" fill="none" stroke="var(--art-wood)" strokeWidth="2" />
        </g>
      </svg>
    );
  }
  if (scene === 'birthday') {
    return (
      <svg viewBox="0 0 80 74" aria-hidden="true">
        <g stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
          <path d="M6 40h42v30H6Z" fill="var(--art-teal)" /><path d="M22 40h10v30H22Z" fill="var(--art-gold)" />
          <path d="M44 50h32v20H44Z" fill="var(--art-pink)" /><path d="M44 57h32v6H44Z" fill="var(--art-snow)" />
          <path d="M14 18h28v22H14Z" fill="var(--art-gold)" /><path d="M25 18h7v22h-7Z" fill="var(--art-red)" />
          <path d="M28 18q-12-14-15-6 0 6 15 6Q40 4 43 12q0 6-15 6Z" fill="var(--art-red)" />
          <path d="M60 50q-9-10-11-4 0 4 11 4 9-10 11-4 0 4-11 4Z" fill="var(--art-snow)" />
        </g>
      </svg>
    );
  }
  // Briefkasten mit Fähnchen
  return (
    <svg viewBox="0 0 60 90" aria-hidden="true">
      <g stroke={INK} strokeWidth="2.5" strokeLinejoin="round">
        <path d="M26 44h8v42h-8Z" fill="var(--art-wood)" />
        <path d="M8 22q0-14 13-14h20q13 0 13 14v24H8Z" fill="var(--art-red)" />
        <path d="M8 22q0-14 13-14 12 0 12 14v24H8Z" fill="var(--art-red-light)" />
        <path d="M14 27h13" strokeWidth="3" strokeLinecap="round" />
        <path d="M20 30v8M14 34q6 6 12 0" fill="none" stroke="var(--art-snow)" strokeWidth="1.9" strokeLinecap="round" />
        <path className="land-flag" d="M43 32V12h12v8H46v12Z" fill="var(--art-gold)" />
        <path d="M14 18q1-6 7-6" fill="none" stroke={SHINE} strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Kleinkram auf dem Boden, je Szene drei Varianten */
export function GroundBitArt({ scene, variant }: { scene: ResolvedSkyScene; variant: number }) {
  const kind = variant % 3;
  const tuft = (
    <g fill="none" strokeLinecap="round">
      <path d="M12 26L7 15M16 26V11M20 26l5-11" stroke={INK} strokeWidth="5.6" />
      <path d="M12 26L7 15M16 26V11M20 26l5-11" stroke="var(--art-green-light)" strokeWidth="2.4" />
    </g>
  );
  let art = tuft;
  if (scene === 'christmas') {
    art =
      kind === 0 ? (
        <path d="M2 26q3-11 12-9 6-7 11 1 6 1 6 8Z" fill="var(--art-snow)" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      ) : kind === 1 ? (
        <path className="anim-twinkle" d="M16 8v16M9 12l14 8M23 12L9 20" stroke="var(--art-blue-light)" strokeWidth="2.4" strokeLinecap="round" />
      ) : (
        <g fill="var(--art-snow-shade)"><ellipse cx="9" cy="22" rx="4" ry="2" /><ellipse cx="22" cy="18" rx="4" ry="2" /></g>
      );
  } else if (scene === 'rain' && kind !== 0) {
    art = (
      <g fill="none" strokeWidth="2">
        <ellipse cx="16" cy="22" rx="14" ry="5" fill="var(--art-blue-light)" stroke={INK} />
        <ellipse className="land-ripple" cx="16" cy="22" rx="8" ry="2.7" stroke="var(--art-snow)" />
      </g>
    );
  } else if (scene === 'autumn' && kind !== 0) {
    art = (
      <g stroke={INK} strokeWidth="1.8" strokeLinejoin="round">
        <path d="M4 24q2-10 12-8 0 9-12 8Z" fill={kind === 1 ? 'var(--art-orange)' : 'var(--art-red)'} />
        <path d="M14 27q1-9 13-9-1 10-13 9Z" fill="var(--art-gold)" />
      </g>
    );
  } else if (kind !== 0) {
    art = (
      <g className="land-flower" stroke={INK} strokeWidth="1.7">
        <path d="M16 28V17" stroke="var(--art-green)" strokeWidth="2.6" />
        <g fill={scene === 'birthday' ? 'var(--art-gold)' : kind === 1 ? 'var(--art-snow)' : 'var(--art-pink-light)'}>
          <circle cx="16" cy="7.5" r="4" /><circle cx="11" cy="12" r="4" /><circle cx="21" cy="12" r="4" /><circle cx="13" cy="17" r="4" /><circle cx="19" cy="17" r="4" />
        </g>
        <circle cx="16" cy="12.5" r="3.4" fill={kind === 1 ? 'var(--art-gold)' : 'var(--art-red)'} />
      </g>
    );
  }
  return <svg viewBox="0 0 32 30" aria-hidden="true">{art}</svg>;
}

/** Kleiner Boden unter den Figuren neben den Seitentiteln */
export function MoundArt({ scene }: { scene: ResolvedSkyScene }) {
  return (
    <svg className="title-mound" viewBox="0 0 110 22" aria-hidden="true">
      <path d="M1 20Q12 8 30 10 42 2 60 7q14-4 24 3 16-1 25 10Z" fill="var(--ground)" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M14 15q8-3 14-2M80 14q9-1 14 3" fill="none" stroke="var(--ground-light)" strokeWidth="2.4" strokeLinecap="round" />
      {scene === 'autumn' && <path d="M92 14q1-7 9-7 0 8-9 7ZM8 17q-1-7-7-7 0 8 7 7Z" fill="var(--art-orange)" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />}
      {(scene === 'sunny' || scene === 'birthday' || scene === 'rain') && (
        <g fill="none" strokeLinecap="round">
          <path d="M94 15l-3-7M98 16V7M102 17l4-7M12 16l-4-7M16 14V6" stroke={INK} strokeWidth="4.6" />
          <path d="M94 15l-3-7M98 16V7M102 17l4-7M12 16l-4-7M16 14V6" stroke="var(--ground-light)" strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}
