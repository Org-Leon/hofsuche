import { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { buildInitials } from '../../core/account';
import type { PersonLoad } from '../../core/bubbles';
import { formatDate } from '../../core/format';
import { daysUntilOpen, encodeGift } from '../../core/gift';
import type { GiftPayload } from '../../core/gift';
import { formatPlayTime, GIFT_LAYERS, readGiftProgress, storeGiftProgress } from '../../core/giftGame';
import type { GiftLayer } from '../../core/giftGame';
import { useSkyScene } from '../../core/skyScene';
import { PERSON_TONES } from '../../core/types';
import { launchFullscreenConfetti } from '../AmbientConfetti';
import { Icon } from '../Icon';
import { PushableButton } from '../PushableButton';
import { Room } from '../room/Room';
import { EMPTY_ROOM_STATE, ROOM_OBJECTS, ROOM_OBJECT_IDS } from '../room/roomMeta';
import { SkyBackdrop } from '../SkyBackdrop';
import type { RoomObjectId } from '../room/roomMeta';
import { GiftBoxArt } from './GiftBoxArt';
import type { GameProps } from './games/GameFrame';
import { KnotGame } from './games/KnotGame';
import { LockGame } from './games/LockGame';
import { PaperGame } from './games/PaperGame';
import { SealGame } from './games/SealGame';

interface GiftUnboxingProps {
  gift: GiftPayload;
  today: string;
  /** Probe der schenkenden Person: Datum wird ignoriert, nichts wird übernommen */
  preview?: boolean;
  onMoveIn: () => void;
  onClose?: () => void;
}

const LAYERS: Record<GiftLayer, { action: string; gone: string; Game: (props: GameProps) => ReactElement }> = {
  knot: { action: 'Knoten entwirren', gone: 'no-bow', Game: KnotGame },
  seal: { action: 'Siegel brechen', gone: 'no-ribbon', Game: SealGame },
  paper: { action: 'Papier abreißen', gone: 'no-paper', Game: PaperGame },
  lock: { action: 'Schloss knacken', gone: 'no-lid', Game: LockGame },
};

/** Inhalt der Kiste; „home“ sind Katze, Lampe, Uhr und Radio. Das Glas kommt zuletzt. */
type CrateItem = RoomObjectId | 'home';
const CRATE: CrateItem[] = [...ROOM_OBJECT_IDS.filter((id) => id !== 'jar'), 'home', 'jar'];

function crateText(item: CrateItem): { label: string; caption: string } {
  return item === 'home' ? { label: 'Katze', caption: 'War nicht bestellt. Bleibt aber.' } : ROOM_OBJECTS[item];
}

const RATTLES = ['Klappert.', 'Da ist was drin.', 'Riecht nach Zuhause.', 'Nicht schummeln!'] as const;

/** So lange fliegt eine gelöste Schicht davon */
const LAYER_MS = 700;

/** Beide Personen hängen schon am Mobile, noch ganz im Gleichgewicht */
function residents(gift: GiftPayload): PersonLoad[] {
  return [gift.from, gift.to].filter(Boolean).map((name, index) => ({
    member: { id: name, name, initials: buildInitials(name), tone: PERSON_TONES[index], createdAt: '', updatedAt: '' },
    head: 0,
    headPercent: 0,
    hands: 0,
    handsPercent: 0,
    handsOpen: 0,
    handsDone: 0,
  }));
}

export function GiftUnboxing({ gift, today, preview = false, onMoveIn, onClose }: GiftUnboxingProps) {
  const sky = useSkyScene();
  const giftKey = encodeGift(gift);
  const [progress, setProgress] = useState(() => (preview ? { solved: 0, seconds: 0 } : readGiftProgress(giftKey)));
  const [playing, setPlaying] = useState(false);
  /** Gelöste Schichten, die schon vom Paket verschwunden sind */
  const [removed, setRemoved] = useState(progress.solved);
  const [entered, setEntered] = useState(false);
  const [rattles, setRattles] = useState(0);
  const [unpacked, setUnpacked] = useState(0);
  const boxRef = useRef<HTMLButtonElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const startedRef = useRef(0);

  const waitDays = preview ? 0 : daysUntilOpen(gift, today);
  const locked = waitDays > 0;
  const stage = playing ? 'game' : removed < GIFT_LAYERS.length ? 'box' : entered ? 'room' : 'card';
  const layer = LAYERS[GIFT_LAYERS[Math.min(removed, GIFT_LAYERS.length - 1)]];
  const leaving = progress.solved > removed;
  const crated = CRATE.slice(0, unpacked);
  const current = crated.at(-1) ?? null;
  const allUnpacked = unpacked === CRATE.length;

  // Beim Szenenwechsel springt der Fokus auf die neue Überschrift
  useEffect(() => {
    if (stage !== 'game') headingRef.current?.focus();
  }, [stage]);

  // Die gelöste Schicht fliegt weg, unter der letzten kommt die Karte zum Vorschein
  useEffect(() => {
    if (!leaving || playing) return;
    const last = progress.solved === GIFT_LAYERS.length;
    if (last && boxRef.current) launchFullscreenConfetti(boxRef.current);
    const timer = window.setTimeout(() => setRemoved(progress.solved), last ? LAYER_MS + 500 : LAYER_MS);
    return () => window.clearTimeout(timer);
  }, [leaving, playing, progress.solved]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  function handleBox() {
    if (locked) {
      setRattles((prev) => prev + 1);
      return;
    }
    if (leaving) return;
    startedRef.current = Date.now();
    setPlaying(true);
  }

  function handleSolved() {
    const next = {
      solved: Math.min(GIFT_LAYERS.length, removed + 1),
      seconds: progress.seconds + (Date.now() - startedRef.current) / 1000,
    };
    if (!preview) storeGiftProgress(giftKey, next);
    setProgress(next);
    setPlaying(false);
  }

  const boxClass = [
    'unbox-box',
    locked ? 'is-locked' : '',
    ...GIFT_LAYERS.slice(0, progress.solved).map((id) => LAYERS[id].gone),
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="unbox" role={preview ? 'dialog' : undefined} aria-modal={preview || undefined} aria-label={`Geschenk für ${gift.to}`}>
      <SkyBackdrop scene={sky.meta} calm={sky.calmBackdrop} />
      <main className="unbox-inner">
        {onClose && (
          <button type="button" className="btn unbox-close" onClick={onClose}>
            <Icon name="close" size={16} />
            Probe beenden
          </button>
        )}

        {stage === 'game' && <layer.Game canSkip={preview} onSolved={handleSolved} />}

        {stage === 'box' && (
          <>
            <h1 ref={headingRef} tabIndex={-1} className="unbox-title">Für {gift.to}</h1>
            <button
              ref={boxRef}
              type="button"
              id="btn-gift-box"
              className={boxClass}
              aria-label={locked ? 'Paket schütteln' : layer.action}
              onClick={handleBox}
            >
              <span key={rattles} className={rattles > 0 ? 'unbox-rattle' : undefined}>
                <GiftBoxArt to={gift.to} from={gift.from} />
              </span>
            </button>
            {locked ? (
              <div className="unbox-wait" aria-live="polite">
                <span className="retro-lcd unbox-countdown">
                  {waitDays === 1 ? 'Morgen ist es so weit' : `Noch ${waitDays} Tage`}
                </span>
                <span className="unbox-say">{rattles > 0 ? RATTLES[(rattles - 1) % RATTLES.length] : `Ab ${formatDate(gift.openFrom)}`}</span>
              </div>
            ) : (
              <>
                <ol className="unbox-layers" aria-label={`${progress.solved} von ${GIFT_LAYERS.length} Schichten geschafft`}>
                  {GIFT_LAYERS.map((id, index) => (
                    <li key={id} className={index < progress.solved ? 'is-done' : index === progress.solved ? 'is-current' : ''} />
                  ))}
                </ol>
                <PushableButton id="btn-gift-step" tone="warm" disabled={leaving} onClick={handleBox}>
                  {layer.action}
                </PushableButton>
              </>
            )}
          </>
        )}

        {stage === 'card' && (
          <article className="unbox-card">
            <h1 ref={headingRef} tabIndex={-1}>
              {gift.to}, das ist für dich
            </h1>
            <p className="unbox-message">
              {gift.message || 'Ein Zuhause, das mitdenkt. Damit mehr Platz im Kopf ist, für uns.'}
            </p>
            {gift.from && <p className="unbox-from">{gift.from}</p>}
            {progress.seconds > 0 && <span className="retro-lcd unbox-time">Ausgepackt in {formatPlayTime(progress.seconds)}</span>}
            <PushableButton id="btn-gift-enter" onClick={() => setEntered(true)}>
              Weiter auspacken
            </PushableButton>
          </article>
        )}

        {stage === 'room' && (
          <section className="unbox-room">
            <h1 ref={headingRef} tabIndex={-1} className="unbox-title">
              Dein Zuhause
            </h1>
            <Room
              state={{
                ...EMPTY_ROOM_STATE,
                scene: sky.resolved,
                day: Number(today.slice(8)),
                jarCount: gift.slips.length,
                people: residents(gift),
              }}
              objects={crated.filter((item) => item !== 'home')}
              arriving={current === 'home' ? null : current}
              lived={crated.includes('home')}
            >
              {!allUnpacked && (
                <button
                  type="button"
                  id="btn-gift-unpack"
                  className="unbox-crate"
                  aria-label="Nächstes Stück auspacken"
                  onClick={() => setUnpacked((prev) => Math.min(prev + 1, CRATE.length))}
                >
                  <svg key={unpacked} viewBox="0 0 96 74" aria-hidden="true">
                    <path d="M8 26L2 8h34l8 16ZM88 26l6-18H60l-8 16Z" fill="var(--room-wood)" stroke="var(--contour)" strokeWidth="3" strokeLinejoin="round" />
                    <path d="M8 24h80v42a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5Z" fill="var(--room-wood)" stroke="var(--contour)" strokeWidth="3.4" strokeLinejoin="round" />
                    <path d="M40 24h16v14l-8-5-8 5Z" fill="var(--room-paper)" stroke="var(--contour)" strokeWidth="2.4" strokeLinejoin="round" />
                  </svg>
                  <span className="unbox-crate-count mono">{CRATE.length - unpacked}</span>
                </button>
              )}
            </Room>
            <div className="unbox-caption" aria-live="polite">
              {current ? (
                <p key={current}>
                  <strong>{crateText(current).label}</strong> {crateText(current).caption}
                </p>
              ) : (
                <p>Tippe auf die Kiste.</p>
              )}
            </div>
            {allUnpacked ? (
              <>
                {gift.slips.length > 0 && (
                  <ul className="unbox-slips" aria-label="Zettel im Glas">
                    {gift.slips.map((slip) => (
                      <li key={slip}>{slip}</li>
                    ))}
                  </ul>
                )}
                <PushableButton id="btn-gift-move-in" onClick={onMoveIn}>
                  <Icon name="home" size={16} />
                  Einziehen
                </PushableButton>
              </>
            ) : (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setUnpacked(CRATE.length)}>
                Alles auf einmal auspacken
              </button>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
