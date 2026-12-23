import { formatCurrency } from '../../core/format';
import { CONDITION_LABEL } from '../../core/homes';
import type { HomeFacts } from '../../core/types';

const TRAIN = ['Keine Bahn', 'Bahn weit weg', 'Bahn erreichbar', 'Bahn nah dran'];
const QUIET = ['', 'Eher laut', 'Ruhig', 'Sehr ruhig'];
const BARN = ['Kein Nebengelass', 'Nebengebäude', 'Scheune & mehr'];

export const euro = (value: number) => formatCurrency(value).replace(/,00(?=\s)/, '');
export const sqm = (value: number) => `${Math.round(value).toLocaleString('de-DE')} m²`;

export interface FactRow {
  key: keyof HomeFacts;
  label: string;
  value: string | null;
}

/** Alle Angaben in fester Reihenfolge; `null` heißt: stand nicht im Inserat */
export function factRows(facts: HomeFacts): FactRow[] {
  const show = <T,>(value: T | undefined, format: (value: T) => string) => (value === undefined ? null : format(value));
  return [
    { key: 'price', label: 'Kaufpreis', value: show(facts.price, euro) },
    { key: 'livingSpace', label: 'Wohnfläche', value: show(facts.livingSpace, sqm) },
    { key: 'plot', label: 'Grundstück', value: show(facts.plot, sqm) },
    { key: 'rooms', label: 'Zimmer', value: show(facts.rooms, (v) => v.toLocaleString('de-DE')) },
    { key: 'buildYear', label: 'Baujahr', value: show(facts.buildYear, String) },
    { key: 'condition', label: 'Zustand', value: show(facts.condition, (v) => CONDITION_LABEL[v]) },
    { key: 'train', label: 'Bahn', value: show(facts.train, (v) => TRAIN[Math.round(v)] ?? TRAIN[3]) },
    { key: 'drive', label: 'Fahrzeit', value: show(facts.drive, (v) => `${v} Min.`) },
    { key: 'outbuildings', label: 'Nebengelass', value: show(facts.outbuildings, (v) => BARN[Math.round(v)] ?? BARN[2]) },
    { key: 'quiet', label: 'Lage', value: show(facts.quiet, (v) => QUIET[Math.round(v)] || QUIET[3]) },
    { key: 'broker', label: 'Makler', value: show(facts.broker, (v) => (v ? 'Mit Provision' : 'Provisionsfrei')) },
  ];
}

export const NO_QUIPS = ['Der Nächste, bitte.', 'Nicht mal mit neuer Heizung.', 'War eh zu zugig.', 'Wir bleiben Freunde.', 'Swipe und weg.'];
export const YES_QUIPS = ['Rrrustikal!', 'Gummistiefel stehen bereit.', 'Da knistert der Kamin.', 'Das Herz schlägt Fachwerk.'];
export const SUPER_QUIPS = ['Hals über Kopf verhofft.', 'Koffer sind quasi gepackt.', 'Das ist die eine. Also der eine.'];
export const MATCH_LINES = ['Es hat Hof gemacht!', 'Ihr seid euch einig. Notiert das Datum.', 'Liebe auf den ersten Wisch.'];
