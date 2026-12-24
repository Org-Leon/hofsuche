import type { ComponentType } from 'react';

export interface BaseRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export const STORE_NAMES = [
  'transactions',
  'shoppingItems',
  'tasks',
  'members',
  'responsibilities',
  'calendarEvents',
  'budgets',
  'chessGames',
  'notifications',
  'ideas',
  'notes',
  'doneLog',
  'checkins',
  'homes',
  'homeVotes',
  'homeCriteria',
  'homeSearch',
] as const;
export type StoreName = (typeof STORE_NAMES)[number];

export type TransactionType = 'income' | 'expense';

export interface Transaction extends BaseRecord {
  type: TransactionType;
  title: string;
  amount: number;
  category: string;
  date: string; // YYYY-MM-DD
  recurring: boolean;
}

export type BudgetKind = 'monthly' | 'project';

export interface BudgetPot extends BaseRecord {
  title: string;
  kind: BudgetKind;
  /** Bei Monatsbudgets: verknüpfte Ausgaben-Kategorie aus dem Haushaltsbuch */
  category: string;
  /** Monatslimit (monthly) oder Zielbetrag (project) in Euro */
  limit: number;
  /** Bei Spar-/Projekttöpfen: bisher angesparter Betrag in Euro */
  saved: number;
  /** Optionales Zieldatum (YYYY-MM-DD) für Projekttöpfe */
  targetDate?: string;
}

export interface ShoppingItem extends BaseRecord {
  name: string;
  quantity: string;
  category: string;
  checked: boolean;
  /** Preset-Laden-ID (z. B. 'alnatura'), eigener Ladenname oder leer */
  store?: string;
  /** Artikel soll in Bio-Qualität gekauft werden (EU-Bio-Logo) */
  bio?: boolean;
}

export type TaskFrequency = 'once' | 'daily' | 'weekly' | 'monthly';

export interface HouseholdTask extends BaseRecord {
  title: string;
  area: string;
  frequency: TaskFrequency;
  dueDate: string; // YYYY-MM-DD oder leer
  done: boolean;
  lastCompletedAt?: string;
  /** Zuständige Person aus `members`, `null`/fehlend = offen */
  assigneeId?: string | null;
  /** Mental-Load-Blase, zu der die Aufgabe gehört; fehlend = automatisch über den Titel erkannt */
  responsibilityId?: string | null;
}

export const PERSON_TONES = ['person-1', 'person-2', 'person-3', 'person-4'] as const;
export type PersonTone = (typeof PERSON_TONES)[number];

export interface HouseholdMember extends BaseRecord {
  name: string;
  initials: string;
  tone: PersonTone;
}

export type MentalLoadScore = 1 | 2 | 3 | 4 | 5;

export interface Responsibility extends BaseRecord {
  title: string;
  area: string;
  ownerId: string | null;
  mentalLoad: MentalLoadScore;
  notes: string;
}

export const GIFT_STATUSES = ['Idee', 'Bestellt', 'Verpackt'] as const;
export type GiftStatus = (typeof GIFT_STATUSES)[number];

export interface GiftIdea {
  id: string;
  title: string;
  status: GiftStatus;
  price?: string;
}

export type CalendarCategory = 'shared' | 'member' | 'work' | 'house' | 'birthday';

export interface CalendarEvent extends BaseRecord {
  title: string;
  date: string; // YYYY-MM-DD
  allDay: boolean;
  start?: string; // HH:MM
  end?: string; // HH:MM
  category: CalendarCategory;
  memberId?: string | null;
  note: string;
  gifts?: GiftIdea[];
  /** Mental-Load-Blase, zu der der Termin gehört; fehlend = automatisch über den Titel erkannt */
  responsibilityId?: string | null;
}

export type ChessMode = 'local' | 'ai-easy' | 'ai-medium';
export type ChessPromotionPiece = 'q' | 'r' | 'b' | 'n';

export interface ChessMoveRecord {
  from: number;
  to: number;
  san: string;
  promotion?: ChessPromotionPiece;
  playedAt: string;
}

