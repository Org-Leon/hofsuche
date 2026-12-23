import type { HomeCondition, HomeFacts } from './types';

/**
 * Erste Einschätzung zur ILB-Wohneigentumsförderung in Brandenburg (WohneigentumförderR vom 13.02.2026).
 * Keine Zusage: Gebiet, Einkommen und Eigenleistung prüft nur die ILB mit der Gemeinde.
 */

export const ILB_LINKS = [
  { label: 'ILB: Förderung 2026', url: 'https://www.ilb.de/de/wohneigentumsfoerderung-2026/' },
  { label: 'Richtlinie im Wortlaut', url: 'https://bravors.brandenburg.de/verwaltungsvorschriften/wohneigentumfoerderr_2026' },
  { label: 'Karte der Fördergebiete', url: 'https://lbv.brandenburg.de/lbv/de/service/downloads/' },
] as const;

/** Gemeinden mit mindestens einer Gebietskulisse, LBV-Karte mit Stichtag 30.06.2026 */
const TOWNS = [
  'Peitz', 'Guben', 'Brück', 'Calau', 'Lebus', 'Nauen', 'Lychen', 'Zossen', 'Welzow', 'Döbern', 'Ziesar', 'Teltow',
  'Kyritz', 'Erkner', 'Velten', 'Seelow', 'Rhinow', 'Wildau', 'Luckau', 'Golßen', 'Templin', 'Trebbin', 'Drebkau',
  'Putlitz', 'Niemegk', 'Beelitz', 'Beeskow', 'Ortrand', 'Ruhland', 'Kremmen', 'Gransee', 'Wriezen', 'Teupitz',
  'Potsdam', 'Cottbus', 'Prenzlau', 'Jüterbog', 'Karstädt', 'Nuthetal', 'Havelsee', 'Müllrose', 'Schipkau',
  'Letschin', 'Rathenow', 'Premnitz', 'Friesack', 'Wandlitz', 'Oderberg', 'Spremberg', 'Pritzwalk', 'Perleberg',
  'Meyenburg', 'Neuruppin', 'Zehdenick', 'Falkensee', 'Lieberose', 'Angermünde', 'Dahme/Mark', 'Wusterwitz',
  'Michendorf', 'Stahnsdorf', 'Bad Belzig', 'Rheinsberg', 'Fehrbellin', 'Strausberg', 'Müncheberg', 'Falkenberg',
  'Wustermark', 'Werneuchen', 'Eberswalde', 'Biesenthal', 'Luckenwalde', 'Baruth/Mark', 'Wittenberge', 'Woltersdorf',
  'Senftenberg', 'Lauchhammer', 'Großräschen', 'Oranienburg', 'Liebenwalde', 'Hennigsdorf', 'Elsterwerda',
  'Mittenwalde', 'Schorfheide', 'Schwedt/Oder', 'Gartz (Oder)', 'Ludwigsfelde', 'Bad Wilsnack', 'Schwielowsee',
  'Schwarzheide', 'Altlandsberg', 'Ketzin/Havel', 'Finsterwalde', 'Lenzen (Elbe)', 'Lindow (Mark)', 'Heiligengrabe',
  'Neuhardenberg', 'Mühlberg/Elbe', 'Werder (Havel)', 'Treuenbrietzen', 'Kloster Lehnin', 'Storkow (Mark)',
  'Forst (Lausitz)', 'Wiesenburg/Mark', 'Wittstock/Dosse', 'Hohen Neuendorf', 'Bad Liebenwerda', 'Neustadt (Dosse)',
  'Eisenhüttenstadt', 'Frankfurt (Oder)', 'Fürstenberg/Havel', 'Herzberg (Elster)', 'Falkenberg/Elster',
  'Bernau bei Berlin', 'Wusterhausen/Dosse', 'Fürstenwalde/Spree', 'Vetschau/Spreewald', 'Lübbenau/Spreewald',
  'Doberlug-Kirchhain', 'Lübben (Spreewald)', 'Uebigau-Wahrenbrück', 'Königs Wusterhausen', 'Schöneiche bei Berlin',
  'Bad Freienwalde (Oder)', 'Brandenburg an der Havel', 'Buckow (Märkische Schweiz)', 'Rüdersdorf bei Berlin',
  'Schönewalde', 'Schlieben', 'Görzke', 'Kleinmachnow', 'Rückersdorf', 'Gumtow', 'Walsleben', 'Märkisch Linden',
  'Nordwestuckermark', 'Uckerland', 'Carmzow-Wallmow', 'Brüssow', 'Randowtal', 'Gramzow', 'Breddin', 'Rangsdorf',
  'Grünheide (Mark)', 'Niederer Fläming', 'Sonnewalde', 'Massen-Niederlausitz', 'Großbeeren',
  'Lichterfeld-Schacksdorf', 'Petershagen/Eggersdorf', 'Bliesdorf', 'Lietzen', 'Falkenhagen (Mark)', 'Zeschdorf',
  'Heckelberg-Brunow', 'Boitzenburger Land', 'Gerswalde', 'Altdöbern', 'Ahrensfelde', 'Küstriner Vorland',
  'Tschernitz', 'Felixsee', 'Birkenwerder', 'Schönefeld', 'Milmersdorf', 'Briesen (Mark)',
];

