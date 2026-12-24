import { createContext, useContext } from 'react';
import type { HouseholdLoad } from './bubbles';
import type { Hint } from './hints';
import type {
  BudgetPot,
  CalendarEvent,
  CheckIn,
  DoneLogEntry,
  FridgeNote,
  HomeCriteria,
  HomeListing,
  HomeSearch,
  HomeVote,
  HouseholdMember,
  HouseholdTask,
  IdeaItem,
  Responsibility,
  ShoppingItem,
  Transaction,
} from './types';

/** Gemeinsamer Blick auf den Haushalt, aus dem Zimmer, Balance und Hinweise gespeist werden */
export interface HouseholdState {
  loading: boolean;
  today: string;
  me: HouseholdMember | null;
  members: HouseholdMember[];
  memberById: ReadonlyMap<string, HouseholdMember>;
  tasks: HouseholdTask[];
  events: CalendarEvent[];
  shopping: ShoppingItem[];
  responsibilities: Responsibility[];
  ideas: IdeaItem[];
  notes: FridgeNote[];
  doneLog: DoneLogEntry[];
  checkins: CheckIn[];
  budgets: BudgetPot[];
  transactions: Transaction[];
  homes: HomeListing[];
  homeVotes: HomeVote[];
  homeCriteria: HomeCriteria;
  /** `null`, solange niemand die Suche eingestellt hat */
  homeSearch: HomeSearch | null;
  /** Höfe, die ich noch nicht gewischt habe */
  homesWaiting: number;
  load: HouseholdLoad;
  hints: Hint[];
  snoozeHint: (id: string) => void;
  runHint: (hint: Hint) => Promise<void>;
}

export const HouseholdContext = createContext<HouseholdState | null>(null);

export function useHousehold(): HouseholdState {
  const state = useContext(HouseholdContext);
  if (!state) throw new Error('useHousehold benötigt den HouseholdProvider.');
  return state;
}