export interface ChessGameRecord extends BaseRecord {
  title: string;
  mode: ChessMode;
  whiteName: string;
  blackName: string;
  fen: string;
  moves: ChessMoveRecord[];
  lastMoveAt: string;
  note?: string;
}

export type NotificationSeverity = 'info' | 'ok' | 'warn';

export interface AppNotification extends BaseRecord {
  /** Zielmodul für 1-Klick-Navigation (z. B. 'tasks', 'budgets', 'chess', 'weather') */
  moduleId: string;
  title: string;
  detail: string;
  severity: NotificationSeverity;
  /** Name des auslösenden Kontos (Mock-Account), falls vorhanden */
  actorName?: string;
  read: boolean;
  /** Optionaler Schlüssel gegen doppelte Hinweise (z. B. Budgetlimit oder DWD-Warnung) */
  dedupeKey?: string;
}

export const IDEA_CATEGORIES = ['date', 'cook', 'trip', 'home', 'surprise'] as const;
export type IdeaCategory = (typeof IDEA_CATEGORIES)[number];

export type IdeaWeather = 'any' | 'indoor' | 'outdoor';

export interface IdeaItem extends BaseRecord {
  title: string;
  category: IdeaCategory;
  weather: IdeaWeather;
  /** true = bereits gezogen & abgehakt („Schon gemacht“) */
  done: boolean;
  doneAt?: string;
  authorName?: string;
}

/** Zettel am Kühlschrank: abgeladen, aber noch nicht einsortiert */
export interface FridgeNote extends BaseRecord {
  text: string;
  authorName?: string;
}

/** Protokoll erledigter Aufgaben – Grundlage für „Hände“ und das Danke in der Wochenrunde */
export interface DoneLogEntry extends BaseRecord {
  taskId: string;
  title: string;
  area: string;
  memberId: string | null;
  doneAt: string;
  thanked?: boolean;
}

/** Abgeschlossene Wochenrunde inkl. Momentaufnahme der Kopf-Verteilung */
export interface CheckIn extends BaseRecord {
  date: string; // YYYY-MM-DD
  shares: { memberId: string; points: number }[];
  doneCount: number;
  plannedIdea?: string;
}

export const HOME_CONDITIONS = ['saniert', 'gepflegt', 'renov', 'saniebed', 'rohbau'] as const;
export type HomeCondition = (typeof HOME_CONDITIONS)[number];

/** Angaben zu einem Hof. Fehlt etwas, war es im Inserat nicht zu finden. */
export interface HomeFacts {
  price?: number;
  livingSpace?: number;
  plot?: number;
  rooms?: number;
  buildYear?: number;
  condition?: HomeCondition;
  town?: string;
  postcode?: string;
  /** 0 = keine Bahn, 3 = Bahnhof in der Nähe */
  train?: number;
  /** 1 = laut, 3 = Alleinlage */
  quiet?: number;
  /** 0 = nichts, 2 = Scheune, Stall und mehr */
  outbuildings?: number;
  /** Fahrzeit zur nächsten Großstadt in Minuten */
  drive?: number;
  broker?: boolean;
}

/** Inserat, wie es von Fredy oder von Hand kommt. Fehlende Angaben liest die App aus dem Text. */
export interface HomeListing extends BaseRecord {
  url: string;
  source: string;
  title: string;
  description: string;
  images: string[];
  address?: string;
  price?: number;
  previousPrice?: number;
  livingSpace?: number;
  /** Von euch ergänzt oder korrigiert, gewinnt immer */
  facts?: HomeFacts;
  note?: string;
}

export const HOME_CHOICES = ['no', 'yes', 'super'] as const;
export type HomeChoice = (typeof HOME_CHOICES)[number];

/** Ein Wisch. Eigener Eintrag je Person, damit gleichzeitiges Wischen sich nicht überschreibt. */
export interface HomeVote extends BaseRecord {
  homeId: string;
  memberId: string;
  choice: HomeChoice;
}