/** 140 m² (200 m² mit zweiter Wohnung), beim Kauf im Bestand plus 20 Prozent */
const MAX_SPACE = 168;
const MAX_SPACE_TWO_FLATS = 240;

const normalize = (name: string) =>
  name
    .toLocaleLowerCase('de')
    .replace(/\(.*?\)/g, ' ')
    .replace(/\b(stadt|gemeinde|ot|ortsteil)\b/g, ' ')
    .replace(/[^a-zäöüß]+/g, ' ')
    .trim();

const KNOWN = new Set(TOWNS.flatMap((town) => [normalize(town), normalize(town.split(/[/(]/)[0])]));

export function isBrandenburg(postcode: string | undefined): boolean {
  const code = Number(postcode);
  return [[3000, 3999], [4900, 4999], [14400, 16999], [17200, 17399], [19300, 19399]].some(([from, to]) => code >= from && code <= to);
}

export type IlbAnswer = 'yes' | 'no' | 'open';
export interface IlbCheck {
  /** möglich, wenn alles passt; unwahrscheinlich, sobald etwas sicher nicht passt */
  result: 'possible' | 'open' | 'unlikely';
  rows: { label: string; answer: IlbAnswer; text: string }[];
}

/** Zustände, bei denen 500 €/m² Baukosten realistisch zusammenkommen */
const ENOUGH_WORK: readonly HomeCondition[] = ['renov', 'saniebed', 'rohbau'];

/** `null`, wenn der Hof nicht in Brandenburg liegt oder die Postleitzahl fehlt */
export function checkIlb(facts: HomeFacts): IlbCheck | null {
  if (!isBrandenburg(facts.postcode)) return null;
  const { town, condition, livingSpace, buildYear } = facts;
  const inArea = town !== undefined && [town, town.split(/[/(,]/)[0]].some((name) => KNOWN.has(normalize(name)));
  const rows: IlbCheck['rows'] = [
    inArea
      ? { label: 'Fördergebiet', answer: 'yes', text: `${town} hat ein Fördergebiet` }
      // Inserate nennen oft nur den Ortsteil, deshalb ist ein fehlender Treffer kein Nein
      : { label: 'Fördergebiet', answer: 'open', text: town ? `Zu welcher Gemeinde gehört ${town}?` : 'Ort fehlt' },
    condition === undefined
      ? { label: 'Sanierung', answer: 'open', text: 'Zustand fehlt' }
      : ENOUGH_WORK.includes(condition)
        ? { label: 'Sanierung', answer: 'yes', text: 'Mindestens 500 € je m² realistisch' }
        : { label: 'Sanierung', answer: 'no', text: 'Vermutlich unter 500 € je m²' },
    livingSpace === undefined
      ? { label: 'Wohnfläche', answer: 'open', text: 'Wohnfläche fehlt' }
      : livingSpace <= MAX_SPACE
        ? { label: 'Wohnfläche', answer: 'yes', text: `Bis ${MAX_SPACE} m²` }
        : livingSpace <= MAX_SPACE_TWO_FLATS
          ? { label: 'Wohnfläche', answer: 'open', text: 'Nur mit zweiter Wohnung' }
          : { label: 'Wohnfläche', answer: 'no', text: `Über ${MAX_SPACE_TWO_FLATS} m²` },
    buildYear === undefined
      ? { label: 'Baujahr', answer: 'open', text: 'Baujahr fehlt' }
      : { label: 'Baujahr', answer: buildYear <= 2009 ? 'yes' : 'no', text: 'Gebaut vor Oktober 2009' },
  ];
  const result = rows.some((row) => row.answer === 'no') ? 'unlikely' : rows.every((row) => row.answer === 'yes') ? 'possible' : 'open';
  return { result, rows };
}
