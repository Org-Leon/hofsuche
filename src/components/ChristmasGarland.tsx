import { useState } from 'react';

const INK = 'var(--contour)';
const LIGHT_MODES = ['normal', 'fast', 'steady'] as const;
type LightMode = (typeof LIGHT_MODES)[number];

const BAUBLES = ['--art-red', '--art-gold', '--art-blue'] as const;
const LIGHTS = ['--art-gold-light', '--art-red-light', '--art-green-light', '--art-blue-light'] as const;

interface GarlandSpec {
  width: number;
  height: number;
  arcs: number;
  /** Höhe der Aufhängung und tiefster Punkt der Bögen */
  top: number;
  sag: number;
  /** Größe von Nadeln, Kugeln und Lichtern */
  scale: number;
}

const MOBILE: GarlandSpec = { width: 480, height: 76, arcs: 2, top: 14, sag: 15, scale: 1.12 };
const DESKTOP: GarlandSpec = { width: 960, height: 72, arcs: 4, top: 14, sag: 16, scale: 1 };

interface GarlandShape {
  /** Alle Nadelzweige einer Lage als ein Pfad: so bekommt die Kette eine gemeinsame Kontur */
  needles: [string, string, string];
  tinsel: string;
  bows: number[];
  hanging: { x: number; y: number; color: string }[];
  baubles: { x: number; y: number; color: string }[];
  lights: { x: number; y: number; angle: number; color: string; group: string }[];
}

function buildGarland({ width, arcs, top, sag, scale }: GarlandSpec): GarlandShape {
  const span = (width - 16) / arcs;
  const at = (arc: number, t: number) => ({
    x: 8 + (arc + t) * span,
    y: top + sag * 4 * t * (1 - t),
    angle: Math.atan((sag * 4 * (1 - 2 * t)) / span),
  });

  const needles: [string, string, string] = ['', '', ''];
  const steps = Math.round(span / (3.9 * scale));
  for (let arc = 0; arc < arcs; arc += 1) {
    for (let i = 0; i <= steps; i += 1) {
      const { x, y, angle } = at(arc, i / steps);
      // Jede Nadel wächst schräg nach vorn; Länge und Winkel schwanken ein wenig
      [-1, 1].forEach((side) => {
        const wobble = ((i * 7 + arc * 3 + (side > 0 ? 2 : 0)) % 5) - 2;
        const direction = angle + side * (1.12 + wobble * 0.15);
        const length = (13.5 + ((i * 3) % 4)) * scale;
        needles[(i + (side > 0 ? 1 : 0)) % 3] +=
          `M${x.toFixed(1)} ${y.toFixed(1)}l${(Math.cos(direction) * length).toFixed(1)} ${(Math.sin(direction) * length).toFixed(1)}`;
      });
    }
  }

  const spots = Array.from({ length: arcs }, (_, arc) => arc);
  // Das Goldband schlängelt sich um die Kette
  const winds = arcs * 5;
  const tinsel = Array.from({ length: winds * 8 + 1 }, (_, i) => {
    const position = (i / (winds * 8)) * arcs;
    const arc = Math.min(arcs - 1, Math.floor(position));
    const { x, y } = at(arc, position - arc);
    return `${i ? 'L' : 'M'}${x.toFixed(1)} ${(y + Math.sin((i * Math.PI) / 4) * 5 * scale).toFixed(1)}`;
  }).join('');

  return {
    needles,
    tinsel,
    bows: spots.slice(1).map((arc) => at(arc, 0).x),
    hanging: spots.map((arc) => ({ ...at(arc, 0.5), color: BAUBLES[arc % 2] })),
    baubles: spots.flatMap((arc) => [0.24, 0.76].map((t, i) => ({ ...at(arc, t), color: BAUBLES[(arc + i * 2 + 1) % 3] }))),
    lights: spots.flatMap((arc) =>
      [0.12, 0.36, 0.64, 0.88].map((t, i) => {
        const index = arc * 4 + i;
        return { ...at(arc, t), color: LIGHTS[index % 4], group: 'abc'[index % 3] };
      }),
    ),
  };
}

const SHAPES = { mobile: buildGarland(MOBILE), desktop: buildGarland(DESKTOP) };

