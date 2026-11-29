import { useMemo, useState } from 'react';

interface NeedleTuft {
  key: string;
  x: number;
  y: number;
  deg: number;
  fill: string;
  scale: number;
}

const GREENS = ['#0f4d34', '#166646', '#1f8257'] as const;
const LIGHT_MODES = ['normal', 'fast', 'steady'] as const;
type LightMode = (typeof LIGHT_MODES)[number];

function computeTufts(
  arcs: readonly (readonly [number, number, number])[],
  arcY0: number,
  arcYm: number,
  scale: number,
): NeedleTuft[] {
  const result: NeedleTuft[] = [];
  arcs.forEach(([x0, xm, x1], arcIdx) => {
    const steps = 15;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const mt = 1 - t;
      const x = mt * mt * x0 + 2 * mt * t * xm + t * t * x1;
      const y = mt * mt * arcY0 + 2 * mt * t * arcYm + t * t * arcY0;
      const dx = 2 * mt * (xm - x0) + 2 * t * (x1 - xm);
      const dy = 2 * mt * (arcYm - arcY0) + 2 * t * (arcY0 - arcYm);
      const deg = (Math.atan2(dy, dx) * 180) / Math.PI + (i % 2 === 0 ? 6 : -6);
      result.push({
        key: `${arcIdx}-${i}`,
        x,
        y,
        deg,
        fill: GREENS[i % GREENS.length],
        scale,
      });
    }
  });
  return result;
}

function buildSpinePath(
  arcs: readonly (readonly [number, number, number])[],
  arcY0: number,
  arcYm: number,
): string {
  return (
    `M${arcs[0][0]},${arcY0} ` +
    arcs.map(([, xm, x1]) => `Q${xm},${arcYm} ${x1},${arcY0}`).join(' ')
  );
}

const DESKTOP_ARCS: readonly (readonly [number, number, number])[] = [
  [8, 122, 240],
  [240, 360, 480],
  [480, 600, 720],
  [720, 838, 952],
];

const MOBILE_ARCS: readonly (readonly [number, number, number])[] = [
  [8, 122, 240],
  [240, 358, 472],
];

interface ChristmasGarlandProps {
  calm: boolean;
}

