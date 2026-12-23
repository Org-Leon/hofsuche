import type { ReactNode } from 'react';

export type CompanionId =
  | 'xmasTree'
  | 'snowman'
  | 'giftBox'
  | 'gingerbread'
  | 'reindeer'
  | 'xmasBell'
  | 'xmasCandle'
  | 'xmasStocking'
  | 'happySun'
  | 'paperPlane'
  | 'flowerPot'
  | 'kite'
  | 'umbrella'
  | 'rubberDuck'
  | 'rainCloud'
  | 'mushroom'
  | 'pumpkin'
  | 'autumnLeaf'
  | 'teaMug'
  | 'acorn'
  | 'balloons'
  | 'cake'
  | 'partyHat'
  | 'starSpark'
  // Tiere der Landschaft
  | 'penguin'
  | 'bee'
  | 'frog'
  | 'hedgehog'
  | 'mouse';

const INK = 'var(--contour)';
const SHINE = 'var(--art-shine)';
const SHADE = 'var(--art-shade)';

/* ---------- Bausteine, damit alle Figuren zur selben Familie gehören ---------- */

interface FaceProps {
  x: number;
  y: number;
  /** Halber Augenabstand */
  gap?: number;
  size?: number;
  cheeks?: boolean;
  /** Offener, lachender Mund */
  laugh?: boolean;
  mouth?: boolean;
}

export function Face({ x, y, gap = 7, size = 2.7, cheeks = true, laugh = false, mouth = true }: FaceProps) {
  return (
    <g>
      {cheeks && (
        <g fill="var(--art-blush)">
          <ellipse cx={x - gap - 4.5} cy={y + 5} rx="3.6" ry="2.3" />
          <ellipse cx={x + gap + 4.5} cy={y + 5} rx="3.6" ry="2.3" />
        </g>
      )}
      <g className="anim-blink">
        {[x - gap, x + gap].map((eye) => (
          <g key={eye}>
            <ellipse cx={eye} cy={y} rx={size} ry={size * 1.2} fill={INK} />
            <circle cx={eye + size * 0.35} cy={y - size * 0.45} r={size * 0.36} fill="var(--art-snow)" />
          </g>
        ))}
      </g>
      {mouth &&
        (laugh ? (
          <path d={`M${x - 4.5} ${y + 4}h9q-.5 5.5-4.5 5.5t-4.5-5.5Z`} fill="var(--art-red-dark)" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        ) : (
          <path d={`M${x - 4} ${y + 4.5}q4 4 8 0`} fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        ))}
    </g>
  );
}

/** Stechpalme mit Beeren, Mitte auf 0|0 */
export function Holly({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  const leaf = 'M0 0q-1-5-5-4 0-4-5-3-1-3-6-1 1 5 4 5 0 4 5 4 2 3 7-1Z';
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} stroke={INK} strokeWidth="2" strokeLinejoin="round">
      {['rotate(-8)', 'scale(-1 1) rotate(-8)'].map((transform) => (
        <g key={transform} transform={transform}>
          <path d={leaf} fill="var(--art-green)" />
          <path d="M-3-1.5l-8-3.5" stroke="var(--art-green-light)" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      ))}
      <g fill="var(--art-red)" strokeWidth="1.7">
        <circle cx="-2.8" cy="1.5" r="3" />
        <circle cx="3" cy="1.5" r="3" />
        <circle cx="0" cy="-2.5" r="3" />
      </g>
    </g>
  );
}

export function Flame({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle className="anim-halo" cy="-9" r="14" fill="var(--art-glow)" />
      <g className="anim-flicker" strokeLinejoin="round">
        <path d="M0 0C-8-3-8-12 0-22 2-15 9-11 6-4Q4 0 0 0Z" fill="var(--art-orange)" stroke={INK} strokeWidth="2.4" />
        <path d="M0-1.5C-4-3-4-8 .5-13 1-9 5-7 3-3.5Q2-1.5 0-1.5Z" fill="var(--art-flame)" />
      </g>
    </g>
  );
}

function Bauble({ x, y, r = 4.4, color, delay = '' }: { x: number; y: number; r?: number; color: string; delay?: '' | '-2' | '-3' }) {
  return (
    <g className={`anim-twinkle${delay}`} stroke={INK}>
      <rect x={x - 1.6} y={y - r - 2.2} width="3.2" height="3" fill="var(--art-gold)" strokeWidth="1.3" />
      <circle cx={x} cy={y} r={r} fill={`var(${color})`} strokeWidth="1.9" />
      <path d={`M${x - r * 0.5} ${y - r * 0.1}q0-${r * 0.5} ${r * 0.5}-${r * 0.5}`} fill="none" stroke={SHINE} strokeWidth="1.5" strokeLinecap="round" />
    </g>
  );
}

/* ---------- Weihnachten ---------- */

const FILL_BOX = { transformBox: 'fill-box', transformOrigin: '50% 50%' } as const;

/** Ast-Etage mit weich gewelltem Saum, Schattenseite rechts und Schnee auf den Spitzen */
function TreeTier({ className, d, shade, snow, fill }: { className: string; d: string; shade: string; snow: string; fill: string }) {
  return (
    <g className={className} style={FILL_BOX}>
      <path d={d} fill={`var(${fill})`} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d={shade} fill={SHADE} />
      <path d={snow} fill="none" stroke="var(--art-snow)" strokeWidth="3" strokeLinecap="round" />
      <path d={d} fill="none" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
    </g>
  );
}

function XmasTree() {
  return (
    <g className="tree-shake-wrap anim-sway" style={{ transformOrigin: '48px 90px' }}>
      <rect x="43" y="30" width="10" height="56" rx="3" fill="var(--art-wood)" stroke={INK} strokeWidth="2.6" />
      <g className="tree-bare" strokeLinecap="round">
        {[INK, 'var(--art-wood)'].map((color, i) => (
          <path key={color} d="M48 30v16M46 42L27 34M50 46l19-9M46 57L22 50M50 61l24-8M46 71l-19-5M50 71l19-5M34 53l-4-7M62 57l3-7" fill="none" stroke={color} strokeWidth={i ? 2.6 : 6.4} />
        ))}
        <g fill="var(--art-green)" stroke={INK} strokeWidth="1.8">
          <path d="M14 90q8-7 20-1-9 5-20 1ZM62 90q8-7 21-1-9 5-21 1Z" />
        </g>
      </g>
      <TreeTier
        className="tree-tier-bottom"
        fill="--art-green-dark"
        d="M48 42C42 55 28 65 11 73q4 7 11 3 5 6 12 2 6 6 14 1 8 5 14-1 7 4 12-2 7 4 11-3C68 65 54 55 48 42Z"
        shade="M50 46c7 11 20 20 35 27q-4 7-11 3-5 6-12 2-4 4-8 3 9-16-4-35Z"
        snow="M16 74q4 1 7-1M39 78q5 3 9 0M67 77q4 1 7-1"
      />
      <TreeTier
        className="tree-tier-mid"
        fill="--art-green"
        d="M48 27C43 40 32 50 17 57q3 7 10 3 5 6 11 2 5 6 10 1 5 5 10-1 6 4 11-2 6 4 10-3C64 50 53 40 48 27Z"
        shade="M50 32c6 10 16 19 29 25q-4 7-10 3-5 6-11 2-3 4-6 3 7-15-2-33Z"
        snow="M22 59q3 1 6-1M42 64q3 2 6-1M63 61q3 1 6-1"
      />
      <TreeTier
        className="tree-tier-top"
        fill="--art-green-mid"
        d="M48 10C45 23 36 33 24 40q4 6 9 2 4 5 8 2 4 5 7 1 3 4 7-1 4 4 8-2 6 4 9-2C60 33 51 23 48 10Z"
        shade="M50 17c4 9 11 17 22 23q-3 6-9 2-4 6-8 2-2 3-4 3 5-14-1-30Z"
        snow="M29 41q2 1 5-1M44 46q2 1 4-1M58 43q3 1 5-1"
      />
      <g className="tree-ornaments" style={FILL_BOX}>
        <g fill="none" stroke={INK} strokeWidth="4.8" strokeLinecap="round">
          <path d="M37 31q12 8 21 0M27 50q22 12 41-1M20 68q29 13 55-1" />
          <path d="M37 31q12 8 21 0M27 50q22 12 41-1M20 68q29 13 55-1" stroke="var(--art-gold)" strokeWidth="2.2" />
        </g>
        <Bauble x={41} y={40} color="--art-red" />
        <Bauble x={57} y={39} r={3.6} color="--art-gold" delay="-3" />
        <Bauble x={34} y={60} color="--art-blue" delay="-2" />
        <Bauble x={52} y={62} r={4.8} color="--art-red" delay="-3" />
        <Bauble x={67} y={56} r={3.8} color="--art-gold" />
        <Bauble x={26} y={75} r={3.8} color="--art-gold" delay="-3" />
        <Bauble x={43} y={77} color="--art-pink" />
        <Bauble x={64} y={76} r={4.8} color="--art-blue" delay="-2" />
      </g>
      <path d="M33 82h30l-3.5 11.5h-23Z" fill="var(--art-red)" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M55 83.5h6l-2.6 8.5H53Z" fill={SHADE} />
      <rect x="31" y="79.5" width="34" height="5.5" rx="2.7" fill="var(--art-gold)" stroke={INK} strokeWidth="2.2" />
      <circle className="anim-halo" cx="48" cy="12" r="12" fill="var(--art-glow)" />
      <path d="M48 1.5l3.5 7.3 8 1-5.9 5.5 1.6 7.9L48 19.3l-7.2 3.9 1.6-7.9-5.9-5.5 8-1Z" fill="var(--art-gold)" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M44.5 11.5q1-3 3-4" fill="none" stroke={SHINE} strokeWidth="1.8" strokeLinecap="round" />
    </g>
  );
}

