import type { RoomArtState } from './RoomObjectArt';

/** Das Zimmer: jeder Gegenstand steht für einen Bereich der App */
export const ROOM_OBJECT_IDS = [
  'window', 'fridge', 'calendar', 'laundry', 'mobile', 'piggy', 'chess', 'jar',
] as const;
export type RoomObjectId = (typeof ROOM_OBJECT_IDS)[number];

export const ROOM_WIDTH = 360;
export const ROOM_HEIGHT = 336;

export interface RoomObjectSpec {
  moduleId: string;
  label: string;
  /** Lage und Größe in Zimmer-Einheiten */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Satz beim Einziehen (Geschenk) */
  caption: string;
}

/** Reihenfolge in ROOM_OBJECT_IDS = Reihenfolge beim Auspacken; das Glas kommt zuletzt */
export const ROOM_OBJECTS: Record<RoomObjectId, RoomObjectSpec> = {
  window: { moduleId: 'weather', label: 'Wetter', x: 122, y: 20, w: 112, h: 98, caption: 'Weiß, ob ihr einen Schirm braucht.' },
  fridge: { moduleId: 'shopping', label: 'Einkauf', x: 12, y: 104, w: 88, h: 164, caption: 'Merkt sich, was fehlt.' },
  calendar: { moduleId: 'calendar', label: 'Kalender', x: 28, y: 14, w: 56, h: 62, caption: 'Vergisst keinen Geburtstag.' },
  laundry: { moduleId: 'tasks', label: 'Aufgaben', x: 256, y: 214, w: 92, h: 82, caption: 'Zeigt, was zu tun ist.' },
  mobile: { moduleId: 'mentalload', label: 'Balance', x: 246, y: 0, w: 108, h: 88, caption: 'Zeigt, wer wie viel im Kopf trägt.' },
  piggy: { moduleId: 'finance', label: 'Geld', x: 302, y: 131, w: 52, h: 42, caption: 'Hält das Geld zusammen.' },
  chess: { moduleId: 'chess', label: 'Schach', x: 122, y: 166, w: 112, h: 92, caption: 'Für die Partie, die nie enden muss.' },
  jar: { moduleId: 'ideas', label: 'Ideen', x: 246, y: 118, w: 50, h: 55, caption: 'Und das hier ist für uns zwei.' },
};

/** Frisch eingezogen: alles steht, aber noch ist nichts drin */
export const EMPTY_ROOM_STATE: RoomArtState = {
  scene: 'sunny',
  day: 1,
  openShopping: 0,
  notes: 0,
  openTasks: 0,
  jarCount: 0,
  budgetOver: false,
  people: [],
};
