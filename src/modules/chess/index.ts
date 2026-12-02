import type { AppModule } from '../../core/types';
import { ChessPage } from './ChessPage';

export const chessModule: AppModule = {
  id: 'chess',
  title: 'Schach',
  shortTitle: 'Schach',
  description: 'Dauerhaftes Wohnzimmer-Schachbrett mit Zug-Historie, PGN und Offline-KI.',
  icon: 'chess',
  order: 7,
  navGroup: 'main',
  navSection: 'start',
  stores: ['chessGames', 'members'],
  component: ChessPage,
};
