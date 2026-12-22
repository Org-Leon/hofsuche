import { useEffect, useRef, useState } from 'react';
import { buildInitials } from '../../core/account';
import type { PersonLoad } from '../../core/bubbles';
import { formatDate } from '../../core/format';
import { daysUntilOpen } from '../../core/gift';
import type { GiftPayload } from '../../core/gift';
import { useSkyScene } from '../../core/skyScene';
import { PERSON_TONES } from '../../core/types';
import { launchFullscreenConfetti } from '../AmbientConfetti';
import { Icon } from '../Icon';
import { PushableButton } from '../PushableButton';
import { Room } from '../room/Room';
import { EMPTY_ROOM_STATE, ROOM_OBJECTS, ROOM_OBJECT_IDS } from '../room/roomMeta';
import { SkyBackdrop } from '../SkyBackdrop';
import { GiftBoxArt } from './GiftBoxArt';

interface GiftUnboxingProps {
  gift: GiftPayload;
  today: string;
  /** Probe der schenkenden Person: Datum wird ignoriert, nichts wird übernommen */
  preview?: boolean;
  onMoveIn: () => void;
  onClose?: () => void;
}

const BOX_STAGES = ['bow', 'ribbon', 'lid'] as const;
type Stage = (typeof BOX_STAGES)[number] | 'card' | 'room';

const BOX_ACTION: Record<(typeof BOX_STAGES)[number], string> = {
  bow: 'Schleife lösen',
  ribbon: 'Band abziehen',
  lid: 'Deckel öffnen',
};

const RATTLES = ['Klappert.', 'Da ist was drin.', 'Riecht nach Zuhause.', 'Nicht schummeln!'] as const;

/** So lange dauert die Bewegung, bevor der nächste Schritt gilt */
const STEP_MS = 520;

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
  const [stage, setStage] = useState<Stage>('bow');
  const [leaving, setLeaving] = useState(false);
  const [rattles, setRattles] = useState(0);
  const [unpacked, setUnpacked] = useState(0);
  const boxRef = useRef<HTMLButtonElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  const waitDays = preview ? 0 : daysUntilOpen(gift, today);
  const locked = waitDays > 0;
  const inBox = stage !== 'card' && stage !== 'room';
  const current = unpacked > 0 ? ROOM_OBJECT_IDS[unpacked - 1] : null;
  const allUnpacked = unpacked === ROOM_OBJECT_IDS.length;

  // Beim Szenenwechsel springt der Fokus auf die neue Überschrift
  useEffect(() => {
    if (stage === 'card' || stage === 'room') headingRef.current?.focus();
  }, [stage]);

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
    if (leaving || !inBox) return;
    setLeaving(true);
    if (stage === 'lid' && boxRef.current) launchFullscreenConfetti(boxRef.current);
    window.setTimeout(
      () => {
        setLeaving(false);
        setStage(stage === 'bow' ? 'ribbon' : stage === 'ribbon' ? 'lid' : 'card');
      },
      stage === 'lid' ? STEP_MS + 260 : STEP_MS,
    );
  }

  const stageIndex = inBox ? BOX_STAGES.indexOf(stage as (typeof BOX_STAGES)[number]) : BOX_STAGES.length;
  const boxClass = [
    'unbox-box',
    locked ? 'is-locked' : '',
    // Bereits entfernte Teile bleiben weg, das aktuelle fliegt gerade
    stageIndex > 0 || (leaving && stage === 'bow') ? 'no-bow' : '',
    stageIndex > 1 || (leaving && stage === 'ribbon') ? 'no-ribbon' : '',
    leaving && stage === 'lid' ? 'no-lid' : '',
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

        {inBox && (
          <>
            <h1 className="unbox-title">Für {gift.to}</h1>
            <button
              ref={boxRef}
              type="button"
              id="btn-gift-box"
              className={boxClass}
              aria-label={locked ? 'Paket schütteln' : BOX_ACTION[stage as (typeof BOX_STAGES)[number]]}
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
              <PushableButton id="btn-gift-step" tone="warm" onClick={handleBox}>
                {BOX_ACTION[stage as (typeof BOX_STAGES)[number]]}
              </PushableButton>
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
            <PushableButton id="btn-gift-enter" onClick={() => setStage('room')}>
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
              objects={ROOM_OBJECT_IDS.slice(0, unpacked)}
              arriving={current}
            >
              {!allUnpacked && (
                <button
                  type="button"
                  id="btn-gift-unpack"
                  className="unbox-crate"
                  aria-label="Nächstes Stück auspacken"
                  onClick={() => setUnpacked((prev) => Math.min(prev + 1, ROOM_OBJECT_IDS.length))}
                >
                  <svg key={unpacked} viewBox="0 0 96 74" aria-hidden="true">
                    <path d="M8 26L2 8h34l8 16ZM88 26l6-18H60l-8 16Z" fill="var(--room-wood)" stroke="var(--contour)" strokeWidth="3" strokeLinejoin="round" />
                    <path d="M8 24h80v42a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5Z" fill="var(--room-wood)" stroke="var(--contour)" strokeWidth="3.4" strokeLinejoin="round" />
                    <path d="M40 24h16v14l-8-5-8 5Z" fill="var(--room-paper)" stroke="var(--contour)" strokeWidth="2.4" strokeLinejoin="round" />
                  </svg>
                  <span className="unbox-crate-count mono">{ROOM_OBJECT_IDS.length - unpacked}</span>
                </button>
              )}
            </Room>
            <div className="unbox-caption" aria-live="polite">
              {current ? (
                <p key={current}>
                  <strong>{ROOM_OBJECTS[current].label}</strong> {ROOM_OBJECTS[current].caption}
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
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setUnpacked(ROOM_OBJECT_IDS.length)}>
                Alles auf einmal auspacken
              </button>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
