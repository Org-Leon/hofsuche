import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Icon } from '../../Icon';

/** Erst knobeln lassen, dann helfen */
const FIRST_TIP_S = 40;
const NEXT_TIP_S = 20;
const TIPS_BEFORE_SKIP = 3;

export interface GameProps {
  onSolved: () => void;
  /** Probe der schenkenden Person: Überspringen ist sofort möglich */
  canSkip: boolean;
}

interface GameFrameProps extends GameProps {
  title: string;
  /** Kurze Spielregel */
  rule: string;
  /** Stand, z. B. „7 Knoten“ */
  status: string;
  /** Erledigt: Hilfen ausblenden, bis die nächste Schicht fällt */
  done?: boolean;
  onTip: () => void;
  children: ReactNode;
}

/** Gemeinsamer Rahmen der vier Rätsel: Titel, Stand und Hilfe, damit niemand stecken bleibt */
export function GameFrame({ title, rule, status, done = false, canSkip, onTip, onSolved, children }: GameFrameProps) {
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const [tips, setTips] = useState(0);
  const [tipReady, setTipReady] = useState(false);

  useEffect(() => headingRef.current?.focus(), []);

  useEffect(() => {
    const timer = window.setTimeout(() => setTipReady(true), (tips === 0 ? FIRST_TIP_S : NEXT_TIP_S) * 1000);
    return () => window.clearTimeout(timer);
  }, [tips]);

  return (
    <section className="gift-game">
      <header className="gift-game-head">
        <h1 ref={headingRef} tabIndex={-1}>{title}</h1>
        <span id="gift-game-status" className="retro-lcd" role="status">{status}</span>
      </header>
      <p className="gift-game-rule">{rule}</p>
      {children}
      <div className="gift-game-help">
        {!done && tipReady && (
          <button
            type="button"
            id="btn-gift-tip"
            className="btn btn-sm"
            onClick={() => {
              setTips((prev) => prev + 1);
              setTipReady(false);
              onTip();
            }}
          >
            <Icon name="sparkles" size={16} />
            Tipp
          </button>
        )}
        {!done && (canSkip || tips >= TIPS_BEFORE_SKIP) && (
          <button type="button" id="btn-gift-skip" className="btn btn-sm" onClick={onSolved}>
            Überspringen
          </button>
        )}
      </div>
    </section>
  );
}
