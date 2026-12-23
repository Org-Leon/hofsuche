import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { ResolvedSkyScene } from '../core/skyScene';
import { AmbientCompanion } from './AmbientCompanion';
import type { CompanionId } from './CompanionArt';
import { FenceArt, GroundBitArt, HouseArt, PropArt, TreeArt } from './LandscapeArt';

interface Resident {
  id: CompanionId;
  /** Abstand zur Mitte und Höhe über dem Rand in Pixeln */
  x: number;
  y: number;
}

/** Wer wo steht. Das erste Tier läuft (oder fliegt) vor dem Haus auf und ab. */
const RESIDENTS: Record<ResolvedSkyScene, { roamer: CompanionId; flying?: boolean; standing: readonly Resident[] }> = {
  christmas: { roamer: 'penguin', standing: [{ id: 'xmasStocking', x: 142, y: 62 }] },
  sunny: { roamer: 'bee', flying: true, standing: [{ id: 'flowerPot', x: -92, y: 36 }, { id: 'kite', x: 146, y: 108 }] },
  rain: { roamer: 'frog', standing: [{ id: 'mushroom', x: -96, y: 38 }, { id: 'rubberDuck', x: 126, y: 32 }] },
  autumn: { roamer: 'hedgehog', standing: [{ id: 'teaMug', x: -132, y: 74 }, { id: 'acorn', x: 124, y: 34 }] },
  birthday: { roamer: 'mouse', standing: [{ id: 'partyHat', x: -84, y: 34 }, { id: 'starSpark', x: 148, y: 116 }] },
};

const at = (x: number, bottom: number, width: number): CSSProperties => ({
  left: `calc(50% + ${x}px)`,
  bottom,
  width,
});

const TREES = [
  { x: -186, y: 74, w: 70 }, { x: 164, y: 80, w: 58 }, { x: -300, y: 80, w: 84 }, { x: 268, y: 74, w: 78 }, { x: -440, y: 72, w: 66 },
  { x: 420, y: 78, w: 88 }, { x: -590, y: 78, w: 86 }, { x: 570, y: 70, w: 68 }, { x: -740, y: 70, w: 74 }, { x: 720, y: 74, w: 84 },
];
const FENCES = [-372, -268, 88, 336, 440, -640, 640];
const BITS = Array.from({ length: 22 }, (_, i) => ({ x: (i - 11) * 74 + ((i * 37) % 40), y: 6 + ((i * 29) % 46) }));

function House({ scene }: { scene: ResolvedSkyScene }) {
  const [open, setOpen] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      id="landscape-house"
      className={`land-house ${open ? 'is-open' : ''}`}
      aria-label="An der Haustür klopfen"
      onClick={() => {
        window.clearTimeout(timer.current);
        setOpen((prev) => prev + 1);
        timer.current = window.setTimeout(() => setOpen(0), 3200);
      }}
    >
      <HouseArt scene={scene} open={open} />
    </button>
  );
}

/** Der Boden, auf dem die App steht: Garten mit Haus, Bäumen und den Bewohnern der Szene */
export function SceneLandscape({ scene, calm }: { scene: ResolvedSkyScene; calm: boolean }) {
  const { roamer, flying, standing } = RESIDENTS[scene];
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [away, setAway] = useState(true);
  useEffect(() => {
    if (!hostRef.current) return;
    const observer = new IntersectionObserver(([entry]) => setAway(!entry.isIntersecting), { rootMargin: '80px' });
    observer.observe(hostRef.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={hostRef} className={`landscape ${calm ? 'is-calm' : ''} ${away ? 'is-away' : ''}`} data-land={scene}>
      <svg className="land-hills" viewBox="0 0 1200 190" preserveAspectRatio="none" aria-hidden="true">
        <path d="M-9 90Q150 40 320 78T640 62 960 76t249-14v140H-9Z" fill="var(--ground-far)" stroke="var(--contour)" strokeWidth="2.4" vectorEffect="non-scaling-stroke" />
      </svg>
      {TREES.map((tree, index) => (
        <span key={tree.x} className="land-item" style={at(tree.x, tree.y, tree.w)}>
          <TreeArt scene={scene} variant={index} />
        </span>
      ))}
      <svg className="land-hills" viewBox="0 0 1200 190" preserveAspectRatio="none" aria-hidden="true">
        <path d="M-9 117Q200 88 420 106t380-2 409 6v92H-9Z" fill="var(--ground)" stroke="var(--contour)" strokeWidth="2.4" vectorEffect="non-scaling-stroke" />
        <path d="M60 132q90-16 180-6M760 128q120-14 220 2" fill="none" stroke="var(--ground-light)" strokeWidth="4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      {FENCES.map((x) => (
        <span key={x} className="land-item" style={at(x, 64, 104)}>
          <FenceArt scene={scene} />
        </span>
      ))}
      <span className="land-item" style={at(-138, scene === 'autumn' ? 38 : 58, scene === 'christmas' ? 38 : scene === 'autumn' ? 70 : 54)}>
        <PropArt scene={scene} />
      </span>
      <House scene={scene} />
      {BITS.map((bit, index) => (
        <span key={bit.x} className="land-item" style={at(bit.x, bit.y, 26)}>
          <GroundBitArt scene={scene} variant={index} />
        </span>
      ))}
      {standing.map(({ id, x, y }) => (
        <span key={id} className="land-resident" style={{ left: `calc(50% + ${x}px)`, bottom: y }}>
          <AmbientCompanion id={id} calm={calm} />
        </span>
      ))}
      <span className={`land-roamer ${flying ? 'is-flying' : ''}`}>
        <AmbientCompanion id={roamer} calm={calm} />
      </span>
    </div>
  );
}
