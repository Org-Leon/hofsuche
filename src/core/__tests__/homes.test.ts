import { describe, expect, it } from 'vitest';
import { checkIlb } from '../ilb';
import { DEFAULT_CRITERIA, homeBio, homeFacts, homeKind, isMatch, normalizeCriteria, parseGermanNumber, rateHomes, readHomeText, scoreHome, swipeDeck, voteId } from '../homes';
import { createDemoHomes } from '../homesDemo';
import type { HomeChoice, HomeListing, HomeVote, HouseholdMember } from '../types';

const base = { createdAt: '2026-12-23T08:00:00.000Z', updatedAt: '2026-12-23T08:00:00.000Z' };
const home = (id: string, extra: Partial<HomeListing> = {}): HomeListing => ({ ...base, id, url: 'https://example.org', source: 'Test', title: 'Hof', description: '', images: [], ...extra });
const member = (id: string): HouseholdMember => ({ ...base, id, name: id, initials: id[0], tone: 'person-1' });
const vote = (homeId: string, memberId: string, choice: HomeChoice): HomeVote => ({ ...base, id: voteId(homeId, memberId), homeId, memberId, choice });

describe('Angaben aus dem Inserat', () => {
  it('liest einen typischen Text', () => {
    expect(readHomeText(`Vierseitenhof mit Scheune und Stallungen
      14913 Niederer Fläming
      Kaufpreis: 249.999 €
      Wohnfläche ca. 183 m²
      Grundstücksfläche: 8.000 m²
      Baujahr 1936
      Renovierungsbedürftig. Ruhige Sackgassenlage am Waldrand. Provisionsfrei.
      Bahnhof Jüterbog ca. 15 km entfernt.`)).toEqual({
      price: 249999, livingSpace: 183, plot: 8000, buildYear: 1936, condition: 'renov', postcode: '14913',
      town: 'Niederer Fläming', train: 1, quiet: 3, outbuildings: 2, broker: false,
    });
  });

  it('kennt Hektar und deutsche Zahlen und erfindet nichts', () => {
    expect(readHomeText('Hof auf 1,7 ha Land, Preis 245.000 €')).toMatchObject({ plot: 17000, price: 245000 });
    expect(parseGermanNumber('1.234,5')).toBe(1234.5);
    expect(parseGermanNumber('abc')).toBeUndefined();
    expect(readHomeText('Schönes Haus. Weitere Angaben auf Anfrage.')).toEqual({});
  });

  it('gibt euren Korrekturen Vorrang', () => {
    const facts = homeFacts(home('a', { description: 'Kaufpreis: 200.000 €, Grundstück: 900 m²', price: 190000, facts: { plot: 9000 } }));
    expect(facts).toMatchObject({ price: 190000, plot: 9000 });
  });
});

describe('Bewertung', () => {
  it('zählt Unbekanntes nicht als schlecht', () => {
    expect(scoreHome({}).total).toBeNull();
    // Mit zwei Angaben gibt es noch keine Prozentzahl, ab drei zählt nur Bekanntes
    expect(scoreHome({ train: 3, quiet: 3 }).total).toBeNull();
    expect(scoreHome({ train: 3, quiet: 3, outbuildings: 2 }).total).toBe(100);
    expect(scoreHome({ price: 100000, livingSpace: 150, condition: 'gepflegt' }).parts).toMatchObject({ budget: 1 });
  });

  it('erkennt Budget und Muss-Kriterien', () => {
    expect(scoreHome({ price: 300000, livingSpace: 150, condition: 'saniebed' })).toMatchObject({ renovation: 180000, overBudget: true, misses: [] });
    expect(scoreHome({ livingSpace: 90, plot: 500 }).misses).toHaveLength(2);
  });

  it('rechnet Nebenkosten je Land und Makler', () => {
    expect(scoreHome({ price: 100000, postcode: '14913', broker: false }).extras).toBe(8500);
    expect(scoreHome({ price: 100000, postcode: '04758', broker: true }).extras).toBe(11070);
  });
});

