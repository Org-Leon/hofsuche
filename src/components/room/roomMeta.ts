import type { RoomArtState } from './RoomObjectArt';

/** Das Zimmer: jeder Gegenstand steht für einen Bereich der App */
export const ROOM_OBJECT_IDS = [
  'window', 'fridge', 'calendar', 'laundry', 'mobile', 'piggy', 'chess', 'homes', 'jar',
] as const;
export type RoomObjectId = (typeof ROOM_OBJECT_IDS)[number];

export const ROOM_WIDTH = 360;
export const ROOM_HEIGHT = 384;
/** Hier endet die Wand und beginnt der Boden */
export const ROOM_FLOOR_Y = 246;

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
  window: { moduleId: 'weather', label: 'Wetter', x: 118, y: 16, w: 124, h: 108, caption: 'Weiß, ob ihr einen Schirm braucht.' },
  fridge: { moduleId: 'shopping', label: 'Einkauf', x: 8, y: 108, w: 88, h: 166, caption: 'Merkt sich, was fehlt.' },
  calendar: { moduleId: 'calendar', label: 'Kalender', x: 20, y: 16, w: 56, h: 62, caption: 'Vergisst keinen Geburtstag.' },
  laundry: { moduleId: 'tasks', label: 'Aufgaben', x: 258, y: 222, w: 94, h: 84, caption: 'Zeigt, was zu tun ist.' },
  mobile: { moduleId: 'mentalload', label: 'Balance', x: 246, y: 0, w: 108, h: 88, caption: 'Zeigt, wer wie viel im Kopf trägt.' },
  piggy: { moduleId: 'finance', label: 'Geld', x: 301, y: 136, w: 54, h: 44, caption: 'Hält das Geld zusammen.' },
  chess: { moduleId: 'chess', label: 'Schach', x: 128, y: 166, w: 112, h: 106, caption: 'Für die Partie, die nie enden muss.' },
  homes: { moduleId: 'homes', label: 'Höfe', x: 156, y: 134, w: 52, h: 42, caption: 'Falls es hier mal zu klein wird.' },
  jar: { moduleId: 'ideas', label: 'Ideen', x: 246, y: 122, w: 52, h: 58, caption: 'Und das hier ist für uns zwei.' },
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