function Snowman() {
  return (
    <>
      <path d="M10 90q8-6 18-4 20-6 40 0 12-2 18 4Z" fill="var(--art-snow)" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <g className="anim-bob">
        <g className="anim-wave" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M64 58L83 42M77 47l8 2M79 45l-2-8" stroke={INK} strokeWidth="6.4" />
          <path d="M64 58L83 42M77 47l8 2M79 45l-2-8" stroke="var(--art-wood)" strokeWidth="2.7" />
        </g>
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M32 60L13 52M20 55l-7 5M19 54l-2-8" stroke={INK} strokeWidth="6.4" />
          <path d="M32 60L13 52M20 55l-7 5M19 54l-2-8" stroke="var(--art-wood)" strokeWidth="2.7" />
        </g>
        <circle cx="48" cy="69" r="20.5" fill="var(--art-snow)" stroke={INK} strokeWidth="2.8" />
        <path d="M64 58a19 19 0 0 1-29 25q22 3 29-25Z" fill="var(--art-snow-shade)" />
        <path d="M33 66q1-6 5-9" fill="none" stroke="var(--art-snow-shade)" strokeWidth="2.6" strokeLinecap="round" />
        <g fill={INK}>
          <circle cx="48" cy="66" r="2.5" />
          <circle cx="48.5" cy="74" r="2.5" />
          <circle cx="48" cy="82" r="2.3" />
        </g>
        <g stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
          <path d="M53 54l9 4-1 17-9-1Z" fill="var(--art-red-dark)" />
          <path d="M52.5 72l8.5 1M52.5 77v-3M55.5 77.5v-3M58.5 78v-3" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M54.5 62l7 2M54 67l7 1" stroke="var(--art-snow)" strokeWidth="2.2" />
          <path d="M33 50q15 8 30 0l1.5 6.5Q48 65 31.5 56.5Z" fill="var(--art-red)" />
          <path d="M39 54l-1 5M45 56l-.5 5M51 56l.5 5M57 54l1.5 5" stroke="var(--art-snow)" strokeWidth="2.2" strokeLinecap="round" />
        </g>
        <g className="snowman-head">
          <circle cx="48" cy="39" r="15" fill="var(--art-snow)" stroke={INK} strokeWidth="2.8" />
          <path d="M60.5 34a13.5 13.5 0 0 1-21 15.5Q56 50 60.5 34Z" fill="var(--art-snow-shade)" />
          <Face x={48} y={37} gap={6} size={2.4} mouth={false} />
          <g fill={INK}>
            <circle cx="42" cy="46" r="1.2" /><circle cx="45.5" cy="48" r="1.2" /><circle cx="49.5" cy="48.2" r="1.2" /><circle cx="53.5" cy="46.6" r="1.2" />
          </g>
          <path d="M47 39.5q9-1 16 3.5-8 2.5-16 1.5-2-2.5 0-5Z" fill="var(--art-orange)" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <path d="M52 40.5v2.5M56 41.5v2" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
          <g transform="rotate(-7 48 24)" stroke={INK} strokeWidth="2.6" strokeLinejoin="round">
            <path d="M38 7q10-3 20 0l1 18H37Z" fill="var(--art-green)" />
            <path d="M52 6.5q3 0 5.5 1l1 16.5h-7Z" fill={SHADE} stroke="none" />
            <path d="M42 10v7" stroke={SHINE} strokeLinecap="round" />
            <path d="M37 18.5q11 3 22 0l.2 5.5q-11 3-22.4 0Z" fill="var(--art-red)" strokeWidth="2" />
            <path d="M31 26q0-3.5 4-3 13 3 26 0 4-.5 4 3t-4 3q-13 2.5-26 0-4 .5-4-3Z" fill="var(--art-green)" />
          </g>
          <Holly x={41} y={20} scale={0.5} />
        </g>
      </g>
    </>
  );
}

function GiftBox() {
  const star = 'l1.5 3 3.3.5-2.4 2.3.6 3.3-3-1.6-3 1.6.6-3.3-2.4-2.3 3.3-.5Z';
  return (
    <g className="anim-hop">
      <path
        className="gift-pop-flash"
        d="M48 10l6 20 18-8-10 18 16 10-20 0-10 18-10-18-20 0 16-10-10-18 18 8Z"
        fill="var(--art-flame)"
        stroke={INK}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <g className="gift-left-flap" strokeLinejoin="round">
        <path d="M18 44h30v43H25a7 7 0 0 1-7-7Z" fill="var(--art-red)" stroke={INK} strokeWidth="2.8" />
        <path d={`M30 52${star}M27 70${star}`} fill="var(--art-gold)" />
        <path d="M42.5 45H48v41h-5.5Z" fill="var(--art-gold)" />
        <path d="M42.5 45v41" stroke={INK} strokeWidth="2" />
      </g>
      <g className="gift-right-flap" strokeLinejoin="round">
        <path d="M48 44h30v36a7 7 0 0 1-7 7H48Z" fill="var(--art-red)" stroke={INK} strokeWidth="2.8" />
        <path d={`M66 60${star}`} fill="var(--art-gold)" />
        <path d="M66 45.5h10.5V80a5.5 5.5 0 0 1-5.5 5.5h-9q5-20 4-40Z" fill={SHADE} />
        <path d="M48 45h5.5v41H48Z" fill="var(--art-gold)" />
        <path d="M53.5 45v41" stroke={INK} strokeWidth="2" />
      </g>
      <g className="gift-lid" stroke={INK} strokeLinejoin="round">
        <path d="M20 46h56v4H20Z" fill={SHADE} stroke="none" />
        <rect x="13" y="32" width="70" height="15" rx="5" fill="var(--art-red-light)" strokeWidth="2.8" />
        <path d="M19 37h17" stroke={SHINE} strokeWidth="2.8" strokeLinecap="round" />
        <rect x="42" y="32" width="12" height="15" fill="var(--art-gold)" strokeWidth="2.2" />
        <g fill="var(--art-gold)" strokeWidth="2.5">
          <path d="M45 28L31 42l7-.5 1.5 5.5L50 31ZM51 28l14 14-7-.5-1.5 5.5L46 31Z" />
          <path d="M47 27C36 8 17 10 20 21c2 9 18 11 27 6Z" />
          <path d="M49 27C60 8 79 10 76 21c-2 9-18 11-27 6Z" />
          <path d="M43 25c-5-6-12-9-16-6M53 25c5-6 12-9 16-6" fill="none" stroke="var(--art-gold-dark)" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="42" y="20" width="12" height="12" rx="4.5" />
          <path d="M45.5 24.5q1-1.5 2.5-1.5" fill="none" stroke={SHINE} strokeWidth="1.9" strokeLinecap="round" />
        </g>
      </g>
    </g>
  );
}

const GINGER_BODY =
  'M48 13c10 0 17 7 17 16 0 5-2 8-5 11l14 2c6 1 9 5 8 9s-5 6-10 5l-13-2 7 21c2 6-1 11-6 12s-9-2-10-7l-2-8-2 8c-1 5-5 8-10 7s-8-6-6-12l7-21-13 2c-5 1-9-1-10-5s2-8 8-9l14-2c-3-3-5-6-5-11 0-9 7-16 17-16Z';

