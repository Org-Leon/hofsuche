import { useEffect, useRef, useState } from 'react';
import { isSealHit, nextSealTarget, SEAL_COUNT, SEAL_HITS, sealPace } from '../../../core/giftGame';
import { GameFrame } from './GameFrame';
import type { GameProps } from './GameFrame';

const INK = 'var(--contour)';
const CENTER = 170;
const RING = 128;
const NEXT_SEAL_MS = 800;
const CRACKS = [
  'M170 170L150 138L158 112L142 92',
  'M170 170L206 160L222 176L252 168',
  'M170 170L160 206L176 226L164 252',
  'M170 170L132 184L118 172L90 186',
];

function polar(angle: number, radius: number): string {
  const rad = ((angle - 90) * Math.PI) / 180;
  return `${(CENTER + Math.cos(rad) * radius).toFixed(2)} ${(CENTER + Math.sin(rad) * radius).toFixed(2)}`;
}

function arc(target: number, width: number): string {
  return `M${polar(target - width / 2, RING)}A${RING} ${RING} 0 0 1 ${polar(target + width / 2, RING)}`;
}

/** Schicht 2: im richtigen Moment zuschlagen, viermal je Siegel, immer schneller */
export function SealGame({ onSolved, canSkip }: GameProps) {
  const [seal, setSeal] = useState(0);
  const [hits, setHits] = useState(0);
  const [target, setTarget] = useState(120);
  const [verdict, setVerdict] = useState<{ hit: boolean; count: number } | null>(null);
  /** Jeder Tipp macht das Feld dauerhaft breiter */
  const [ease, setEase] = useState(1);
  const [broken, setBroken] = useState(false);
  const needleRef = useRef<SVGGElement | null>(null);
  const angleRef = useRef(0);
  const directionRef = useRef(1);
  const lastTapRef = useRef(0);

  const pace = sealPace(seal, Math.min(hits, SEAL_HITS - 1));
  const width = Math.min(110, pace.width * ease);

  useEffect(() => {
    if (broken) return;
    // Der Zeiger ist das Spiel selbst; bei reduzierter Bewegung läuft er deutlich ruhiger
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.5 : 1;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const elapsed = Math.min(0.05, (now - last) / 1000);
      last = now;
      angleRef.current = (angleRef.current + directionRef.current * pace.speed * calm * elapsed + 360) % 360;
      needleRef.current?.setAttribute('transform', `rotate(${angleRef.current} ${CENTER} ${CENTER})`);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [pace.speed, broken]);

  function strike() {
    // Zeiger, Tastatur und Klick melden denselben Schlag nur einmal
    const now = performance.now();
    if (broken || now - lastTapRef.current < 180) return;
    lastTapRef.current = now;

    const hit = isSealHit(angleRef.current, target, width);
    setVerdict((prev) => ({ hit, count: (prev?.count ?? 0) + 1 }));
    if (!hit) {
      setHits(Math.max(0, hits - 1));
      return;
    }
    setHits(hits + 1);
    if (hits + 1 < SEAL_HITS) {
      directionRef.current *= -1;
      setTarget(directionRef.current > 0 ? nextSealTarget(angleRef.current) : (720 - nextSealTarget(-angleRef.current)) % 360);
      return;
    }
    setBroken(true);
    window.setTimeout(() => {
      if (seal + 1 >= SEAL_COUNT) {
        onSolved();
        return;
      }
      setSeal(seal + 1);
      setHits(0);
      setVerdict(null);
      setTarget(nextSealTarget(angleRef.current));
      directionRef.current = 1;
      setBroken(false);
    }, NEXT_SEAL_MS);
  }

  return (
    <GameFrame
      title="Siegel brechen"
      rule="Tippe, wenn der Zeiger im Feld ist. Daneben heilt ein Riss."
      status={broken ? 'Gebrochen!' : `Siegel ${seal + 1}/${SEAL_COUNT} · ${hits}/${SEAL_HITS}`}
      done={broken && seal + 1 >= SEAL_COUNT}
      canSkip={canSkip}
      onTip={() => setEase((prev) => prev * 1.45)}
      onSolved={onSolved}
    >
      <button
        type="button"
        id="btn-gift-seal"
        className="gift-board seal-board"
        aria-label="Zuschlagen"
        onPointerDown={strike}
        onKeyDown={(event) => {
          if (!event.repeat && (event.key === ' ' || event.key === 'Enter')) strike();
        }}
        onClick={(event) => {
          // Nur Klicks ohne Zeiger, z. B. von Vorlese-Hilfen
          if (event.detail === 0) strike();
        }}
      >
        <svg
          key={`${seal}-${verdict?.count ?? 0}`}
          className={verdict ? (verdict.hit ? 'is-hit' : 'is-miss') : undefined}
          viewBox="0 0 340 340"
          aria-hidden="true"
        >
          <circle cx={CENTER} cy={CENTER} r={RING} fill="none" stroke={INK} strokeWidth="36" />
          <circle cx={CENTER} cy={CENTER} r={RING} fill="none" stroke="var(--surface-elevated)" strokeWidth="30" />
          {!broken && (
            <>
              <path d={arc(target, width)} fill="none" stroke={INK} strokeWidth="30" />
              <path className="seal-target" data-target={target} data-width={width} d={arc(target, width - 2.4)} fill="none" stroke="var(--ok)" strokeWidth="27" />
            </>
          )}
          <g className={`seal-wax ${broken ? 'is-broken' : ''}`}>
            <path
              d="M170 78c18-6 30 8 46 12s34 0 42 16-4 26-2 42 14 28 6 44-28 14-42 26-20 32-40 32-30-18-46-28-36-8-44-26 8-28 8-46-14-30-6-46 26-10 42-16 20-6 36-10Z"
              fill="var(--gift-wax)"
              stroke={INK}
              strokeWidth="5"
              strokeLinejoin="round"
            />
            <circle cx={CENTER} cy={CENTER} r="58" fill="var(--gift-wax-dark)" stroke={INK} strokeWidth="3.5" />
            <path d="M170 204C128 176 126 144 148 140q14-2 22 14 8-16 22-14c22 4 20 36-22 64Z" fill="var(--gift-wax)" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
            <path d="M98 120q8-16 26-18" fill="none" stroke="var(--gift-shine)" strokeWidth="6" strokeLinecap="round" />
            {CRACKS.slice(0, hits).map((crack) => (
              <path key={crack} className="seal-crack" d={crack} fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
            ))}
          </g>
        </svg>
        {/* Eigene Ebene: der Zeiger darf beim Aufblitzen nicht neu beginnen */}
        <svg className="seal-needle" viewBox="0 0 340 340" aria-hidden="true">
          <g ref={needleRef} data-needle="">
            <path d="M170 22v42" stroke={INK} strokeWidth="13" strokeLinecap="round" />
            <path d="M170 22v42" stroke="var(--danger-solid)" strokeWidth="6.5" strokeLinecap="round" />
          </g>
        </svg>
      </button>
    </GameFrame>
  );
}