function GarlandArt({ spec, shape, className, fit }: { spec: GarlandSpec; shape: GarlandShape; className: string; fit: 'slice' | 'meet' }) {
  const { scale } = spec;
  const [dark, mid, light] = shape.needles;
  return (
    <svg viewBox={`0 0 ${spec.width} ${spec.height}`} preserveAspectRatio={`xMidYMin ${fit}`} className={`xmas-garland-svg ${className}`} aria-hidden="true">
      <g fill="none" strokeLinecap="round">
        <path d={dark + mid + light} stroke={INK} strokeWidth={6.6 * scale} />
        <path d={dark} stroke="var(--art-green-dark)" strokeWidth={3.4 * scale} />
        <path d={mid} stroke="var(--art-green)" strokeWidth={3.2 * scale} />
        <path d={light} stroke="var(--art-green-mid)" strokeWidth={2.6 * scale} />
        <path d={shape.tinsel} stroke={INK} strokeWidth={4.4 * scale} strokeLinejoin="round" />
        <path d={shape.tinsel} stroke="var(--art-gold)" strokeWidth={2 * scale} strokeLinejoin="round" />
      </g>

      {shape.lights.map(({ x, y, angle, color, group }) => (
        <g key={x} transform={`translate(${x} ${y + 5 * scale}) rotate(${(angle * 180) / Math.PI}) scale(${scale})`} stroke={INK} strokeLinejoin="round">
          <path d="M-2.3 0h4.6v3h-4.6Z" fill="var(--art-wood-dark)" strokeWidth="1.5" />
          <path className={`garland-bulb-${group}`} d="M-2.8 3h5.6q3 5-2.8 10.5Q-5.8 8-2.8 3Z" fill={`var(${color})`} strokeWidth="1.7" />
        </g>
      ))}

      {shape.baubles.map(({ x, y, color }) => (
        <g key={x} transform={`translate(${x} ${y + 9 * scale}) scale(${scale})`} stroke={INK}>
          <rect x="-2" y="-8.5" width="4" height="3.5" fill="var(--art-gold)" strokeWidth="1.4" />
          <circle r="6.3" fill={`var(${color})`} strokeWidth="2" />
          <path d="M-3.3-.5q0-3 3-3.3" fill="none" stroke="var(--art-shine)" strokeWidth="1.9" strokeLinecap="round" />
        </g>
      ))}

      {shape.hanging.map(({ x, y, color }, index) => (
        <g key={x} transform={`translate(${x} ${y + 1.5 * scale}) scale(${scale})`}>
          <g className="garland-bauble" style={{ animationDelay: `${index * -0.8}s` }} stroke={INK}>
            <path d="M0 0v10" strokeWidth="1.8" />
            <rect x="-2.7" y="8.5" width="5.4" height="4" rx="1" fill="var(--art-gold)" strokeWidth="1.6" />
            <circle cy="20.5" r="9.2" fill={`var(${color})`} strokeWidth="2.2" />
            <path d="M-8.7 19q4.3 3 8.7 0t8.7 0v3.4q-4.3-3-8.7 0t-8.7 0Z" fill="var(--art-snow)" stroke="none" />
            <path d="M5 13.5a8.5 8.5 0 0 1-6 15.2q8-4 6-15.2Z" fill="var(--art-shade)" stroke="none" />
            <path d="M-5.5 17q.8-3.2 4-3.9" fill="none" stroke="var(--art-shine)" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        </g>
      ))}

      {shape.bows.map((x) => (
        <g key={x} transform={`translate(${x} ${spec.top + 1}) scale(${scale})`} stroke={INK} strokeWidth="2" strokeLinejoin="round" fill="var(--art-red)">
          <path d="M-2 2l-9 14 5.5-.5 2 4.5L1 5ZM2 2l9 14-5.5-.5-2 4.5L-1 5Z" fill="var(--art-red-dark)" />
          <path d="M0 0C-7-10-18-9-17-1c1 6 11 7 17 1ZM0 0c7-10 18-9 17-1-1 6-11 7-17 1Z" />
          <path d="M-4-1.5q-5-4-9-2.5M4-1.5q5-4 9-2.5" fill="none" stroke="var(--art-red-light)" strokeWidth="1.7" strokeLinecap="round" />
          <circle r="4.2" fill="var(--art-gold)" />
        </g>
      ))}
    </svg>
  );
}

interface ChristmasGarlandProps {
  calm: boolean;
}

export function ChristmasGarland({ calm }: ChristmasGarlandProps) {
  const [modeIndex, setModeIndex] = useState(0);
  const mode: LightMode = calm ? 'steady' : LIGHT_MODES[modeIndex];
  const modeClass = mode === 'normal' ? '' : `garland-${mode}`;

  return (
    <button
      type="button"
      className={`xmas-garland ${modeClass}`}
      onClick={() => setModeIndex((prev) => (prev + 1) % LIGHT_MODES.length)}
      title="Lichterkette umschalten"
      aria-label="Lichterkette umschalten"
    >
      {/* Handy: zwei große Bögen, ab Tablet vier */}
      <GarlandArt spec={MOBILE} shape={SHAPES.mobile} className="xmas-garland-mobile" fit="slice" />
      <GarlandArt spec={DESKTOP} shape={SHAPES.desktop} className="xmas-garland-desktop" fit="meet" />
    </button>
  );
}