function Gingerbread({ maskId }: { maskId: string }) {
  return (
    <>
      <defs>
        <mask id={maskId}>
          <rect width="96" height="96" fill="white" />
          <g className="bite-1" opacity="0" fill="black">
            <circle cx="77" cy="49" r="14" /><circle cx="66" cy="42" r="8" /><circle cx="65" cy="56" r="6" />
          </g>
          <g className="bite-2" opacity="0" fill="black">
            <circle cx="19" cy="49" r="14" /><circle cx="30" cy="43" r="8" /><circle cx="31" cy="56" r="6" />
          </g>
          <g className="bite-3" opacity="0" fill="black">
            <circle cx="35" cy="81" r="16" /><circle cx="43" cy="69" r="8" />
          </g>
          <g className="bite-4" opacity="0" fill="black">
            <circle cx="61" cy="78" r="19" /><circle cx="48" cy="57" r="14" />
          </g>
          <rect className="bite-5" opacity="0" width="96" height="96" fill="black" />
        </mask>
      </defs>
      <g className="gb-crumbs" opacity="0" stroke={INK} strokeWidth="1.7" strokeLinejoin="round">
        <path d="M30 84l5-5 5 4-3 5ZM44 86l4-7 7 3-2 6ZM60 83l5-3 3 5-5 3Z" fill="var(--art-ginger)" />
        <circle cx="42" cy="76" r="2.4" fill="var(--art-green)" />
        <circle cx="57" cy="77" r="2.4" fill="var(--art-red)" />
      </g>
      <g className="anim-sway" mask={`url(#${maskId})`}>
        <path d={GINGER_BODY} fill="var(--art-ginger)" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M61 21q6 10-3 19l15 3q6 1 7 6-1 5-8 4l-15-2 8 24q2 6-3 9 1-6-1-11L52 52q14-12 9-31Z" fill={SHADE} />
        <path d="M34 26q2-7 9-9" fill="none" stroke="var(--art-ginger-light)" strokeWidth="2.8" strokeLinecap="round" />
        {/* Zuckerguss */}
        <g fill="none" stroke="var(--art-snow)" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M23.5 43.5l-2 3 3 2-2 3.5M72.5 43.5l2 3-3 2 2 3.5" />
          <path d="M31.5 75l3-1.5 2 3 3-1.5 2.5 2.5M64.5 75l-3-1.5-2 3-3-1.5-2.5 2.5" />
          <path d="M37 17.5q3 4 6 .5 3 4 6 .5 3 4 6-.2 2 2.5 4 .2" />
        </g>
        <Face x={48} y={28.5} gap={6} size={2.5} />
        <path d="M48 43l-8-4v8.5ZM48 43l8-4v8.5Z" fill="var(--art-red)" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <circle cx="48" cy="43" r="2.6" fill="var(--art-red-light)" stroke={INK} strokeWidth="1.7" />
        {[['--art-green-mid', 52.5], ['--art-gold', 60.5]].map(([color, y]) => (
          <g key={color}>
            <circle cx="48" cy={y} r="3" fill={`var(${color})`} stroke={INK} strokeWidth="1.7" />
            <circle cx="47" cy={Number(y) - 1} r=".9" fill={SHINE} />
          </g>
        ))}
      </g>
    </>
  );
}

function Reindeer() {
  const antler = 'M39 29C34 23 31 17 31 6M33 18Q26 17 22 9M36 25q-8 1-14-5';
  return (
    <g className="reindeer-body anim-bob">
      <path d="M61 86q9-3 8-12" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      <path d="M61 86q9-3 8-12" fill="none" stroke="var(--art-snow)" strokeWidth="2.6" strokeLinecap="round" />
      {[undefined, 'translate(96 0) scale(-1 1)'].map((transform) => (
        <g key={transform ?? 'links'} transform={transform}>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={antler} stroke={INK} strokeWidth="7.6" />
            <path d={antler} stroke="var(--art-antler)" strokeWidth="3.5" />
          </g>
          <g className="reindeer-ear" stroke={INK} strokeLinejoin="round">
            <path d="M33 39Q22 29 12 34q3 11 19 11Z" fill="var(--art-fur)" strokeWidth="2.5" />
            <path d="M28 40q-6-4-11-4 3 5 11 6Z" fill="var(--art-pink)" stroke="none" />
          </g>
        </g>
      ))}
      <path d="M31 90V76q0-14 17-14t17 14v14q0 2-3 2H34q-3 0-3-2Z" fill="var(--art-fur)" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M58 65q5 4 5 12v13h-7q5-12 2-25Z" fill={SHADE} />
      <path d="M40 92V80q0-6 8-6t8 6v12Z" fill="var(--art-fur-light)" />
      <g stroke={INK} strokeWidth="2.2" strokeLinejoin="round">
        <path d="M43 92v-9M53 92v-9" fill="none" strokeLinecap="round" />
        <path d="M31.5 87.5H43V90q0 2-2 2h-7q-2.5 0-2.5-2ZM53 87.5h11.5V90q0 2-2.5 2h-7q-2 0-2-2Z" fill="var(--art-wood-dark)" />
      </g>
      <path d="M30 66q18 9 36 0l1 6.5q-19 9-38 0Z" fill="var(--art-green)" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M36 69l-1 5M60 69l1 5" stroke="var(--art-snow)" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M48 28c13 0 20 9 20 20 0 12-8 20-20 20s-20-8-20-20c0-11 7-20 20-20Z" fill="var(--art-fur)" stroke={INK} strokeWidth="2.8" />
      <path d="M62 34q8 12 1 23-4 7-12 9 14-12 11-32Z" fill={SHADE} />
      <path d="M43 30q1-7 6-8-1 4 1 5 2-3 5-2-2 3-1 6" fill="var(--art-fur-light)" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <ellipse cx="48" cy="57.5" rx="13.5" ry="9.5" fill="var(--art-fur-light)" stroke={INK} strokeWidth="2.2" />
      <Face x={48} y={43} gap={8.5} size={3} mouth={false} />
      <path d="M43 61.5q5 4.5 10 0" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      <circle className="reindeer-glow" cx="48" cy="54" r="15" fill="var(--art-red-light)" fillOpacity="0.5" />
      <ellipse cx="48" cy="54" rx="6.2" ry="5.4" fill="var(--art-red)" stroke={INK} strokeWidth="2.3" />
      <ellipse cx="46" cy="52" rx="1.9" ry="1.4" fill="var(--art-snow)" />
      <g className="reindeer-bell" stroke={INK} strokeWidth="2">
        <circle cx="48" cy="77" r="5" fill="var(--art-gold)" />
        <path d="M44 77.5h8M48 78v3" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    </g>
  );
}

function XmasBell() {
  return (
    <g className="bell-pendulum" style={{ transformOrigin: '48px 14px' }}>
      <g className="bell-clapper">
        <path d="M48 66v12" stroke={INK} strokeWidth="3.4" />
        <circle cx="48" cy="83" r="6.5" fill="var(--art-gold-dark)" stroke={INK} strokeWidth="2.6" />
        <path d="M45 82q.5-2.5 3-2.5" fill="none" stroke={SHINE} strokeWidth="1.9" strokeLinecap="round" />
      </g>
      <path d="M48 19c-16 0-22 14-24 31-1 10-5 15-10 20-3 4-1 8 4 8h60c5 0 7-4 4-8-5-5-9-10-10-20-2-17-8-31-24-31Z" fill="var(--art-gold)" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M58 21c8 5 11 16 13 29 1 10 5 15 10 20 2 3 1 6-2 7H62q8-32-4-56Z" fill="var(--art-gold-dark)" opacity="0.6" />
      <path d="M22 59q26 9 52 0M18 67q30 9 60 0" fill="none" stroke={INK} strokeWidth="2" />
      <path d="M27 65l3-3 3 4M39 67.5l3-3 3 3.5M51 68l3-3.5 3 3M63 66l3-4 3 3" fill="none" stroke="var(--art-red)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M34 31q-4 9-5 20" fill="none" stroke={SHINE} strokeWidth="4.4" strokeLinecap="round" />
      <g stroke={INK} strokeWidth="2.3" strokeLinejoin="round" fill="var(--art-red)">
        <path d="M45 19L33 32l7-.5 2 5L50 22ZM51 19l12 13-7-.5-2 5L46 22Z" fill="var(--art-red-dark)" />
        <path d="M47 17C38 3 24 5 26 14c2 7 13 8 21 3ZM49 17C58 3 72 5 70 14c-2 7-13 8-21 3Z" />
        <path d="M44 15q-6-6-12-5M52 15q6-6 12-5" fill="none" stroke="var(--art-red-light)" strokeWidth="2" strokeLinecap="round" />
      </g>
      <Holly x={48} y={18} scale={0.72} />
    </g>
  );
}

