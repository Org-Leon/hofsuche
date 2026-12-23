import { useState } from 'react';
import { createLockCode, LOCK_LENGTH, LOCK_SYMBOLS, scoreLockGuess } from '../../../core/giftGame';
import type { LockSymbol } from '../../../core/giftGame';
import { PushableButton } from '../../PushableButton';
import { GameFrame } from './GameFrame';
import type { GameProps } from './GameFrame';
import { LockSymbolArt } from './LockSymbolArt';

const NAMES: Record<LockSymbol, string> = {
  heart: 'Herz', star: 'Stern', moon: 'Mond', house: 'Haus', tree: 'Baum', cup: 'Tasse',
};
const OPEN_MS = 1000;
const EMPTY: (LockSymbol | null)[] = Array.from({ length: LOCK_LENGTH }, () => null);

/** Schicht 4: vier verschiedene Zeichen in der richtigen Reihenfolge, nur durch Kombinieren */
export function LockGame({ onSolved, canSkip }: GameProps) {
  const [code] = useState(() => createLockCode());
  const [dials, setDials] = useState<(LockSymbol | null)[]>(EMPTY);
  const [tries, setTries] = useState<LockSymbol[][]>([]);
  /** So viele Stellen von links hat der Tipp verraten */
  const [revealed, setRevealed] = useState(0);
  const [open, setOpen] = useState(false);

  const start = (count: number) => EMPTY.map((_, i) => (i < count ? code[i] : null));
  const full = dials.every((dial) => dial !== null);

  function handleTry() {
    const guess = dials.filter((dial) => dial !== null);
    if (guess.length < LOCK_LENGTH || open) return;
    setTries([guess, ...tries]);
    if (scoreLockGuess(code, guess).exact === LOCK_LENGTH) {
      setOpen(true);
      window.setTimeout(onSolved, OPEN_MS);
      return;
    }
    setDials(start(revealed));
  }

  function handleTip() {
    const next = Math.min(LOCK_LENGTH, revealed + 1);
    setRevealed(next);
    setDials(start(next));
  }

  return (
    <GameFrame
      title="Schloss knacken"
      rule="Vier verschiedene Zeichen, eine Reihenfolge."
      status={open ? 'Klick!' : `Versuch ${tries.length + 1}`}
      done={open}
      canSkip={canSkip}
      onTip={handleTip}
      onSolved={onSolved}
    >
      <div className="gift-board lock-board">
        <div className={`lock-dials ${open ? 'is-unlocked' : ''}`} role="group" aria-label="Kombination">
          {dials.map((dial, i) => (
            <button
              key={i}
              type="button"
              className={`lock-dial ${i < revealed ? 'is-known' : ''}`}
              aria-label={`Stelle ${i + 1}: ${dial ? `${NAMES[dial]}, entfernen` : 'leer'}`}
              disabled={open || dial === null || i < revealed}
              onClick={() => setDials(dials.map((other, j) => (j === i ? null : other)))}
            >
              {dial && <LockSymbolArt symbol={dial} />}
            </button>
          ))}
        </div>

        <div className="lock-keys" role="group" aria-label="Zeichen">
          {LOCK_SYMBOLS.map((symbol) => (
            <button
              key={symbol}
              type="button"
              className="lock-key"
              data-symbol={symbol}
              aria-label={NAMES[symbol]}
              disabled={open || full || dials.includes(symbol)}
              onClick={() => {
                const slot = dials.indexOf(null);
                setDials(dials.map((dial, i) => (i === slot ? symbol : dial)));
              }}
            >
              <LockSymbolArt symbol={symbol} />
            </button>
          ))}
        </div>

        <PushableButton id="btn-gift-lock" tone="warm" size="sm" disabled={!full || open} onClick={handleTry}>
          Probieren
        </PushableButton>

        <div className="lock-legend">
          <span><i className="lock-pip is-exact" /> sitzt</span>
          <span><i className="lock-pip is-present" /> falscher Platz</span>
          <span><i className="lock-pip" /> nicht dabei</span>
        </div>

        <ol className="lock-tries" aria-label="Bisherige Versuche" tabIndex={0}>
          {tries.map((guess, index) => {
            const { exact, present } = scoreLockGuess(code, guess);
            return (
              <li key={tries.length - index} data-exact={exact} data-present={present}>
                <span className="mono">{tries.length - index}</span>
                <span className="lock-guess" role="img" aria-label={guess.map((symbol) => NAMES[symbol]).join(', ')}>
                  {guess.map((symbol) => <LockSymbolArt key={symbol} symbol={symbol} />)}
                </span>
                <span className="lock-pips" role="img" aria-label={`${exact} sitzen, ${present} am falschen Platz`}>
                  {EMPTY.map((_, i) => (
                    <i key={i} className={`lock-pip ${i < exact ? 'is-exact' : i < exact + present ? 'is-present' : ''}`} />
                  ))}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </GameFrame>
  );
}
