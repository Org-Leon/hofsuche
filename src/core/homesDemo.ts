import { voteId } from './homes';
import type { HomeListing, HomeVote } from './types';

/** Erfundene Höfe zum Ausprobieren. Nur Kyritz gibt es wirklich, damit die ILB-Prüfung etwas zu zeigen hat. */
const SAMPLES: { key: string; title: string; address: string; description: string; mira?: HomeVote['choice'] }[] = [
  {
    key: 'traeumen', title: 'Vierseitenhof für Selbstversorger', address: '14999 Klein Träumen', mira: 'super',
    description: 'Kaufpreis: 239.000 €. Wohnfläche ca. 165 m², Grundstück: 8.200 m², 7 Zimmer, Baujahr 1907. Gepflegt, Dach erneuert. Scheune, Stallung und Werkstatt. Sackgasse am Waldrand. Bahnhof 1,5 km entfernt. Provisionsfrei von privat.',
  },
  {
    key: 'schiefdach', title: 'Resthof mit Charakter und Schieflage', address: '16866 Kyritz', mira: 'yes',
    description: 'Erfundenes Beispiel. Kaufpreis: 119.000 €. Wohnfläche 140 m², Grundstücksfläche: 12.400 m², 6 Zimmer, Baujahr 1889. Sanierungsbedürftig, Handwerkerobjekt. Große Scheune, Remise. Alleinlage. Bushaltestelle im Dorf. Käuferprovision 3,57 %.',
  },
  {
    key: 'bimmelbahn', title: 'Bauernhaus direkt am Haltepunkt', address: '01998 Bimmelbahnhausen', mira: 'no',
    description: 'Kaufpreis: 289.000 €. Wohnfläche 150 m², Grundstück 3.400 m², 5 Zimmer, Baujahr 1924. Teilsaniert. Nebengebäude. Bahnhof 400 m entfernt. Ruhige Dorflage.',
  },
  {
    key: 'funkloch', title: 'Dreiseithof im schönsten Funkloch', address: '04798 Funkloch an der Elbe',
    description: 'Kaufpreis: 199.000 €. Wohnfläche 180 m², Grundstück 5.600 m², 8 Zimmer, Baujahr 1868. Renovierungsbedürftig. Scheune, Stall, Schuppen. Sehr ruhig, ländlich.',
  },
  {
    key: 'wortkarg', title: 'Haus auf dem Land', address: '15999 Wortkarg',
    description: 'Preis: 175.000 €. Weitere Angaben auf Anfrage.',
  },
  {
    key: 'schick', title: 'Kernsaniertes Gehöft mit Sauna', address: '03999 Schick bei Teuer',
    description: 'Kaufpreis: 398.000 €. Wohnfläche 210 m², Grundstück 4.100 m², 6 Zimmer, Baujahr 1911. Kernsaniert, Erstbezug. Werkstatt und Scheune. S-Bahn 5 km. Ruhig.',
  },
  {
    key: 'handtuch', title: 'Süßes Haus mit Handtuchgarten', address: '14998 Handtuch',
    description: 'Kaufpreis: 149.000 €. Wohnfläche 125 m², Grundstück 480 m², 4 Zimmer, Baujahr 1978. Gepflegt.',
  },
];

export function createDemoHomes(isoNow: string, miraId: string): { homes: HomeListing[]; homeVotes: HomeVote[] } {
  const base = { createdAt: isoNow, updatedAt: isoNow };
  return {
    homes: SAMPLES.map(({ key, title, address, description }) => ({
      ...base, id: `home-beispiel-${key}`, url: `https://example.org/hof/${key}`, source: 'Beispiel', title, address, description, images: [],
    })),
    homeVotes: SAMPLES.flatMap(({ key, mira }) =>
      mira
        ? [{ ...base, id: voteId(`home-beispiel-${key}`, miraId), homeId: `home-beispiel-${key}`, memberId: miraId, choice: mira }]
        : [],
    ),
  };
}