function XmasCandle() {
  return (
    <>
      <ellipse cx="48" cy="84" rx="37" ry="8.5" fill="var(--art-gold)" stroke={INK} strokeWidth="2.6" />
      <path d="M16 86q32 10 64-1" fill="none" stroke="var(--art-gold-dark)" strokeWidth="2.2" strokeLinecap="round" />
      {/* Kranz in zwei Lagen: erst die gemeinsame Kontur, dann das Grün */}
      {[{ stroke: INK, width: 5.4 }, { stroke: 'var(--art-green)', width: 2.6 }].map(({ stroke, width }) => (
        <path
          key={stroke}
          d="M17 79l5 5M21 75l3 8M27 73l1 9M71 73l-1 9M76 75l-3 8M80 79l-5 5M34 78l-3 8M42 80l-3 8M50 80l0 8M56 80l3 8M64 78l3 8M24 86l7-2M38 87l7-2M54 85l7 2M68 84l6 2"
          fill="none"
          stroke={stroke}
          strokeWidth={width}
          strokeLinecap="round"
        />
      ))}
      <rect x="31" y="37" width="34" height="44" rx="6" fill="var(--art-red)" stroke={INK} strokeWidth="2.8" />
      <path d="M57 40h7v35q0 4-7 4 3-20 0-39Z" fill={SHADE} />
      <path d="M37 53v18" stroke={SHINE} strokeWidth="3" strokeLinecap="round" />
      <path d="M48 58l2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7Z" fill="var(--art-gold)" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M31 41q0-6 6-6h22q6 0 6 6v8q0 3-2.5 3T60 49t-2.5-2-2.5 2v6q0 3-2.7 3t-2.8-3v-5q0-2.5-2.5-2.5T44.5 50t-2.5 2-2.5-2.5T37 47t-2.5 3.5T32.5 53 31 50Z" fill="var(--art-cream)" stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
      <ellipse cx="48" cy="38" rx="11" ry="2.2" fill="var(--art-snow-shade)" />
      <path d="M48 38v-7" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      <g className="candle-flame">
        <Flame x={48} y={33} />
      </g>
      <Holly x={26} y={82} scale={0.62} />
      <Holly x={70} y={82} scale={0.62} />
      <g stroke={INK} strokeWidth="1.7" fill="var(--art-red)">
        <circle cx="42" cy="86" r="2.5" /><circle cx="54.5" cy="86.5" r="2.5" />
      </g>
    </>
  );
}

function XmasStocking() {
  const cane = 'M57 40V18q0-9 8-9t8 8';
  return (
    <g className="stocking-wrap anim-sway" style={{ transformOrigin: '34px 14px' }}>
      <g className="stocking-treat" fill="none" strokeLinecap="round">
        <path d={cane} stroke={INK} strokeWidth="10.5" />
        <path d={cane} stroke="var(--art-snow)" strokeWidth="5.8" />
        <path d={cane} stroke="var(--art-red)" strokeWidth="5.8" strokeDasharray="4.5 5" strokeLinecap="butt" />
        {/* Ein Teddy schaut auch heraus */}
        <g stroke={INK} strokeWidth="2.2" fill="var(--art-ginger)">
          <circle cx="37.5" cy="19" r="4" />
          <circle cx="50.5" cy="19" r="4" />
          <circle cx="44" cy="27" r="10" />
          <ellipse cx="44" cy="30" rx="4.5" ry="3.3" fill="var(--art-fur-light)" strokeWidth="1.5" />
          <path d="M44 29v1.5" strokeWidth="1.9" />
          <path d="M40 24.5v.8M48 24.5v.8" strokeWidth="2.8" />
        </g>
      </g>
      <path d="M33 34C27 22 32 10 36 14s2 12-3 20" fill="none" stroke={INK} strokeWidth="5.4" strokeLinecap="round" />
      <path d="M33 34C27 22 32 10 36 14s2 12-3 20" fill="none" stroke="var(--art-gold)" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M33 42h32v17q0 10-8 16L43 86q-10 7-19 1-8-7-2-16 3-4 11-8Z" fill="var(--art-red)" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M57 44h6.5v15q0 9-7 14.5L42 84.5Q34 90 27 87q14-3 23-14 9-9 7-29Z" fill={SHADE} />
      <path d="M22.5 71q8-1 11 6t-3 13q-5-.3-7-3-7-7-1-16Z" fill="var(--art-green)" stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
      <path d="M65 56v4q0 9-7 14-7-4-5-11 3-8 12-7Z" fill="var(--art-green)" stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
      <path d="M26 75l3 2M25 80l4 .5M56.5 63l4 1M57 68l3-1" stroke="var(--art-green-light)" strokeWidth="1.7" strokeLinecap="round" />
      <path className="anim-twinkle" d="M44 52v12M38.8 55l10.4 6M49.2 55l-10.4 6M44 55l-2-2M44 55l2-2" stroke="var(--art-snow)" strokeWidth="2" strokeLinecap="round" />
      <path d="M31 33h36q5 0 5 6.5T67 46H31q-5 0-5-6.5T31 33Z" fill="var(--art-snow)" stroke={INK} strokeWidth="2.6" />
      <path d="M33 37v5M39 36.5v6M45 37v5M51 36.5v6M57 37v5M63 36.5v6" stroke="var(--art-snow-shade)" strokeWidth="2.4" strokeLinecap="round" />
    </g>
  );
}

/* ---------- Sonnig ---------- */

function HappySun() {
  return (
    <>
      <circle className="anim-halo" cx="48" cy="48" r="42" fill="var(--art-glow)" />
      <g className="anim-spin" stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            d={i % 2 ? 'M43.5 22L48 11l4.5 11Z' : 'M42.5 22L48 4l5.5 18Z'}
            fill={i % 2 ? 'var(--art-orange)' : 'var(--art-gold)'}
            transform={`rotate(${i * 30} 48 48)`}
          />
        ))}
      </g>
      <circle cx="48" cy="48" r="24" fill="var(--art-gold)" stroke={INK} strokeWidth="2.8" />
      <path d="M64 33a22 22 0 0 1-31 31q26 2 31-31Z" fill="var(--art-gold-dark)" opacity="0.5" />
      <path d="M31 43q3-9 11-11" fill="none" stroke={SHINE} strokeWidth="3.8" strokeLinecap="round" />
      <Face x={48} y={46} gap={8.5} size={3.2} laugh />
      <g className="sun-shades" stroke={INK} strokeWidth="2.2" strokeLinejoin="round">
        <path d="M27 41h42l-1.5 5Q66 54 58.5 54T50 46h-4q-1 8-8.5 8T28.5 46Z" fill="var(--art-dark)" />
        <path d="M33 45l3-2M54 45l3-2" stroke={SHINE} strokeLinecap="round" />
      </g>
    </>
  );
}

function PaperPlane() {
  return (
    <>
      <path className="plane-trail" d="M6 84q12 4 15-5t-6-8-3 9q6 8 20-6" fill="none" stroke={INK} strokeWidth="2.2" strokeDasharray="3.5 4.5" strokeLinecap="round" />
      <g className="plane-body">
        <g className="anim-flutter" stroke={INK} strokeWidth="2.6" strokeLinejoin="round">
          <path d="M36 54L88 14 42 82Z" fill="var(--art-paper-shade)" />
          <path d="M36 54l6 28 10-18Z" fill="var(--art-blue-light)" />
          <path d="M8 42L88 14 36 54Z" fill="var(--art-snow)" />
          <path d="M88 14L47 60l19 16Z" fill="var(--art-snow)" />
          <path d="M84 21L64 71" stroke="var(--art-red)" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M20 42l46-17" stroke="var(--art-blue)" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M62 53q-4-3-2-5 2-1.5 3 .7 1.5-2 3.3-.5 1.5 2.2-2.8 5Z" fill="var(--art-red)" strokeWidth="1.4" />
        </g>
      </g>
    </>
  );
}

function FlowerPot() {
  return (
    <>
      <g className="flower-plant anim-sway" style={{ transformOrigin: '48px 64px' }}>
        <path d="M48 66q-3-14 0-28" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
        <path d="M48 66q-3-14 0-28" fill="none" stroke="var(--art-green-mid)" strokeWidth="3.2" strokeLinecap="round" />
        <g fill="var(--art-green-mid)" stroke={INK} strokeWidth="2.3" strokeLinejoin="round">
          <path d="M46 60Q29 62 24 48q17-3 22 12Z" />
          <path d="M47 57q2-15 21-14-2 16-21 14Z" />
          <path d="M42 56q-6-5-12-5M51 53q5-5 11-6" fill="none" stroke="var(--art-green-light)" strokeWidth="1.7" strokeLinecap="round" />
        </g>
        <g stroke={INK} strokeWidth="2.3" fill="var(--art-pink)">
          {Array.from({ length: 8 }, (_, i) => (
            <path key={i} d="M48 26q-8-9-5.5-17 5.5-5 11 0Q56 17 48 26Z" fill={i % 2 ? 'var(--art-pink-light)' : 'var(--art-pink)'} transform={`rotate(${i * 45} 48 26)`} />
          ))}
        </g>
        <circle cx="48" cy="26" r="11" fill="var(--art-gold)" stroke={INK} strokeWidth="2.4" />
        <Face x={48} y={24.5} gap={4} size={1.9} cheeks={false} />
      </g>
      <path d="M31 68h34l-4 20q-.5 3-4 3H39q-3.5 0-4-3Z" fill="var(--art-terra)" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M55 70h8l-4 18q-1 2-6 2 3-10 2-20Z" fill={SHADE} />
      <path d="M36 80l3.5-3.5L43 80l3.5-3.5L50 80l3.5-3.5L57 80" fill="none" stroke="var(--art-cream)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="27" y="61" width="42" height="9.5" rx="3.5" fill="var(--art-terra-light)" stroke={INK} strokeWidth="2.6" />
      <path d="M32 65h11" stroke={SHINE} strokeWidth="2.4" strokeLinecap="round" />
    </>
  );
}