export const SCORE_PARTS = ['budget', 'plot', 'train', 'drive', 'outbuildings', 'quiet', 'condition', 'ilb'] as const;
export type ScorePart = (typeof SCORE_PARTS)[number];

/** Eure gemeinsamen Kriterien, genau ein Eintrag für den ganzen Haushalt */
export interface HomeCriteria extends BaseRecord {
  minPlot: number;
  minLivingSpace: number;
  /** Kaufpreis plus geschätzte Sanierung */
  budget: number;
  /** Ab dieser Fahrzeit in Minuten gibt es keine Punkte mehr */
  maxDrive: number;
  /** Wichtigkeit 0–3 */
  weights: Record<ScorePart, number>;
}

export const HOME_REGIONS = ['bb', 'sn', 'st', 'th', 'mv'] as const;
export type HomeRegion = (typeof HOME_REGIONS)[number];
export const HOME_PORTALS = ['immoscout', 'kleinanzeigen', 'immowelt', 'zvgPortal'] as const;
export type HomePortal = (typeof HOME_PORTALS)[number];

/** Wonach Fredy sucht, genau ein Eintrag für den Haushalt. `server/fredy.mjs` gibt ihn weiter. */
export interface HomeSearch extends BaseRecord {
  active: boolean;
  regions: HomeRegion[];
  /** Umkreis um einen Ort, engt die Regionen ein */
  place: { name: string; lat: number; lon: number; km: number } | null;
  maxPrice: number;
  portals: HomePortal[];
  /** Suchwörter für Kleinanzeigen */
  words: string[];
  /** Inserate mit diesen Wörtern fallen weg */
  blocked: string[];
  /** Eigene Suchadressen von Portalen */
  links: string[];
}

export interface StoreTypeMap {
  transactions: Transaction;
  shoppingItems: ShoppingItem;
  tasks: HouseholdTask;
  members: HouseholdMember;
  responsibilities: Responsibility;
  calendarEvents: CalendarEvent;
  budgets: BudgetPot;
  chessGames: ChessGameRecord;
  notifications: AppNotification;
  ideas: IdeaItem;
  notes: FridgeNote;
  doneLog: DoneLogEntry;
  checkins: CheckIn;
  homes: HomeListing;
  homeVotes: HomeVote;
  homeCriteria: HomeCriteria;
  homeSearch: HomeSearch;
}

export interface BackupPayload {
  app: 'haushaltsplaner';
  schemaVersion: number;
  exportedAt: string;
  stores: Partial<Record<StoreName, BaseRecord[]>>;
}

export type ThemeMode = 'system' | 'light' | 'dark';

export type IconName =
  | 'home'
  | 'wallet'
  | 'cart'
  | 'checkSquare'
  | 'bubbles'
  | 'calendar'
  | 'settings'
  | 'plus'
  | 'trash'
  | 'download'
  | 'upload'
  | 'chevronLeft'
  | 'chevronRight'
  | 'refresh'
  | 'sparkles'
  | 'cloudSun'
  | 'piggyBank'
  | 'chess'
  | 'user'
  | 'bell'
  | 'jar'
  | 'scale'
  | 'gift'
  | 'note'
  | 'heart'
  | 'close'
  | 'chevronDown'
  | 'star'
  | 'barn'
  | 'undo'
  | 'pencil';

export const NAV_SECTION_IDS = ['home', 'daily', 'we', 'money'] as const;
export type NavSectionId = (typeof NAV_SECTION_IDS)[number];

export interface ModulePageProps {
  onNavigate: (moduleId: string) => void;
}

export interface AppModule {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
  icon: IconName;
  order: number;
  navGroup: 'main' | 'system';
  /** Zuordnung zu einem der 4 festen Haupt-Tabs; System-Module (z. B. Einstellungen) bleiben leer */
  navSection?: NavSectionId;
  stores?: readonly StoreName[];
  component: ComponentType<ModulePageProps>;
}
