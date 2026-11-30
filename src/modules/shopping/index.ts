import type { AppModule } from '../../core/types';
import { ShoppingPage } from './ShoppingPage';

export const shoppingModule: AppModule = {
  id: 'shopping',
  title: 'Einkaufsliste',
  shortTitle: 'Einkauf',
  description: 'Kategorisierte Einkaufsliste mit Läden, Mengen und schnellem Abhaken.',
  icon: 'cart',
  order: 2,
  navGroup: 'main',
  navSection: 'shopping',
  stores: ['shoppingItems'],
  component: ShoppingPage,
};