function Kite() {
  const bow = (x: number, y: number, r: number, color: string) => (
    <path key={x} d={`M${x} ${y}l-6-4v8ZM${x} ${y}l6-4v8Z`} fill={`var(${color})`} stroke={INK} strokeWidth="1.9" strokeLinejoin="round" transform={`rotate(${r} ${x} ${y})`} />
  );
  return (
    <g className="kite-fly">
      <g className="anim-flutter">
        <path d="M52 64q12 5 6 13t8 14" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        {bow(59, 69, 40, '--art-red')}
        {bow(58, 79, -30, '--art-gold')}
        {bow(66, 89, 40, '--art-blue')}
        <g stroke={INK} strokeWidth="2.6" strokeLinejoin="round">
          <path d="M46 6L18 34l32-3Z" fill="var(--art-blue)" />
          <path d="M46 6l30 20-26 5Z" fill="var(--art-gold)" />
          <path d="M18 34l34 30-2-33Z" fill="var(--art-orange)" />
          <path d="M76 26L52 64l-2-33Z" fill="var(--art-teal)" />
          <path d="M46 6l6 58M18 34l58-8" fill="none" strokeWidth="2" />
          <path d="M41 14L29 26" stroke={SHINE} strokeWidth="2.8" strokeLinecap="round" />
        </g>
        <Face x={49} y={36} gap={7.5} size={2.6} cheeks={false} />
      </g>
    </g>
  );
}

/* ---------- Regen ---------- */

function Umbrella() {
  return (
    <>
      <g strokeLinejoin="round" stroke={INK} strokeWidth="1.7" fill="var(--art-blue-light)">
        {[{ x: 14, y: 14, c: '' }, { x: 78, y: 10, c: '-2' }, { x: 86, y: 66, c: '-3' }, { x: 10, y: 70, c: '-2' }].map(({ x, y, c }) => (
          <path key={x} className={`anim-twinkle${c}`} d={`M${x} ${y}q5 6 0 9-5-3 0-9Z`} />
        ))}
      </g>
      <g className="anim-sway" style={{ transformOrigin: '48px 84px' }}>
        <path d="M48 22v55q0 9-7.5 9T33 79" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
        <path d="M48 22v45" stroke="var(--art-metal)" strokeWidth="2.6" />
        <path d="M48 66v11q0 9-7.5 9T33 79" fill="none" stroke="var(--art-wood)" strokeWidth="3.2" strokeLinecap="round" />
        <g className="umbrella-canopy" stroke={INK} strokeLinejoin="round">
          <path d="M48 14v-6" strokeWidth="5" strokeLinecap="round" />
          <path d="M9 52Q12 15 48 14t39 38q-6-7-13 0-6-7-13 0-6-8-13-8t-13 8q-7-7-13 0-7-7-13 0Z" fill="var(--art-gold)" strokeWidth="2.8" />
          <path d="M48 14Q28 20 22 52q6-7 13 0 2-28 13-38ZM48 14q20 6 26 38-6-7-13 0-2-28-13-38Z" fill="var(--art-teal)" strokeWidth="2.2" />
          <path d="M35 52q6-8 13-8t13 8q-2-28-13-38-11 10-13 38Z" fill="var(--art-gold)" strokeWidth="2.2" />
          <path d="M17 39q3-9 11-14" fill="none" stroke={SHINE} strokeWidth="3.4" strokeLinecap="round" />
        </g>
      </g>
    </>
  );
}

function RubberDuck() {
  return (
    <>
      <ellipse cx="48" cy="82" rx="38" ry="9" fill="var(--art-blue-light)" stroke={INK} strokeWidth="2.4" />
      <path className="duck-ripple" d="M19 82q8-5 16-2M62 87q10 0 16-5" fill="none" stroke="var(--art-snow)" strokeWidth="2.4" strokeLinecap="round" />
      <g className="duck-dip">
        <g className="anim-bob" strokeLinejoin="round">
          <path d="M22 62q-1-12 9-17h20q8 4 16 3 8-1 14-9 5 14 2 26-4 16-32 16-28 0-29-19Z" fill="var(--art-gold)" stroke={INK} strokeWidth="2.8" />
          <path d="M82 45q3 11 0 20-4 14-30 14-12 0-19-4 34 3 44-13 4-7 5-17Z" fill="var(--art-gold-dark)" opacity="0.6" />
          <path d="M43 58q12-7 25-1-1 14-14 14-10 0-11-13Z" fill="var(--art-gold-light)" stroke={INK} strokeWidth="2.3" />
          <path d="M52 66q5 1 9-3" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="37" cy="34" r="16.5" fill="var(--art-gold)" stroke={INK} strokeWidth="2.8" />
          <path d="M35 17q-3-8 4-10 0 4 5 3-1 5-5 7" fill="var(--art-gold)" stroke={INK} strokeWidth="2.2" />
          <path d="M22 34q-10-3-14 3 3 3 8 3-4 1-5 4 7 4 13-2Z" fill="var(--art-orange)" stroke={INK} strokeWidth="2.3" />
          <path d="M13 40q6 0 10-2" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
          <ellipse cx="35" cy="42" rx="3.8" ry="2.4" fill="var(--art-blush)" />
          <g className="anim-blink">
            <ellipse cx="31" cy="32" rx="3" ry="3.6" fill={INK} />
            <circle cx="32" cy="30.5" r="1.1" fill="var(--art-snow)" />
          </g>
          <path d="M41 23q5 2 7 6" fill="none" stroke={SHINE} strokeWidth="3" strokeLinecap="round" />
        </g>
      </g>
    </>
  );
}

function RainCloud() {
  const drop = (x: number, y: number, c: string) => (
    <path key={x} className={`anim-twinkle${c}`} d={`M${x} ${y}q6 7 0 11-6-4 0-11Z`} fill="var(--art-blue)" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
  );
  return (
    <>
      {drop(27, 70, '')}
      {drop(42, 76, '-2')}
      {drop(57, 70, '-3')}
      {drop(71, 75, '')}
      <path className="cloud-bolt" d="M52 60l-10 16h8l-4 14 15-19h-8l6-11Z" fill="var(--art-gold)" stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
      <g className="anim-bob">
        <path d="M24 63Q8 62 9 49q1-11 13-12 0-15 14-18 6-10 18-8 11 2 13 13 10 0 14 8 11 2 10 15-1 15-17 16Z" fill="var(--art-cloud)" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M89 44q1 16-15 17H24Q12 61 11 51q8 6 18 2 10 6 20 1 11 5 20-1 13 2 20-9Z" fill="var(--art-cloud-shade)" />
        <path d="M29 34q1-9 9-11M54 17q4 0 6 3" fill="none" stroke="var(--art-snow)" strokeWidth="3.6" strokeLinecap="round" />
        <Face x={49} y={41} gap={9} size={3} />
      </g>
    </>
  );
}

function Mushroom() {
  return (
    <>
      <g fill="none" strokeLinecap="round">
        <path d="M22 91l-4-11M27 91l1-14M70 91l0-13M75 91l5-10" stroke={INK} strokeWidth="6" />
        <path d="M22 91l-4-11M27 91l1-14M70 91l0-13M75 91l5-10" stroke="var(--art-green-mid)" strokeWidth="2.7" />
      </g>
      <g className="mushroom-body anim-hop">
        <path d="M36 50h24q-1 18 5 32 2 9-17 9t-17-9q6-14 5-32Z" fill="var(--art-cream)" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M54 52h4.5q-1 18 5 31 0 6-11 6.5Q58 72 54 52Z" fill={SHADE} />
        <Face x={48} y={68} gap={6} size={2.4} />
        <path d="M14 51q34 13 68 0-4 8-34 8t-34-8Z" fill="var(--art-paper-shade)" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M30 56l2-3M39 58l1-3M48 58.5V55M57 58l-1-3M66 56l-2-3" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
        <path d="M10 48Q10 12 48 11t38 37q0 5-5 5-33 8-66 0-5 0-5-5Z" fill="var(--art-red)" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M65 16q19 9 19 32 0 3-4 3.5l-13 2.5q9-18-2-38Z" fill={SHADE} />
        <g fill="var(--art-snow)" stroke={INK} strokeWidth="2">
          <ellipse cx="29" cy="32" rx="6.5" ry="6" transform="rotate(-20 29 32)" />
          <ellipse cx="50" cy="22" rx="7" ry="5.5" />
          <ellipse cx="68" cy="35" rx="5.5" ry="6" transform="rotate(20 68 35)" />
          <ellipse cx="47" cy="42" rx="5.5" ry="4.5" />
          <path d="M12 45q6-1 6 3t-4 4q-3-1-3-4ZM84 49q-5-2-6 1t2 3q3-.5 4-4Z" />
        </g>
      </g>
    </>
  );
}

/* ---------- Herbst ---------- */

