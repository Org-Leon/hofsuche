import { useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { createTangle, findKnots, KNOT_ROUNDS } from '../../../core/giftGame';
import type { Point } from '../../../core/giftGame';
import { GameFrame } from './GameFrame';
import type { GameProps } from './GameFrame';

const INK = 'var(--contour)';
const SIZE = 340;
const NEXT_ROUND_MS = 900;
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-0.035, 0],
  ArrowRight: [0.035, 0],
  ArrowUp: [0, -0.035],
  ArrowDown: [0, 0.035],
};
const PIN_COLORS = ['--tone-1-solid', '--tone-2-solid', '--tone-3-solid'];

const clamp = (value: number) => Math.max(0.05, Math.min(0.95, value));

/** Schicht 1: Perlen verschieben, bis sich keine Schnur mehr kreuzt */
export function KnotGame({ onSolved, canSkip }: GameProps) {
  const [round, setRound] = useState(0);
  const [tangle, setTangle] = useState(() => createTangle(KNOT_ROUNDS[0]));
  const [points, setPoints] = useState<Point[]>(tangle.start);
  const [held, setHeld] = useState<number | null>(null);
  /** Per Tipp an ihren Platz gelegte Perlen */
  const [placed, setPlaced] = useState<number[]>([]);
  const [free, setFree] = useState(false);
  const boardRef = useRef<SVGSVGElement | null>(null);

  const { count, tangled } = findKnots(points, tangle.cords);

  /** Gewertet wird erst beim Loslassen, nicht im Vorbeiziehen */
  function settle(next: Point[]) {
    if (free || findKnots(next, tangle.cords).count > 0) return;
    setFree(true);
    window.setTimeout(() => {
      if (round + 1 >= KNOT_ROUNDS.length) {
        onSolved();
        return;
      }
      const fresh = createTangle(KNOT_ROUNDS[round + 1]);
      setTangle(fresh);
      setPoints(fresh.start);
      setPlaced([]);
      setRound(round + 1);
      setFree(false);
    }, NEXT_ROUND_MS);
  }

  function move(pin: number, to: Point): Point[] {
    const next = points.map((point, i) => (i === pin ? { x: clamp(to.x), y: clamp(to.y) } : point));
    setPoints(next);
    return next;
  }

  function handleMove(event: PointerEvent<SVGSVGElement>) {
    if (held === null || free || !boardRef.current) return;
    const box = boardRef.current.getBoundingClientRect();
    move(held, { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height });
  }

  function handleRelease() {
    if (held === null) return;
    setHeld(null);
    settle(points);
  }

  function handleKey(event: KeyboardEvent, pin: number) {
    const step = ARROWS[event.key];
    if (!step || free) return;
    event.preventDefault();
    settle(move(pin, { x: points[pin].x + step[0], y: points[pin].y + step[1] }));
  }

  /** Legt drei Perlen dorthin, wo sie in einer sicheren Lösung liegen */
  function handleTip() {
    const next = [...points];
    const picks = tangle.cords
      .flatMap((cord, i) => (tangled.has(i) ? [...cord] : []))
      .concat(points.map((_, i) => i))
      .filter((pin, i, all) => !placed.includes(pin) && all.indexOf(pin) === i)
      .slice(0, 3);
    for (const pin of picks) next[pin] = tangle.solved[pin];
    setPlaced([...placed, ...picks]);
    setPoints(next);
    settle(next);
  }

  return (
    <GameFrame
      title="Knoten entwirren"
      rule="Zieh die Perlen, bis sich keine Schnur mehr kreuzt."
      status={free ? 'Gelöst!' : `${round + 1}/${KNOT_ROUNDS.length} · ${count} Knoten`}
      done={free}
      canSkip={canSkip}
      onTip={handleTip}
      onSolved={onSolved}
    >
      <svg
        ref={boardRef}
        className={`gift-board knot-board ${free ? 'is-free' : ''}`}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="group"
        aria-label="Schnüre und Perlen"
        onPointerMove={handleMove}
        onPointerUp={handleRelease}
        onPointerCancel={handleRelease}
      >
        {[false, true].map((bad) =>
          tangle.cords.map(([a, b], i) => {
            if (tangled.has(i) !== bad) return null;
            const line = `M${points[a].x * SIZE} ${points[a].y * SIZE}L${points[b].x * SIZE} ${points[b].y * SIZE}`;
            return (
              <g key={i} className="knot-cord" data-cord={`${a}-${b}`} fill="none" strokeLinecap="round">
                <path d={line} stroke={INK} strokeWidth="8.5" />
                <path d={line} stroke={bad ? 'var(--danger-solid)' : 'var(--gift-ribbon)'} strokeWidth="4.6" />
                {!bad && <path d={line} stroke="var(--gift-shine)" strokeWidth="1.4" />}
              </g>
            );
          }),
        )}
        {points.map((point, pin) => (
          <g
            key={pin}
            className={`knot-pin ${held === pin ? 'is-held' : ''}`}
            data-pin={pin}
            transform={`translate(${point.x * SIZE} ${point.y * SIZE})`}
            role="button"
            tabIndex={0}
            aria-label={`Perle ${pin + 1}`}
            onPointerDown={(event) => {
              if (free) return;
              event.preventDefault();
              boardRef.current?.setPointerCapture(event.pointerId);
              setHeld(pin);
            }}
            onKeyDown={(event) => handleKey(event, pin)}
          >
            <circle r="24" fill="transparent" />
            <circle className="knot-focus" r="19" fill="none" />
            <circle r="13" fill={`var(${PIN_COLORS[pin % 3]})`} stroke={INK} strokeWidth="3" />
            <path d="M-6-3q1-4 5-5" fill="none" stroke="var(--gift-shine)" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        ))}
      </svg>
    </GameFrame>
  );
}
