import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { playTune, tuneForScene } from '../../core/roomTune';
import type { ResolvedSkyScene } from '../../core/skyScene';
import { CatArt, ClockArt, LampArt, RadioArt } from './RoomDecorArt';
import { ROOM_HEIGHT, ROOM_WIDTH } from './roomMeta';

/** Mitbewohner des Zimmers: reagieren auf Antippen, führen aber nirgendwohin */
const SPOTS = {
  clock: { x: 82, y: 14, w: 34, h: 74 },
  lamp: { x: 96, y: 130, w: 38, h: 134 },
  cat: { x: 8, y: 304, w: 84, h: 68 },
  radio: { x: 284, y: 312, w: 70, h: 64 },
} as const;

function spotStyle(id: keyof typeof SPOTS): CSSProperties {
  const { x, y, w, h } = SPOTS[id];
  return {
    left: `${(x / ROOM_WIDTH) * 100}%`,
    top: `${(y / ROOM_HEIGHT) * 100}%`,
    width: `${(w / ROOM_WIDTH) * 100}%`,
    height: `${(h / ROOM_HEIGHT) * 100}%`,
  };
}

/** Zustand, der nach kurzer Zeit von selbst endet; erneutes Antippen verlängert ihn */
function useMoment(ms: number): [number, () => void] {
  const [round, setRound] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return [
    round,
    () => {
      setRound((prev) => prev + 1);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setRound(0), ms);
    },
  ];
}

interface DecorButtonProps {
  id: keyof typeof SPOTS;
  label: string;
  pressed?: boolean;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}

function DecorButton({ id, label, pressed, active, onClick, children }: DecorButtonProps) {
  return (
    <button
      type="button"
      id={`room-${id}`}
      className={`room-decor room-decor-${id} ${active ? 'is-active' : ''}`}
      style={spotStyle(id)}
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function Cat({ scene }: { scene: ResolvedSkyScene }) {
  const [purr, stroke] = useMoment(3200);
  const awake = purr > 0;
  return (
    <DecorButton id="cat" label="Katze streicheln" active={awake} onClick={stroke}>
      <CatArt scene={scene} purr={purr} />
      {awake && <span className="room-say" aria-hidden="true">Mrrr</span>}
    </DecorButton>
  );
}

function Lamp({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <DecorButton id="lamp" label="Stehlampe" pressed={on} active={on} onClick={onToggle}>
      <LampArt on={on} />
    </DecorButton>
  );
}

function CuckooClock() {
  const [call, ring] = useMoment(2400);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 20_000);
    return () => window.clearInterval(timer);
  }, []);
  const minutes = now.getMinutes();
  const hours = (now.getHours() % 12) + minutes / 60;
  const time = now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  return (
    <DecorButton id="clock" label={`Kuckucksuhr, ${time} Uhr`} active={call > 0} onClick={ring}>
      <ClockArt hours={hours} minutes={minutes} call={call} />
      {call > 0 && <span className="room-say" aria-hidden="true">Kuckuck!</span>}
    </DecorButton>
  );
}

function Radio({ scene }: { scene: ResolvedSkyScene }) {
  const [playing, setPlaying] = useState(false);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  function toggle() {
    stop.current?.();
    stop.current = null;
    if (!playing) {
      stop.current = playTune(tuneForScene(scene), () => {
        stop.current = null;
        setPlaying(false);
      });
    }
    setPlaying(!playing);
  }

  return (
    <DecorButton id="radio" label="Radio" pressed={playing} active={playing} onClick={toggle}>
      <RadioArt playing={playing} />
    </DecorButton>
  );
}

function isEvening(): boolean {
  const hour = new Date().getHours();
  return hour >= 17 || hour < 7 || document.documentElement.getAttribute('data-theme') === 'dark';
}

export function RoomDecor({ scene }: { scene: ResolvedSkyScene }) {
  const [lampOn, setLampOn] = useState(isEvening);
  return (
    <>
      <Lamp on={lampOn} onToggle={() => setLampOn((prev) => !prev)} />
      <CuckooClock />
      <Cat scene={scene} />
      <Radio scene={scene} />
      <span className={`room-glow ${lampOn ? 'is-on' : ''}`} aria-hidden="true" />
    </>
  );
}
