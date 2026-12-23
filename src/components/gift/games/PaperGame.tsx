import { useEffect, useRef, useState } from 'react';
import { shuffle } from '../../../core/giftGame';
import { useSkyScene } from '../../../core/skyScene';
import { CatArt, RadioArt } from '../../room/RoomDecorArt';
import { RoomObjectArt } from '../../room/RoomObjectArt';
import { EMPTY_ROOM_STATE, ROOM_OBJECTS, ROOM_OBJECT_IDS } from '../../room/roomMeta';
import type { RoomObjectId } from '../../room/roomMeta';
import { GameFrame } from './GameFrame';
import type { GameProps } from './GameFrame';

type Motif = Exclude<RoomObjectId, 'homes'> | 'cat' | 'radio';
/** Zehn Paare füllen das Raster genau; das Bild vom Hof bleibt eine Überraschung */
const MOTIFS: Motif[] = [...ROOM_OBJECT_IDS.filter((id) => id !== 'homes'), 'cat', 'radio'];
const NAMES: Record<Motif, string> = {
  window: 'Fenster', fridge: 'Kühlschrank', calendar: 'Kalender', laundry: 'Wäschekorb', mobile: 'Mobile',
  piggy: 'Sparschwein', chess: 'Schachtisch', jar: 'Glas', cat: 'Katze', radio: 'Radio',
};
const MISS_MS = 900;
const PEEK_MS = 1500;

function MotifArt({ motif }: { motif: Motif }) {
  const { resolved } = useSkyScene();
  if (motif === 'cat') return <CatArt scene={resolved} />;
  if (motif === 'radio') return <RadioArt />;
  const { w, h } = ROOM_OBJECTS[motif];
  return (
    <span className="paper-object" style={{ aspectRatio: `${w} / ${h}`, [w > h ? 'width' : 'height']: '100%' }}>
      <RoomObjectArt id={motif} state={{ ...EMPTY_ROOM_STATE, scene: resolved, day: 24, jarCount: 5, openTasks: 3 }} />
    </span>
  );
}

/** Schicht 3: Unter jedem Papierstück steckt ein Gegenstand, gleiche reißen zusammen ab */
export function PaperGame({ onSolved, canSkip }: GameProps) {
  const [deck] = useState(() => shuffle([...MOTIFS, ...MOTIFS]));
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useState<ReadonlySet<Motif>>(new Set());
  const [peek, setPeek] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const done = found.size === MOTIFS.length;

  function flip(index: number) {
    if (peek || done || open.includes(index) || found.has(deck[index])) return;
    window.clearTimeout(timer.current);
    // Wer schnell weitertippt, deckt das letzte falsche Paar sofort wieder zu
    const first = open.length === 1 ? open[0] : null;
    if (first === null) {
      setOpen([index]);
      return;
    }
    setOpen([first, index]);
    if (deck[first] !== deck[index]) {
      timer.current = window.setTimeout(() => setOpen([]), MISS_MS);
      return;
    }
    const next = new Set(found).add(deck[index]);
    setFound(next);
    setOpen([]);
    if (next.size === MOTIFS.length) timer.current = window.setTimeout(onSolved, 1000);
  }

  function handleTip() {
    window.clearTimeout(timer.current);
    setOpen([]);
    setPeek(true);
    timer.current = window.setTimeout(() => setPeek(false), PEEK_MS);
  }

  return (
    <GameFrame
      title="Papier abreißen"
      rule="Nur zwei gleiche Stücke reißen gemeinsam ab."
      status={done ? 'Alles ab!' : `${found.size}/${MOTIFS.length} Paare`}
      done={done}
      canSkip={canSkip}
      onTip={handleTip}
      onSolved={onSolved}
    >
      <div className="gift-board paper-board">
        {deck.map((motif, index) => {
          const matched = found.has(motif);
          const visible = matched || peek || open.includes(index);
          return (
            <button
              key={index}
              type="button"
              className={`paper-card ${visible ? 'is-open' : ''} ${matched ? 'is-found' : ''}`}
              aria-label={`Stück ${index + 1}: ${visible ? NAMES[motif] : 'verdeckt'}`}
              aria-disabled={matched || undefined}
              onClick={() => flip(index)}
            >
              <span className="paper-front" aria-hidden="true">{visible && <MotifArt motif={motif} />}</span>
              <span className="paper-back" aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </GameFrame>
  );
}
