import { useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import { Icon } from '../../components/Icon';
import type { RatedHome } from '../../core/homes';
import type { HomeChoice } from '../../core/types';
import { HomeCard } from './HomeCard';

const THRESHOLD = 95;
const FLY_MS = 280;
const STAMPS: Record<HomeChoice, string> = { yes: 'Will ich', no: 'Nö', super: 'Traumhof!' };

interface SwipeDeckProps {
  deck: RatedHome[];
  year: number;
  othersFor: (homeId: string) => string[];
  onVote: (home: RatedHome, choice: HomeChoice) => void;
  onDetails: (home: RatedHome) => void;
  onUndo: (() => void) | null;
}

function direction(x: number, y: number): HomeChoice | null {
  if (y < -THRESHOLD && Math.abs(y) > Math.abs(x)) return 'super';
  if (x > THRESHOLD) return 'yes';
  return x < -THRESHOLD ? 'no' : null;
}

/** Kartenstapel: rechts will ich, links nö, hoch ist der Traumhof. Geht auch mit Tasten und Pfeilen. */
export function SwipeDeck({ deck, year, othersFor, onVote, onDetails, onUndo }: SwipeDeckProps) {
  const [drag, setDrag] = useState({ x: 0, y: 0 });
  const [held, setHeld] = useState(false);
  const [leaving, setLeaving] = useState<HomeChoice | null>(null);
  const startRef = useRef<{ x: number; y: number; id: number; moved: boolean } | null>(null);
  const top = deck[0];

  function vote(choice: HomeChoice) {
    if (!top || leaving) return;
    setHeld(false);
    setLeaving(choice);
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(() => {
      setLeaving(null);
      setDrag({ x: 0, y: 0 });
      onVote(top, choice);
    }, calm ? 0 : FLY_MS);
  }

  function handleDown(event: PointerEvent<HTMLDivElement>) {
    if (leaving || event.button !== 0) return;
    startRef.current = { x: event.clientX, y: event.clientY, id: event.pointerId, moved: false };
  }

  function handleMove(event: PointerEvent<HTMLDivElement>) {
    const start = startRef.current;
    if (!start || start.id !== event.pointerId) return;
    const next = { x: event.clientX - start.x, y: event.clientY - start.y };
    if (!start.moved) {
      if (Math.hypot(next.x, next.y) < 8) return;
      start.moved = true;
      setHeld(true);
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    setDrag(next);
  }

  function handleUp(event: PointerEvent<HTMLDivElement>) {
    const start = startRef.current;
    startRef.current = null;
    if (!start?.moved) return;
    setHeld(false);
    const choice = event.type === 'pointerup' ? direction(event.clientX - start.x, event.clientY - start.y) : null;
    if (choice) vote(choice);
    else setDrag({ x: 0, y: 0 });
  }

  function handleKey(event: KeyboardEvent) {
    if ((event.target as HTMLElement).closest('button') && event.key === 'Enter') return;
    const choice = ({ ArrowRight: 'yes', ArrowLeft: 'no', ArrowUp: 'super' } as const)[event.key as 'ArrowRight'];
    if (!choice) return;
    event.preventDefault();
    vote(choice);
  }

  const leaning = leaving ?? direction(drag.x, drag.y);
  const strength = leaving ? 1 : Math.min(1, Math.max(Math.abs(drag.x), -drag.y, 0) / THRESHOLD);
  const hint = leaving ?? (strength > 0.2 ? (Math.abs(drag.y) > Math.abs(drag.x) && drag.y < 0 ? 'super' : drag.x > 0 ? 'yes' : 'no') : null);

  return (
    <div className="swipe">
      <div
        id="swipe-stack"
        className="swipe-stack"
        tabIndex={0}
        role="group"
        aria-label="Kartenstapel. Pfeil rechts: will ich, links: nö, hoch: Traumhof"
        onKeyDown={handleKey}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
      >
        {deck.slice(0, 3).map((rated, depth) => {
          const active = depth === 0;
          const style: CSSProperties = active
            ? ({ '--x': `${drag.x}px`, '--y': `${drag.y}px`, '--turn': `${drag.x / 18}deg` } as CSSProperties)
            : ({ '--depth': depth } as CSSProperties);
          return (
            <div
              key={rated.home.id}
              className={`swipe-card ${active ? 'is-top' : ''} ${active && held ? 'is-held' : ''} ${active && leaving ? `is-leaving-${leaving}` : ''}`}
              style={{ ...style, zIndex: 3 - depth }}
              aria-hidden={active ? undefined : true}
            >
              <HomeCard rated={rated} others={othersFor(rated.home.id)} active={active} year={year} onDetails={() => onDetails(rated)} />
              {active && hint && (
                <span className={`swipe-stamp is-${hint} ${leaning ? 'is-sure' : ''}`} style={{ opacity: strength }} aria-hidden="true">
                  {STAMPS[hint]}
                </span>
              )}
            </div>
          );
        })}
      </div>
      <div className="swipe-actions">
        <button type="button" id="btn-home-undo" className="swipe-btn is-small" aria-label="Letzten Wisch zurücknehmen" disabled={!onUndo} onClick={() => onUndo?.()}>
          <Icon name="undo" size={19} />
        </button>
        <button type="button" id="btn-home-no" className="swipe-btn is-no" aria-label="Nö" disabled={!top} onClick={() => vote('no')}>
          <Icon name="close" size={28} />
        </button>
        <button type="button" id="btn-home-super" className="swipe-btn is-small is-super" aria-label="Traumhof" disabled={!top} onClick={() => vote('super')}>
          <Icon name="star" size={21} />
        </button>
        <button type="button" id="btn-home-yes" className="swipe-btn is-yes" aria-label="Will ich" disabled={!top} onClick={() => vote('yes')}>
          <Icon name="heart" size={28} />
        </button>
      </div>
    </div>
  );
}
