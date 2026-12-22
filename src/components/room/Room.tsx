import type { CSSProperties, ReactNode } from 'react';
import { useSkyScene } from '../../core/skyScene';
import type { RoomArtState } from './RoomObjectArt';
import { RoomObjectArt } from './RoomObjectArt';
import { RoomBackdrop } from './RoomBackdrop';
import { RoomDecor } from './RoomDecor';
import { ROOM_HEIGHT, ROOM_OBJECTS, ROOM_WIDTH } from './roomMeta';
import type { RoomObjectId } from './roomMeta';

export interface RoomLabel {
  /** Kurzer Wert neben dem Namen, z. B. „7“ oder „3°“ */
  value?: string;
  /** Ausführlicher Zustand für Vorlese-Hilfen */
  description?: string;
  alert?: boolean;
}

interface RoomProps {
  state: RoomArtState;
  objects: readonly RoomObjectId[];
  labels?: Partial<Record<RoomObjectId, RoomLabel>>;
  /** Ohne Angabe sind die Gegenstände nur Bild (Auspacken) */
  onSelect?: (moduleId: string) => void;
  /** Gerade ausgepackter Gegenstand, fliegt an seinen Platz */
  arriving?: RoomObjectId | null;
  /** Katze, Lampe, Uhr und Radio: erst wenn jemand eingezogen ist */
  lived?: boolean;
  children?: ReactNode;
}

function placement(id: RoomObjectId): CSSProperties {
  const { x, y, w, h } = ROOM_OBJECTS[id];
  return {
    left: `${(x / ROOM_WIDTH) * 100}%`,
    top: `${(y / ROOM_HEIGHT) * 100}%`,
    width: `${(w / ROOM_WIDTH) * 100}%`,
    height: `${(h / ROOM_HEIGHT) * 100}%`,
    // Startpunkt des Flugs: die Kiste auf dem Teppich, relativ zur eigenen Größe
    '--fly-x': `${((ROOM_WIDTH / 2 - (x + w / 2)) / w) * 100}%`,
    '--fly-y': `${((320 - (y + h / 2)) / h) * 100}%`,
  } as CSSProperties;
}

export function Room({ state, objects, labels = {}, onSelect, arriving = null, lived = true, children }: RoomProps) {
  const { calmBackdrop } = useSkyScene();
  return (
    <div className={`room ${calmBackdrop ? 'is-calm' : ''}`} data-room-scene={state.scene}>
      <RoomBackdrop scene={state.scene} />
      {objects.map((id) => {
        const spec = ROOM_OBJECTS[id];
        const label = labels[id];
        const content = (
          <>
            <span className="room-object-art" aria-hidden="true">
              <RoomObjectArt id={id} state={state} />
            </span>
            {onSelect && (
              <span className={`room-label ${label?.alert ? 'is-alert' : ''}`} aria-hidden="true">
                {spec.label}
                {label?.value && <span className="mono">{label.value}</span>}
              </span>
            )}
          </>
        );
        const className = `room-object room-object-${id} ${arriving === id ? 'is-arriving' : ''}`;
        return onSelect ? (
          <button
            key={id}
            type="button"
            id={`room-${id}`}
            className={className}
            style={placement(id)}
            aria-label={`${spec.label}${label?.description ? `: ${label.description}` : ''}`}
            onClick={() => onSelect(spec.moduleId)}
          >
            {content}
          </button>
        ) : (
          <span key={id} className={className} style={placement(id)}>
            {content}
          </span>
        );
      })}
      {lived && <RoomDecor scene={state.scene} />}
      {children}
    </div>
  );
}