describe('Wischen', () => {
  const homes = [home('gut', { facts: { train: 3, quiet: 3, outbuildings: 2 } }), home('mittel', { facts: { train: 1, quiet: 1, outbuildings: 0 } }), home('klein', { facts: { plot: 200 } })];
  const people = [member('leon'), member('mira')];

  it('zeigt das Beste zuerst, Gewischtes und Verfehltes nicht', () => {
    const rated = rateHomes(homes);
    expect(swipeDeck(rated, [], 'leon').map((r) => r.home.id)).toEqual(['gut', 'mittel']);
    expect(swipeDeck(rated, [vote('gut', 'leon', 'no'), vote('mittel', 'mira', 'yes')], 'leon').map((r) => r.home.id)).toEqual(['mittel']);
  });

  it('ist erst ein Match, wenn alle wollen', () => {
    expect(isMatch('gut', [vote('gut', 'leon', 'yes')], people)).toBe(false);
    expect(isMatch('gut', [vote('gut', 'leon', 'yes'), vote('gut', 'mira', 'no')], people)).toBe(false);
    expect(isMatch('gut', [vote('gut', 'leon', 'yes'), vote('gut', 'mira', 'super')], people)).toBe(true);
    expect(isMatch('gut', [], [])).toBe(false);
  });
});

describe('Steckbrief', () => {
  it('sagt nur, was die Angaben hergeben, und bleibt dabei', () => {
    const [rated] = rateHomes([home('x', { title: 'Vierseitenhof', description: 'Sanierungsbedürftig, Grundstück 12.000 m²' })]);
    expect(homeKind(rated.home)).toBe('Vierseithof');
    const bio = homeBio(rated, 2026);
    expect(bio.length).toBeGreaterThan(1);
    expect(homeBio(rated, 2026)).toEqual(bio);
    expect(homeBio(rateHomes([home('leer')])[0], 2026)).toEqual(['Redet nicht viel über sich. Fragt lieber nach.']);
  });

  it('hat Beispielhöfe mit lesbaren Angaben', () => {
    const { homes, homeVotes } = createDemoHomes(base.createdAt, 'mira');
    expect(rateHomes(homes)).toHaveLength(7);
    expect(homes.map((h) => homeFacts(h).price).every(Boolean)).toBe(true);
    expect(swipeDeck(rateHomes(homes), homeVotes, 'leon')).toHaveLength(6);
  });
});

describe('ILB-Förderung', () => {
  const fits = { postcode: '16866', town: 'Kyritz', condition: 'saniebed', livingSpace: 140, buildYear: 1889 } as const;
  it('sagt nur möglich, wenn alles Bekannte passt', () => {
    expect(checkIlb(fits)?.result).toBe('possible');
    expect(checkIlb({ ...fits, buildYear: undefined })?.result).toBe('open');
    expect(checkIlb({ ...fits, livingSpace: 200 })?.result).toBe('open');
    expect(checkIlb({ ...fits, condition: 'saniert' })?.result).toBe('unlikely');
    expect(checkIlb({ ...fits, buildYear: 2015 })?.result).toBe('unlikely');
  });

  it('kennt Namenszusätze und lässt Ortsteile offen statt sie auszuschließen', () => {
    for (const town of ['Lindow', 'Lindow (Mark)', 'Wiesenburg/Mark', 'Stadt Kyritz']) expect(checkIlb({ ...fits, town })?.result).toBe('possible');
    expect(checkIlb({ ...fits, town: 'Klein Dorfteil' })?.result).toBe('open');
  });

  it('gilt nur in Brandenburg', () => {
    expect(checkIlb({ ...fits, postcode: '04758' })).toBeNull();
    expect(checkIlb({ ...fits, postcode: undefined })).toBeNull();
    expect(scoreHome({ ...fits, postcode: '04758' }).parts.ilb).toBe(0);
    expect(scoreHome(fits).parts.ilb).toBe(1);
  });
});

describe('Eigene Kriterien', () => {
  it('ändern Muss-Grenzen, Budget und Gewichtung', () => {
    const facts = { price: 300000, livingSpace: 100, plot: 2000, train: 3, quiet: 1, condition: 'gepflegt' } as const;
    expect(scoreHome(facts).misses).toHaveLength(2);
    const own = normalizeCriteria({ minPlot: 1500, minLivingSpace: 80, budget: 250000 });
    expect(scoreHome(facts, own)).toMatchObject({ misses: [], overBudget: true });
    const off = Object.fromEntries(Object.keys(DEFAULT_CRITERIA.weights).map((key) => [key, 0])) as typeof DEFAULT_CRITERIA.weights;
    expect(scoreHome(facts, normalizeCriteria({ weights: { ...off, train: 3 } })).total).toBe(100);
    expect(scoreHome(facts, normalizeCriteria({ weights: off })).total).toBeNull();
  });

  it('fängt unbrauchbare Werte ab', () => {
    expect(normalizeCriteria({ budget: Number.NaN, minPlot: -5, weights: { budget: 99 } as never })).toMatchObject({
      budget: 400000, minPlot: 3000, weights: { budget: 3, train: 2 },
    });
  });
});