export function ChristmasGarland({ calm }: ChristmasGarlandProps) {
  const [modeIndex, setModeIndex] = useState(0);
  const mode: LightMode = calm ? 'steady' : LIGHT_MODES[modeIndex];

  const desktopTufts = useMemo(() => computeTufts(DESKTOP_ARCS, 15, 45, 1), []);
  const mobileTufts = useMemo(() => computeTufts(MOBILE_ARCS, 16, 50, 1.18), []);
  const desktopSpine = useMemo(() => buildSpinePath(DESKTOP_ARCS, 15, 45), []);
  const mobileSpine = useMemo(() => buildSpinePath(MOBILE_ARCS, 16, 50), []);

  function cycleMode() {
    setModeIndex((prev) => (prev + 1) % LIGHT_MODES.length);
  }

  const modeClass =
    mode === 'fast' ? 'garland-fast' : mode === 'steady' ? 'garland-steady' : '';

  return (
    <button
      type="button"
      className={`xmas-garland ${modeClass}`}
      onClick={cycleMode}
      title="Tannenkette anklicken für Licht-Modus"
      aria-label="Weihnachts-Tannenkette Licht-Modus wechseln"
    >
      {/* Handy-Variante: 2 kräftige, große Tannen-Bögen */}
      <svg
        viewBox="0 0 480 76"
        preserveAspectRatio="xMidYMin slice"
        className="xmas-garland-svg xmas-garland-mobile"
        aria-hidden="true"
      >
        <path d={mobileSpine} fill="none" stroke="#141b26" strokeWidth="16.5" strokeLinecap="round" />
        <path d={mobileSpine} fill="none" stroke="#145c3f" strokeWidth="10.6" strokeLinecap="round" />
        {mobileTufts.map((tuft) => (
          <g
            key={tuft.key}
            transform={`translate(${tuft.x.toFixed(1)},${tuft.y.toFixed(1)}) rotate(${tuft.deg.toFixed(1)}) scale(${tuft.scale})`}
          >
            <polygon
              points="-10,-2 -4,-14 2,-3 8,-13 11,-1 7,13 1,4 -5,14 -11,3"
              fill={tuft.fill}
              stroke="#141b26"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <line x1="-5" y1="-2" x2="-2" y2="-9" stroke="#2ca06c" strokeWidth="1.4" strokeLinecap="round" />
            <line x1="3" y1="2" x2="6" y2="9" stroke="#2ca06c" strokeWidth="1.4" strokeLinecap="round" />
          </g>
        ))}

        <path d="M12,18 Q122,52 240,18 Q358,52 468,18" fill="none" stroke="#141b26" strokeWidth="2.2" strokeLinecap="round" />

        <g stroke="#141b26" strokeWidth="2.4" strokeLinejoin="round" transform="translate(240,14)">
          <ellipse cx="-12" cy="0" rx="11" ry="6" transform="rotate(-18 -12 0)" fill="#c42d34" />
          <ellipse cx="12" cy="0" rx="11" ry="6" transform="rotate(18 12 0)" fill="#c42d34" />
          <circle cx="0" cy="0" r="5.5" fill="#ffd447" />
        </g>

        <g stroke="#141b26" strokeWidth="2.4">
          <g className="garland-bauble">
            <line x1="122" y1="36" x2="122" y2="46" />
            <circle cx="122" cy="56" r="10.5" fill="#e03a3e" />
            <circle cx="118.5" cy="52.5" r="2.8" fill="#ffffff" stroke="none" />
          </g>
          <g className="garland-bauble" style={{ animationDelay: '0.8s' }}>
            <line x1="358" y1="36" x2="358" y2="46" />
            <circle cx="358" cy="56" r="10.5" fill="#ffd447" />
            <circle cx="354.5" cy="52.5" r="2.8" fill="#ffffff" stroke="none" />
          </g>
          <circle cx="58" cy="31" r="7.5" fill="#ffd447" />
          <circle cx="186" cy="31" r="7.5" fill="#6ec3ff" />
          <circle cx="294" cy="31" r="7.5" fill="#e03a3e" />
          <circle cx="422" cy="31" r="7.5" fill="#6ec3ff" />
        </g>

        <g stroke="#141b26" strokeWidth="2">
          <circle className="garland-bulb-a" cx="34" cy="24" r="5.5" fill="#fff29c" />
          <circle className="garland-bulb-b" cx="88" cy="37" r="5.5" fill="#ff6b6b" />
          <circle className="garland-bulb-c" cx="156" cy="37" r="5.5" fill="#fff29c" />
          <circle className="garland-bulb-a" cx="212" cy="24" r="5.5" fill="#7be3a8" />
          <circle className="garland-bulb-b" cx="268" cy="24" r="5.5" fill="#fff29c" />
          <circle className="garland-bulb-c" cx="324" cy="37" r="5.5" fill="#ff6b6b" />
          <circle className="garland-bulb-a" cx="392" cy="37" r="5.5" fill="#fff29c" />
          <circle className="garland-bulb-b" cx="446" cy="24" r="5.5" fill="#7be3a8" />
        </g>
      </svg>

      {/* Desktop/Tablet-Variante: 4 üppige Tannen-Bögen */}
      <svg
        viewBox="0 0 960 72"
        preserveAspectRatio="xMidYMin meet"
        className="xmas-garland-svg xmas-garland-desktop"
        aria-hidden="true"
      >
        <path d={desktopSpine} fill="none" stroke="#141b26" strokeWidth="14" strokeLinecap="round" />
        <path d={desktopSpine} fill="none" stroke="#145c3f" strokeWidth="9" strokeLinecap="round" />
        {desktopTufts.map((tuft) => (
          <g
            key={tuft.key}
            transform={`translate(${tuft.x.toFixed(1)},${tuft.y.toFixed(1)}) rotate(${tuft.deg.toFixed(1)})`}
          >
            <polygon
              points="-10,-2 -4,-14 2,-3 8,-13 11,-1 7,13 1,4 -5,14 -11,3"
              fill={tuft.fill}
              stroke="#141b26"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <line x1="-5" y1="-2" x2="-2" y2="-9" stroke="#2ca06c" strokeWidth="1.4" strokeLinecap="round" />
            <line x1="3" y1="2" x2="6" y2="9" stroke="#2ca06c" strokeWidth="1.4" strokeLinecap="round" />
          </g>
        ))}

        <path d="M16,18 Q122,48 240,18 Q360,48 480,18 Q600,48 720,18 Q838,48 944,18" fill="none" stroke="#141b26" strokeWidth="2" strokeLinecap="round" />

        <g stroke="#141b26" strokeWidth="2.2" strokeLinejoin="round">
          {[240, 480, 720].map((bx) => (
            <g key={bx} transform={`translate(${bx},13)`}>
              <ellipse cx="-10" cy="0" rx="9" ry="5" transform="rotate(-18 -10 0)" fill="#c42d34" />
              <ellipse cx="10" cy="0" rx="9" ry="5" transform="rotate(18 10 0)" fill="#c42d34" />
              <circle cx="0" cy="0" r="4.5" fill="#ffd447" />
            </g>
          ))}
        </g>

        <g stroke="#141b26" strokeWidth="2.2">
          <g className="garland-bauble">
            <line x1="122" y1="34" x2="122" y2="43" />
            <circle cx="122" cy="51" r="8.5" fill="#e03a3e" />
            <circle cx="119" cy="48" r="2.2" fill="#ffffff" stroke="none" />
          </g>
          <g className="garland-bauble" style={{ animationDelay: '0.6s' }}>
            <line x1="360" y1="34" x2="360" y2="43" />
            <circle cx="360" cy="51" r="8.5" fill="#ffd447" />
            <circle cx="357" cy="48" r="2.2" fill="#ffffff" stroke="none" />
          </g>
          <g className="garland-bauble" style={{ animationDelay: '1.2s' }}>
            <line x1="600" y1="34" x2="600" y2="43" />
            <circle cx="600" cy="51" r="8.5" fill="#e03a3e" />
            <circle cx="597" cy="48" r="2.2" fill="#ffffff" stroke="none" />
          </g>
          <g className="garland-bauble" style={{ animationDelay: '1.8s' }}>
            <line x1="838" y1="34" x2="838" y2="43" />
            <circle cx="838" cy="51" r="8.5" fill="#ffd447" />
            <circle cx="835" cy="48" r="2.2" fill="#ffffff" stroke="none" />
          </g>
          <circle cx="64" cy="30" r="6" fill="#ffd447" />
          <circle cx="182" cy="30" r="6" fill="#6ec3ff" />
          <circle cx="302" cy="30" r="6" fill="#e03a3e" />
          <circle cx="420" cy="30" r="6" fill="#6ec3ff" />
          <circle cx="540" cy="30" r="6" fill="#ffd447" />
          <circle cx="660" cy="30" r="6" fill="#6ec3ff" />
          <circle cx="780" cy="30" r="6" fill="#e03a3e" />
          <circle cx="896" cy="30" r="6" fill="#6ec3ff" />
        </g>

        <g stroke="#141b26" strokeWidth="1.8">
          <circle className="garland-bulb-a" cx="38" cy="24" r="4.5" fill="#fff29c" />
          <circle className="garland-bulb-b" cx="92" cy="35" r="4.5" fill="#ff6b6b" />
          <circle className="garland-bulb-c" cx="154" cy="35" r="4.5" fill="#fff29c" />
          <circle className="garland-bulb-a" cx="208" cy="24" r="4.5" fill="#7be3a8" />
          <circle className="garland-bulb-b" cx="272" cy="24" r="4.5" fill="#fff29c" />
          <circle className="garland-bulb-c" cx="330" cy="35" r="4.5" fill="#ff6b6b" />
          <circle className="garland-bulb-a" cx="390" cy="35" r="4.5" fill="#fff29c" />
          <circle className="garland-bulb-b" cx="448" cy="24" r="4.5" fill="#7be3a8" />
          <circle className="garland-bulb-c" cx="512" cy="24" r="4.5" fill="#fff29c" />
          <circle className="garland-bulb-a" cx="570" cy="35" r="4.5" fill="#ff6b6b" />
          <circle className="garland-bulb-b" cx="630" cy="35" r="4.5" fill="#fff29c" />
          <circle className="garland-bulb-c" cx="688" cy="24" r="4.5" fill="#7be3a8" />
          <circle className="garland-bulb-a" cx="752" cy="24" r="4.5" fill="#fff29c" />
          <circle className="garland-bulb-b" cx="810" cy="35" r="4.5" fill="#ff6b6b" />
          <circle className="garland-bulb-c" cx="868" cy="35" r="4.5" fill="#fff29c" />
          <circle className="garland-bulb-a" cx="924" cy="24" r="4.5" fill="#7be3a8" />
        </g>
      </svg>
    </button>
  );
}