function Pumpkin() {
  return (
    <>
      <circle className="pumpkin-glow" cx="48" cy="58" r="42" fill="var(--art-glow)" />
      <g className="anim-bob" strokeLinejoin="round">
        <path d="M53 26q14-9 20 0t-5 7q-6-3 1-7" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M46 30q-1-11-8-15l8-6q8 7 8 21Z" fill="var(--art-green)" stroke={INK} strokeWidth="2.5" />
        <path d="M44 14q4 5 5 13" fill="none" stroke="var(--art-green-light)" strokeWidth="1.9" strokeLinecap="round" />
        <g stroke={INK} strokeWidth="2.7">
          <path d="M30 32Q8 34 8 59t22 30Z" fill="var(--art-orange-dark)" />
          <path d="M66 32q22 2 22 27T66 89Z" fill="var(--art-orange-dark)" />
          <path d="M40 29Q20 28 20 59t20 32Z" fill="var(--art-orange)" />
          <path d="M56 29q20-1 20 30T56 91Z" fill="var(--art-orange)" />
          <ellipse cx="48" cy="60" rx="15.5" ry="31.5" fill="var(--art-orange-light)" />
        </g>
        <path d="M79 45q6 25-10 41 10-20 4-48Z" fill={SHADE} />
        <path d="M27 43q-2 6-2 13M42 38q-2 4-2 8" fill="none" stroke={SHINE} strokeWidth="3.2" strokeLinecap="round" />
        <path d="M36 32q-10-2-13-9 10-3 17 5Z" fill="var(--art-green-mid)" stroke={INK} strokeWidth="2.2" />
        <Face x={48} y={57} gap={11} size={3.5} laugh />
      </g>
    </>
  );
}

function AutumnLeaf() {
  return (
    <g className="leaf-fall">
      <g className="anim-flutter" strokeLinejoin="round">
        <path d="M48 70q-1 12 5 21" fill="none" stroke={INK} strokeWidth="6.4" strokeLinecap="round" />
        <path d="M48 70q-1 12 5 21" fill="none" stroke="var(--art-wood)" strokeWidth="2.7" strokeLinecap="round" />
        <path
          d="M48 5l6 13 9-5-2 17 6-3 1 6 17-5-5 13 7 4-13 9 2 6-17-1-4 14-7-6-7 6-4-14-17 1 2-6-13-9 7-4-5-13 17 5 1-6 6 3-2-17 9 5Z"
          fill="var(--art-orange)"
          stroke={INK}
          strokeWidth="2.8"
        />
        <path d="M50 10l4 10 8-4-2 17 7-3 1 6 14-4-4 11 6 4-13 9 2 5-16-1-4 13-5-4q12-28 2-59Z" fill={SHADE} />
        <path d="M48 16v52M48 52L25 34M48 52l23-18M48 62l-18-4M48 62l18-4M48 36l-8-11M48 36l8-11" fill="none" stroke="var(--art-gold)" strokeWidth="2.2" strokeLinecap="round" />
        <Face x={48} y={43} gap={8} size={2.8} />
      </g>
    </g>
  );
}

function TeaMug() {
  return (
    <>
      <g fill="none" strokeLinecap="round" strokeWidth="3">
        <path className="mug-steam anim-steam" d="M34 27q-5-6 0-11t0-11" stroke="var(--art-steam)" />
        <path className="mug-steam anim-steam-2" d="M46 25q-5-6 0-11t0-11" stroke="var(--art-steam)" />
        <path className="mug-steam anim-steam-3" d="M58 27q-5-6 0-11t0-11" stroke="var(--art-steam)" />
      </g>
      <ellipse cx="46" cy="86" rx="38" ry="6.5" fill="var(--art-cream)" stroke={INK} strokeWidth="2.4" />
      <path d="M68 45q19-4 18 13T66 72" fill="none" stroke={INK} strokeWidth="10.5" strokeLinecap="round" />
      <path d="M68 45q19-4 18 13T66 72" fill="none" stroke="var(--art-berry)" strokeWidth="5.4" strokeLinecap="round" />
      <path d="M20 36h52v34q0 16-15 16H35q-15 0-15-16Z" fill="var(--art-berry)" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M61 41h9.5v29q0 14-13.5 14.5h-6Q64 68 61 41Z" fill={SHADE} />
      <path d="M27 46v22" stroke={SHINE} strokeWidth="3.4" strokeLinecap="round" />
      <ellipse cx="46" cy="36" rx="26" ry="8" fill="var(--art-cream)" stroke={INK} strokeWidth="2.6" />
      <ellipse cx="46" cy="37" rx="20.5" ry="5.2" fill="var(--art-cocoa)" />
      <g fill="var(--art-snow)" stroke={INK} strokeWidth="1.7" strokeLinejoin="round">
        <rect x="35" y="31.5" width="9" height="6.5" rx="2" transform="rotate(-12 39 35)" />
        <rect x="48" y="32" width="9" height="6.5" rx="2" transform="rotate(10 52 35)" />
      </g>
      <path d="M46 75C32 66 32 54 40 53q5 0 6 5 1-5 6-5c8 1 8 13-6 22Z" fill="var(--art-pink-light)" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
    </>
  );
}

function Acorn() {
  return (
    <g className="anim-sway" style={{ transformOrigin: '48px 88px' }} strokeLinejoin="round">
      <path d="M23 40q-1 32 25 51 26-19 25-51Z" fill="var(--art-amber)" stroke={INK} strokeWidth="2.8" />
      <path d="M62 43h9.5q0 29-22 45 15-20 12.5-45Z" fill={SHADE} />
      <path d="M31 50q1 11 6 18" fill="none" stroke={SHINE} strokeWidth="3.6" strokeLinecap="round" />
      <Face x={48} y={57} gap={7.5} size={2.9} />
      <g className="acorn-cap">
        <path d="M46 17q-2-7 2-12l5 2q-3 4-2 10Z" fill="var(--art-wood)" stroke={INK} strokeWidth="2.3" />
        <path d="M54 14q3-9 17-9-1 13-17 9Z" fill="var(--art-green-mid)" stroke={INK} strokeWidth="2.2" />
        <path d="M58 12l8-4" stroke="var(--art-green-light)" strokeWidth="1.7" strokeLinecap="round" />
        <path d="M16 42q0-27 32-27t32 27q0 5-5 5H21q-5 0-5-5Z" fill="var(--art-wood)" stroke={INK} strokeWidth="2.8" />
        <path d="M22 38q3-3 6 0t6 0 6 0 6 0 6 0 6 0 6 0 6 0 4 0M25 30q3-3 6 0t6 0 6 0 6 0 6 0 6 0 6 0 4 0M33 23q3-3 6 0t6 0 6 0 6 0 6 0" fill="none" stroke="var(--art-wood-dark)" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    </g>
  );
}

/* ---------- Geburtstag ---------- */

function Balloons() {
  const balloon = (x: number, y: number, color: string) => (
    <g key={color} stroke={INK} strokeLinejoin="round">
      <path d={`M${x} ${y + 21}l-4.5 6h9Z`} fill={`var(${color})`} strokeWidth="2.2" />
      <path d={`M${x} ${y - 21}q17 0 17 18-1 17-17 25-16-8-17-25 0-18 17-18Z`} fill={`var(${color})`} strokeWidth="2.7" />
      <path d={`M${x + 9} ${y - 16}q9 9 4 22-4 9-11 14 11-17 7-36Z`} fill={SHADE} stroke="none" />
      <path d={`M${x - 10} ${y - 3}q0-9 6-12`} fill="none" stroke={SHINE} strokeWidth="3.6" strokeLinecap="round" />
    </g>
  );
  return (
    <g className="balloons-rise">
      <g className="anim-bob">
        <path d="M24 60q2 14 24 26M48 54q-3 16 0 32M72 60q-2 14-24 26M48 86q-3 4 0 8" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        {balloon(25, 36, '--art-teal')}
        {balloon(71, 36, '--art-gold')}
        {balloon(48, 27, '--art-pink')}
        <path d="M48 84l-7-4.5v9ZM48 84l7-4.5v9Z" fill="var(--art-red)" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
        <Face x={48} y={25} gap={5.5} size={2.3} />
      </g>
    </g>
  );
}

