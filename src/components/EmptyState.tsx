import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useSkyScene } from '../core/skyScene';
import { CatArt } from './room/RoomDecorArt';

/** Leere Liste: Die Katze hat es sich gemütlich gemacht */
export function EmptyState({ children }: { children: ReactNode }) {
  const { resolved, calmBackdrop } = useSkyScene();
  const [purr, setPurr] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <div className={`empty-state ${calmBackdrop ? 'is-calm' : ''}`}>
      <button
        type="button"
        className={`empty-cat room-decor-cat ${purr ? 'is-active' : ''}`}
        aria-label="Katze streicheln"
        onClick={() => {
          window.clearTimeout(timer.current);
          setPurr((prev) => prev + 1);
          timer.current = window.setTimeout(() => setPurr(0), 3200);
        }}
      >
        <CatArt scene={resolved} purr={purr} />
      </button>
      {children}
    </div>
  );
}
