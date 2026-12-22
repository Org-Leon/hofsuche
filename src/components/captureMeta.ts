import type { CaptureKind } from '../core/capture';
import type { IconName } from '../core/types';

export const CAPTURE_KIND_META: Record<CaptureKind, { label: string; icon: IconName; tone: 1 | 2 | 3 }> = {
  task: { label: 'Aufgabe', icon: 'checkSquare', tone: 3 },
  shopping: { label: 'Einkauf', icon: 'cart', tone: 2 },
  event: { label: 'Termin', icon: 'calendar', tone: 1 },
  expense: { label: 'Ausgabe', icon: 'wallet', tone: 1 },
  idea: { label: 'Idee', icon: 'jar', tone: 2 },
  note: { label: 'Zettel', icon: 'note', tone: 3 },
};

export const CAPTURE_EXAMPLES = [
  'Mittwoch 15 Uhr Zahnarzt',
  'Milch, Brot und 6 Eier',
  'Jeden Montag Müll rausbringen',
  'Tanken 62,50 €',
  'Idee: Schlittschuhlaufen',
] as const;