function Cake() {
  return (
    <>
      <ellipse cx="48" cy="86" rx="41" ry="7" fill="var(--art-blue-light)" stroke={INK} strokeWidth="2.5" />
      <path d="M13 56h70v24q0 6-35 6t-35-6Z" fill="var(--art-cream)" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M70 58h11.5v22q0 3-13.5 4.5Q73 72 70 58Z" fill={SHADE} />
      <path d="M15 74q33 7 66 0" fill="none" stroke="var(--art-red)" strokeWidth="3.6" />
      <path d="M13 58q0-7 35-7t35 7v5q0 5-4.5 5T74 63.5 69.5 60 65 65v3q0 4-4.5 4T56 68v-2q0-4-4-4t-4 4v5q0 4-4.5 4T39 71v-5q0-4-4-4t-4.5 4-4.5 4-4.5-4T17 62.5 13 65Z" fill="var(--art-pink)" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M27 40h42v13q0 4-21 4t-21-4Z" fill="var(--art-cream)" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M27 41q0-5 21-5t21 5v3q0 4-3.5 4T62 44.5t-3.5-2.5-3.5 3v2q0 3.5-3.5 3.5T48 47t-3.5-3-3.5 3-3.5 3-3.5-3.5T30.5 43t-3.5 3Z" fill="var(--art-pink-light)" stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
      <g strokeWidth="2.4" strokeLinecap="round">
        <path d="M22 57l2 1M72 56l-2 2" stroke="var(--art-gold)" />
        <path d="M34 60l2-1M61 58l2 1" stroke="var(--art-teal)" />
        <path d="M47 58h2" stroke="var(--art-blue)" />
      </g>
      <g stroke={INK} strokeWidth="1.9">
        <circle cx="33" cy="36" r="3.8" fill="var(--art-red)" />
        <circle cx="63" cy="36" r="3.8" fill="var(--art-red)" />
      </g>
      <path d="M44 23h8v17h-8Z" fill="var(--art-snow)" stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
      <path d="M44.5 30l7-4M44.5 36.5l7-4" stroke="var(--art-blue)" strokeWidth="2.6" />
      <Flame x={48} y={23} />
    </>
  );
}

function PartyHat() {
  return (
    <g className="hat-hop">
      <g className="anim-hop" strokeLinejoin="round">
        <path d="M48 20L19 80q29 12 58 0Z" fill="var(--art-teal)" stroke={INK} strokeWidth="2.8" />
        <path d="M42 32l13-1 5 11-24 3ZM31 55l33-5 5 10-43 7Z" fill="var(--art-gold)" />
        <path d="M51 25l24 54q-6 3-13 4Q62 52 51 25Z" fill={SHADE} />
        <path d="M43 38l-9 20" stroke={SHINE} strokeWidth="3.2" strokeLinecap="round" />
        <g fill="var(--art-pink)" stroke={INK} strokeWidth="1.9">
          <circle cx="47" cy="49" r="3.3" />
          <circle cx="38" cy="73" r="3.8" />
          <circle cx="58" cy="71" r="3.8" />
        </g>
        <path d="M48 20L19 80q29 12 58 0Z" fill="none" stroke={INK} strokeWidth="2.8" />
        <path d="M17 81q-3-5 2-6 1 4 5 5 2-5 7-2 0 5 5 5 3-5 7-1 1 5 5 4 2-6 7-2 1 5 6 3 1-6 6-4 2 4 5 1 5 0 4 5-31 14-59-3Z" transform="translate(0 -1)" fill="var(--art-pink)" stroke={INK} strokeWidth="2.3" />
        <g className="hat-pompom">
          <path d="M48 5l3 5 6-2-1 6 6 2-5 4 3 5-6 0-1 6-5-4-5 4-1-6-6 0 3-5-5-4 6-2-1-6 6 2Z" fill="var(--art-gold)" stroke={INK} strokeWidth="2.3" />
        </g>
      </g>
    </g>
  );
}

function StarSpark() {
  return (
    <>
      <circle className="anim-halo" cx="48" cy="50" r="40" fill="var(--art-glow)" />
      <g fill="var(--art-gold)" stroke={INK} strokeWidth="1.7" strokeLinejoin="round">
        <path className="anim-twinkle" d="M14 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" />
        <path className="anim-twinkle-2" d="M83 10l1.7 4.3L89 16l-4.3 1.7L83 22l-1.7-4.3L77 16l4.3-1.7Z" />
        <path className="anim-twinkle-3" d="M86 76l1.7 4.3L92 82l-4.3 1.7L86 88l-1.7-4.3L80 82l4.3-1.7Z" />
      </g>
      <g className="star-turn">
        <g className="anim-sway" style={{ transformOrigin: '48px 54px' }} strokeLinejoin="round">
          <path d="M44 14q4-7 8 0l8 17 19 3q8 1 2 7L67 54l3 19q1 8-6 4L48 68 32 77q-7 4-6-4l3-19L15 41q-6-6 2-7l19-3Z" fill="var(--art-gold)" stroke={INK} strokeWidth="2.8" />
          <path d="M52 15l7.5 17 19 3q5 1 1 5L65.5 53.5l3 19q0 5-5 2.5L50 67q20-20 2-52Z" fill="var(--art-gold-dark)" opacity="0.55" />
          <path d="M42 27l-4 8-9 2" fill="none" stroke={SHINE} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
          <Face x={48} y={46} gap={7.5} size={3} laugh />
        </g>
      </g>
    </>
  );
}

/* ---------- Tiere der Landschaft, alle schauen nach rechts ---------- */

function Penguin() {
  return (
    <g className="penguin-body">
      <g className="anim-waddle" strokeLinejoin="round" stroke={INK}>
        <path d="M30 86q-6 1-7 6h19q1-5-4-7ZM58 86q6 0 8 6H48q0-5 4-7Z" fill="var(--art-orange)" strokeWidth="2.3" />
        <path className="penguin-wing" d="M26 50Q12 58 11 74q9-1 17-10Z" fill="var(--art-dark)" strokeWidth="2.5" />
        <path d="M47 16c19 0 27 16 27 38 0 25-10 35-27 35S20 79 20 54c0-22 8-38 27-38Z" fill="var(--art-dark)" strokeWidth="2.8" />
        <path d="M50 55c12 0 17 7 17 16 0 11-7 16-18 16s-19-5-19-16c0-10 8-16 20-16Z" fill="var(--art-snow)" stroke="none" />
        <path d="M51 31q5-5 11-2 7 4 7 14 0 11-18 11T33 43q0-10 7-14 6-3 11 2Z" fill="var(--art-snow)" stroke="none" />
        <path className="penguin-wing penguin-wing-front" d="M69 51q13 7 15 21-10 0-17-9Z" fill="var(--art-dark)" strokeWidth="2.5" />
        <Face x={51} y={39} gap={7.5} size={2.8} mouth={false} />
        <path d="M45 43q7-3 13 0-2 6-6.5 6T45 43Z" fill="var(--art-orange)" strokeWidth="2" />
        <path d="M22 53q26 9 51-1l1 7q-27 9-53 1Z" fill="var(--art-red)" strokeWidth="2.3" />
        <path d="M30 58l5 18 9-3-4-14Z" fill="var(--art-red)" strokeWidth="2.3" />
        <path d="M33 68l8-3" stroke="var(--art-snow)" strokeWidth="2.4" />
        <path d="M24 27Q26 8 47 7t24 19q-24-7-47 1Z" fill="var(--art-green)" strokeWidth="2.6" />
        <path d="M31 21q5-7 12-8" fill="none" stroke={SHINE} strokeWidth="2.5" strokeLinecap="round" />
        <path d="M22 30q25-9 51-1l-1-6q-25-8-49 1Z" fill="var(--art-snow)" strokeWidth="2.2" />
        <circle cx="47" cy="7" r="5" fill="var(--art-snow)" strokeWidth="2.2" />
      </g>
    </g>
  );
}

function Bee() {
  return (
    <g className="bee-body">
      <g className="anim-bob" strokeLinejoin="round" stroke={INK}>
        <g fill="var(--art-blue-light)" strokeWidth="2.2">
          <path className="bee-wing" d="M46 40Q22 30 26 14q14-7 26 22Z" />
          <path className="bee-wing bee-wing-2" d="M50 38Q42 12 58 8q14 6 0 30Z" />
        </g>
        <path d="M15 56l-9 2 10 5Z" fill={INK} strokeWidth="2" />
        <path d="M14 58q2-20 32-21t36 21q-2 21-34 21T14 58Z" fill="var(--art-gold)" strokeWidth="2.8" />
        <path d="M26 43q-6 14 0 31l9 3q-7-19 0-38ZM43 37q-6 20 0 42h9q-6-22 0-42Z" fill="var(--art-dark)" stroke="none" />
        <path d="M80 62q-6 16-32 16-20 0-29-9 36 8 61-7Z" fill={SHADE} stroke="none" />
        <path d="M66 40q2-9 8-11M73 43q4-7 11-7" fill="none" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="75" cy="28" r="2.4" fill={INK} stroke="none" />
        <circle cx="85" cy="36" r="2.4" fill={INK} stroke="none" />
        <Face x={67} y={54} gap={6} size={2.7} />
        <path d="M56 43q-3 2-4 6" fill="none" stroke={SHINE} strokeWidth="2.6" strokeLinecap="round" />
      </g>
    </g>
  );
}

