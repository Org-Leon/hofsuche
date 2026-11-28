import type { ComponentType } from 'react';

export interface BaseRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export const STORE_NAMES = ['transactions', 'shoppingItems', 'tasks'] as const;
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

export interface ShoppingItem extends BaseRecord {
  name: string;
  quantity: string;
  category: string;
  checked: boolean;
}

export type TaskFrequency = 'once' | 'daily' | 'weekly' | 'monthly';

export interface HouseholdTask extends BaseRecord {
  title: string;
  area: string;
  frequency: TaskFrequency;
  dueDate: string; // YYYY-MM-DD oder leer
  done: boolean;
  lastCompletedAt?: string;
}

export interface StoreTypeMap {
  transactions: Transaction;
  shoppingItems: ShoppingItem;
  tasks: HouseholdTask;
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
  | 'settings'
  | 'plus'
  | 'trash'
  | 'download'
  | 'upload'
  | 'chevronLeft'
  | 'chevronRight'
  | 'refresh'
  | 'sparkles';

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
  stores?: readonly StoreName[];
  component: ComponentType<ModulePageProps>;
}