function Frog() {
  return (
    <>
      <ellipse className="frog-puddle" cx="48" cy="90" rx="38" ry="5" fill="var(--art-blue-light)" stroke={INK} strokeWidth="2.2" />
      <g className="frog-body" strokeLinejoin="round" stroke={INK}>
        <path d="M22 60Q6 66 9 80q1 7 12 8h12l-3-16ZM74 60q16 6 13 20-1 7-12 8H63l3-16Z" fill="var(--art-green)" strokeWidth="2.6" />
        <path d="M48 36c20 0 29 14 29 29 0 16-12 23-29 23S19 81 19 65c0-15 9-29 29-29Z" fill="var(--art-green-mid)" strokeWidth="2.8" />
        <path d="M48 64c12 0 18 5 18 12 0 7-7 11-18 11s-18-4-18-11c0-7 6-12 18-12Z" fill="var(--art-green-light)" stroke="none" />
        <circle cx="32" cy="34" r="11" fill="var(--art-green-mid)" strokeWidth="2.6" />
        <circle cx="64" cy="34" r="11" fill="var(--art-green-mid)" strokeWidth="2.6" />
        <circle cx="33" cy="33" r="6.5" fill="var(--art-snow)" strokeWidth="1.7" />
        <circle cx="63" cy="33" r="6.5" fill="var(--art-snow)" strokeWidth="1.7" />
        <g className="anim-blink" fill={INK} stroke="none">
          <circle cx="34.5" cy="33.5" r="3.4" /><circle cx="64.5" cy="33.5" r="3.4" />
        </g>
        <g fill="var(--art-blush)" stroke="none">
          <ellipse cx="28" cy="54" rx="4" ry="2.5" /><ellipse cx="68" cy="54" rx="4" ry="2.5" />
        </g>
        <path d="M32 53q16 13 32 0" fill="none" strokeWidth="2.3" strokeLinecap="round" />
        <path className="frog-tongue" d="M48 59q18 4 34-16" fill="none" stroke="var(--art-pink)" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M34 80q-3 7-10 8h17M62 80q3 7 10 8H55" fill="var(--art-green)" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M27 48q3-4 7-5" fill="none" stroke={SHINE} strokeWidth="2.8" strokeLinecap="round" />
      </g>
    </>
  );
}

/** Stachelkleid: Zacken rund um einen Halbkreis */
const SPINES = (() => {
  const points: string[] = [];
  for (let i = 0; i <= 22; i += 1) {
    const angle = Math.PI * (1.1 - (i / 22) * 0.98);
    const radius = i % 2 ? 1 : 1.2;
    points.push(`${(43 + Math.cos(angle) * 33 * radius).toFixed(1)} ${(76 - Math.sin(angle) * 41 * radius).toFixed(1)}`);
  }
  return `M10 86L${points.join('L')}L72 88Z`;
})();

function Hedgehog() {
  return (
    <g className="hedgehog-body" strokeLinejoin="round" stroke={INK}>
      <g className="anim-waddle">
        <path d="M24 84h11v8H24ZM56 84h11v8H56Z" fill="var(--art-ginger)" strokeWidth="2.3" />
        <path d="M56 50q16-2 22 14 10 3 11 9 0 6-8 8-8 6-28 5Z" fill="var(--art-ginger-light)" strokeWidth="2.6" />
        <path d={SPINES} fill="var(--art-wood)" strokeWidth="2.6" />
        <path d="M22 66l-5-4M31 55l-4-6M42 50l-1-7M53 51l3-7M27 77l-6-2M36 66l-4-5M46 61l-1-6M56 62l3-5M40 77l-4-5M51 73l-1-6" stroke="var(--art-wood-dark)" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="63" cy="57" r="5.5" fill="var(--art-ginger)" strokeWidth="2.2" />
        <ellipse cx="88" cy="72" rx="4" ry="3.5" fill={INK} strokeWidth="1" />
        <ellipse cx="71" cy="77" rx="3.8" ry="2.3" fill="var(--art-blush)" stroke="none" />
        <g className="anim-blink">
          <ellipse cx="75" cy="67" rx="2.7" ry="3.3" fill={INK} stroke="none" />
          <circle cx="76" cy="65.5" r="1" fill="var(--art-snow)" stroke="none" />
        </g>
        <path d="M79 79q-3 3-7 2" fill="none" strokeWidth="1.9" strokeLinecap="round" />
        <g className="hedgehog-apple">
          <path d="M38 34q-9-1-9-10 1-8 9-6 8-2 9 6 0 9-9 10Z" fill="var(--art-red)" strokeWidth="2.3" />
          <path d="M38 18q0-5 3-7" fill="none" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M40 14q5-5 10-2-4 5-10 2Z" fill="var(--art-green-mid)" strokeWidth="1.7" />
          <path d="M33 25q0-3 2.5-3.5" fill="none" stroke={SHINE} strokeWidth="2" strokeLinecap="round" />
        </g>
      </g>
    </g>
  );
}

function Mouse() {
  return (
    <g className="mouse-body" strokeLinejoin="round" stroke={INK}>
      <path className="mouse-tail" d="M22 84Q4 86 6 70t10-10" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path className="mouse-tail" d="M22 84Q4 86 6 70t10-10" fill="none" stroke="var(--art-pink-light)" strokeWidth="2.4" strokeLinecap="round" />
      <g className="mouse-balloon">
        <path d="M78 66Q88 48 80 32" fill="none" strokeWidth="1.9" />
        <path d="M80 6q10 0 10 11-1 10-10 15-9-5-10-15 0-11 10-11ZM80 31l-3 4h6Z" fill="var(--art-pink)" strokeWidth="2.3" />
        <path d="M75 16q0-4 3-5.5" fill="none" stroke={SHINE} strokeWidth="2.2" strokeLinecap="round" />
      </g>
      <g className="anim-waddle">
        <path d="M34 88h14v4H32q-1-4 2-4ZM54 88h13q2 0 2 4H54Z" fill="var(--art-pink-light)" strokeWidth="2.1" />
        <path d="M46 46c18 0 25 14 25 27 0 11-7 17-25 17s-27-5-27-17c0-14 9-27 27-27Z" fill="var(--art-mouse)" strokeWidth="2.7" />
        <path d="M54 62c9 0 12 6 12 13 0 8-5 12-13 12s-12-5-12-12 4-13 13-13Z" fill="var(--art-snow)" stroke="none" />
        <circle cx="31" cy="30" r="12" fill="var(--art-mouse)" strokeWidth="2.5" />
        <circle cx="31" cy="30" r="6.5" fill="var(--art-pink-light)" stroke="none" />
        <circle cx="62" cy="28" r="11" fill="var(--art-mouse)" strokeWidth="2.5" />
        <circle cx="62" cy="28" r="6" fill="var(--art-pink-light)" stroke="none" />
        <path d="M46 26c15 0 24 9 25 20 0 9-10 14-24 14S24 54 24 44c0-10 8-18 22-18Z" fill="var(--art-mouse)" strokeWidth="2.7" />
        <Face x={50} y={42} gap={7.5} size={2.9} mouth={false} />
        <ellipse cx="51" cy="49" rx="3.3" ry="2.5" fill="var(--art-pink)" strokeWidth="1.7" />
        <path d="M51 51.5v2.5M47.5 54q3.5 2.5 7 0" fill="none" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M40 51l-11-1M40 53.5l-10 3M62 51l10-2M62 53.5l9 2" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M36 28L45 5l12 21q-11 5-21 2Z" fill="var(--art-teal)" strokeWidth="2.3" />
        <path d="M41 17l8-3M39 23l13-4" stroke="var(--art-gold)" strokeWidth="2.8" />
        <circle cx="45" cy="5" r="3.4" fill="var(--art-gold)" strokeWidth="1.9" />
        <path d="M66 66q8 3 12-1" fill="none" strokeWidth="7" strokeLinecap="round" />
        <path d="M66 66q8 3 12-1" fill="none" stroke="var(--art-mouse)" strokeWidth="3" strokeLinecap="round" />
      </g>
    </g>
  );
}

const ART: Record<Exclude<CompanionId, 'gingerbread'>, () => ReactNode> = {
  xmasTree: XmasTree,
  snowman: Snowman,
  giftBox: GiftBox,
  reindeer: Reindeer,
  xmasBell: XmasBell,
  xmasCandle: XmasCandle,
  xmasStocking: XmasStocking,
  happySun: HappySun,
  paperPlane: PaperPlane,
  flowerPot: FlowerPot,
  kite: Kite,
  umbrella: Umbrella,
  rubberDuck: RubberDuck,
  rainCloud: RainCloud,
  mushroom: Mushroom,
  pumpkin: Pumpkin,
  autumnLeaf: AutumnLeaf,
  teaMug: TeaMug,
  acorn: Acorn,
  balloons: Balloons,
  cake: Cake,
  partyHat: PartyHat,
  starSpark: StarSpark,
  penguin: Penguin,
  bee: Bee,
  frog: Frog,
  hedgehog: Hedgehog,
  mouse: Mouse,
};

export function CompanionArt({ id, maskId }: { id: CompanionId; maskId: string }) {
  const Art = id === 'gingerbread' ? null : ART[id];
  return (
    <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
      {Art ? <Art /> : <Gingerbread maskId={maskId} />}
    </svg>
  );
}
