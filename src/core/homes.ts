import { checkIlb, isBrandenburg } from './ilb';
import { SCORE_PARTS } from './types';
import type {
  HomeChoice, HomeCondition, HomeCriteria, HomeFacts, HomeListing, HomeVote, HouseholdMember, ScorePart,
} from './types';

/** Hofsuche: Angaben aus Inseratstexten lesen, bewerten, wischen. Regeln stammen aus archive/hofsuche. */

export const HOME_CRITERIA_ID = 'kriterien';

/** Startwerte aus der alten Hofsuche, in der App unter „Unsere Kriterien“ änderbar */
export const DEFAULT_CRITERIA: HomeCriteria = {
  id: HOME_CRITERIA_ID, createdAt: '', updatedAt: '',
  minPlot: 3000, minLivingSpace: 120, budget: 400_000, maxDrive: 120,
  weights: { budget: 3, train: 2, drive: 2, plot: 1, outbuildings: 1, quiet: 1, condition: 1, ilb: 1 },
};

/** Nimmt nur brauchbare Zahlen an, sonst gilt der Startwert */
export function normalizeCriteria(raw: Partial<HomeCriteria> | null | undefined): HomeCriteria {
  const positive = (value: unknown, fallback: number, max: number) =>
    typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.min(value, max) : fallback;
  const base = DEFAULT_CRITERIA;
  return {
    ...base,
    ...raw,
    id: HOME_CRITERIA_ID,
    minPlot: positive(raw?.minPlot, base.minPlot, 5_000_000),
    minLivingSpace: positive(raw?.minLivingSpace, base.minLivingSpace, 2000),
    budget: positive(raw?.budget, base.budget, 50_000_000) || base.budget,
    maxDrive: positive(raw?.maxDrive, base.maxDrive, 600) || base.maxDrive,
    weights: Object.fromEntries(SCORE_PARTS.map((part) => [part, positive(raw?.weights?.[part], base.weights[part], 3)])) as HomeCriteria['weights'],
  };
}

/** Geschätzte Sanierung in Euro je m² Wohnfläche */
export const RENOVATION_RATE: Record<HomeCondition, number> = {
  saniert: 150, gepflegt: 350, renov: 700, saniebed: 1200, rohbau: 1500,
};
const RENOVATION_UNKNOWN = 800;

export const CONDITION_LABEL: Record<HomeCondition, string> = {
  saniert: 'Saniert', gepflegt: 'Gepflegt', renov: 'Renovieren', saniebed: 'Sanieren', rohbau: 'Rohbau',
};

/* ---------- Angaben aus Text ---------- */

/** Deutsche Schreibweise: 1.234,5 → 1234.5 */
export function parseGermanNumber(raw: string): number | undefined {
  let text = raw.replace(/[\s\u00a0]/g, '');
  if (text.includes(',')) text = text.replaceAll('.', '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(text)) text = text.replaceAll('.', '');
  const value = Number(text);
  return text && Number.isFinite(value) ? value : undefined;
}

const NUM = String.raw`(\d{1,3}(?:[.\u00a0 ]\d{3})+(?:,\d+)?|\d+(?:,\d+)?)`;
const SQM = String.raw`\s*(?:m²|m2|qm)`;
const CA = String.raw`(?:ca\.?\s*|rund\s*|etwa\s*|von\s*)*`;
const PATTERNS = {
  price: [new RegExp(String.raw`(?:Kaufpreis|Preis)\s*:?\s*${CA}${NUM}\s*(?:€|EUR|Euro)`, 'i'), new RegExp(String.raw`${NUM}\s*(?:€|EUR)`, 'i')],
  livingSpace: [
    new RegExp(String.raw`Wohnfl(?:ä|ae)che\s*(?:\(ca\.\))?\s*:?\s*${CA}${NUM}${SQM}`, 'i'),
    new RegExp(String.raw`${NUM}${SQM}\s*Wohnfl`, 'i'),
  ],
  plot: [
    new RegExp(String.raw`Grundst(?:ü|ue)ck(?:s?fl(?:ä|ae)che|sgr(?:ö|oe)(?:ß|ss)e)?\s*(?:\(ca\.\))?\s*:?\s*${CA}${NUM}${SQM}`, 'i'),
    new RegExp(String.raw`${NUM}${SQM}\s*(?:gro(?:ß|ss)\w*\s*)?(?:Grundst|Land\b)`, 'i'),
  ],
  hectare: [new RegExp(String.raw`${NUM}\s*(?:ha|Hektar)\b`, 'i')],
  rooms: [/Zimmer\s*:?\s*(\d+(?:,5)?)\b(?!\s*m)/i, /(\d+(?:,5)?)\s*(?:-\s*)?Zimmer/i],
  buildYear: [/Baujahr\s*:?\s*(?:ca\.\s*|um\s*)?(1[5-9]\d\d|20[0-2]\d)/i],
};

function firstNumber(patterns: readonly RegExp[], text: string): number | undefined {
  for (const pattern of patterns) {
    const match = pattern.exec(text);
    const value = match?.[1] ? parseGermanNumber(match[1]) : undefined;
    if (value) return value;
  }
  return undefined;
}

const within = (value: number | undefined, min: number, max: number) =>
  value !== undefined && value >= min && value <= max ? value : undefined;

const CONDITION_RULES: readonly [HomeCondition, RegExp][] = [
  ['rohbau', /entkernt|rohbau|ruine|abrissreif/i],
  ['saniebed', /sanierungsbed(ü|ue)rftig|handwerkerobjekt|bastlerobjekt|liebhaberobjekt|kernsanierung (erforderlich|notwendig)/i],
  ['renov', /renovierungsbed(ü|ue)rftig|modernisierungsbed(ü|ue)rftig|teilsaniert|teilmodernisiert|renovierungsstau/i],
  ['saniert', /kernsaniert|vollsaniert|komplett saniert|neuwertig|hochwertig saniert/i],
  ['gepflegt', /gepflegt|modernisiert|saniert|bezugsfertig|einzugsbereit/i],
];

function readTrain(text: string): number | undefined {
  const flat = text.replace(/\s+/g, ' ').replace(/\b(ca|rd|etwa|nur)\.\s*/gi, '$1 ');
  const near = /(?:Bahnhof|Haltepunkt|S-Bahn|Regionalbahn|R[EB] ?\d+)[^.]{0,80}?(\d+(?:,\d+)?)\s*(km|m\b|Minuten|min)/i.exec(flat);
  if (near) {
    const value = parseGermanNumber(near[1]) ?? 0;
    const unit = near[2].toLowerCase();
    // Minuten zählen als Fußweg, zwölf Minuten je Kilometer
    const km = unit === 'm' ? value / 1000 : unit === 'km' ? value : value / 12;
    return km <= 2 ? 3 : km <= 6 ? 2 : 1;
  }
  if (/bahnhof|s-bahn|regionalbahn/i.test(flat)) return 2;
  return /bushaltestelle|buslinie|\bbus\b/i.test(flat) ? 1 : undefined;
}

export function readHomeText(text: string): HomeFacts {
  const place = /\b(\d{5})\s+([A-ZÄÖÜ][\wäöüß.-]+(?:[ /-][A-ZÄÖÜ(][\wäöüß.()-]+){0,3})/.exec(text);
  const hectare = within(firstNumber(PATTERNS.hectare, text), 0.01, 100);
  const barns = new Set(text.toLowerCase().match(/scheune|stallung|stall\b|nebengelass|nebengebäude|remise|werkstatt|schuppen/g) ?? []).size;
  const farm = /(?:drei|vier)[- ]?seit(?:en)?hof|resthof|gehöft/i.test(text) ? 2 : 0;
  const facts: HomeFacts = {
    price: within(firstNumber(PATTERNS.price, text), 5000, 50_000_000),
    livingSpace: within(firstNumber(PATTERNS.livingSpace, text), 20, 2000),
    plot: within(firstNumber(PATTERNS.plot, text), 100, 5_000_000) ?? (hectare ? Math.round(hectare * 10_000) : undefined),
    rooms: within(firstNumber(PATTERNS.rooms, text), 1, 60),
    buildYear: firstNumber(PATTERNS.buildYear, text),
    condition: CONDITION_RULES.find(([, pattern]) => pattern.test(text))?.[0],
    postcode: place?.[1],
    town: place?.[2].trim(),
    train: readTrain(text),
    quiet: /alleinlage|einzellage|au(ß|ss)enbereich|sackgasse|am waldrand|(?:absolut|sehr) ruhig/i.test(text)
      ? 3
      : /bundesstraße|hauptstraße|durchgangsstraße/i.test(text)
        ? 1
        : /ruhig|ländlich|idyllisch|dorflage/i.test(text) ? 2 : undefined,
    outbuildings: barns + farm > 0 ? Math.min(2, barns + farm) : undefined,
    broker: /provisionsfrei|keine käuferprovision|von privat|privatverkauf/i.test(text)
      ? false
      : /käuferprovision|maklercourtage|provision/i.test(text) ? true : undefined,
  };
  return defined(facts);
}

function defined(facts: HomeFacts): HomeFacts {
  return Object.fromEntries(Object.entries(facts).filter(([, value]) => value !== undefined && value !== '')) as HomeFacts;
}

/** Zusammengeführt: Text < Portalangaben < eure Korrekturen */
export function homeFacts(home: HomeListing): HomeFacts {
  return {
    ...readHomeText([home.address, home.title, home.description].filter(Boolean).join('\n')),
    ...defined({ price: home.price, livingSpace: home.livingSpace }),
    ...defined(home.facts ?? {}),
  };
}

/* ---------- Bewertung ---------- */

export const SCORE_LABEL: Record<ScorePart, string> = {
  budget: 'Budget', plot: 'Grundstück', train: 'Bahn', drive: 'Fahrzeit', outbuildings: 'Nebengelass', quiet: 'Ruhe', condition: 'Zustand', ilb: 'ILB-Förderung',
};

/** Ab so vielen bekannten Kriterien gibt es eine Prozentzahl */
const MIN_KNOWN = 3;

export interface HomeScore {
  /** 0–100 über alles, was bekannt ist; null bei zu wenigen Angaben, sonst täuscht die Zahl */
  total: number | null;
  /** 0–1 je Kriterium; fehlend = steht nicht im Inserat */
  parts: Partial<Record<ScorePart, number>>;
  renovation: number;
  /** Grunderwerbsteuer, Notar und ggf. Makler */
  extras: number;
  overBudget: boolean;
  /** Muss-Kriterien, die sicher verfehlt sind */
  misses: string[];
}

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const falling = (value: number, full: number, zero: number) => clamp((zero - value) / (zero - full));

export function isSaxony(postcode: string | undefined): boolean {
  const code = Number(postcode);
  return (code >= 1000 && code <= 2999) || (code >= 4000 && code <= 4899) || (code >= 8000 && code <= 9999);
}

/** Punkte für die Förderung: Außerhalb Brandenburgs gibt es sie sicher nicht */
function ilbPoints(facts: HomeFacts): number | undefined {
  if (!facts.postcode) return undefined;
  if (!isBrandenburg(facts.postcode)) return 0;
  return { possible: 1, open: 0.5, unlikely: 0 }[checkIlb(facts)?.result ?? 'open'];
}

export function scoreHome(facts: HomeFacts, c: HomeCriteria = DEFAULT_CRITERIA): HomeScore {
  const rate = facts.condition ? RENOVATION_RATE[facts.condition] : RENOVATION_UNKNOWN;
  const renovation = Math.round((facts.livingSpace ?? 150) * rate);
  const base = facts.price === undefined ? undefined : facts.price + renovation;
  const parts: HomeScore['parts'] = {
    budget: base === undefined ? undefined : falling(base, c.budget * 0.625, c.budget * 1.125),
    plot: facts.plot === undefined ? undefined : clamp(facts.plot / Math.max(1, c.minPlot * 2)),
    train: facts.train === undefined ? undefined : clamp(facts.train / 3),
    drive: facts.drive === undefined ? undefined : falling(facts.drive, c.maxDrive * 0.375, c.maxDrive),
    outbuildings: facts.outbuildings === undefined ? undefined : clamp(facts.outbuildings / 2),
    quiet: facts.quiet === undefined ? undefined : clamp(facts.quiet / 3),
    condition: facts.condition ? clamp(1 - (rate - RENOVATION_RATE.saniert) / (RENOVATION_RATE.rohbau - RENOVATION_RATE.saniert)) : undefined,
    ilb: ilbPoints(facts),
  };
  const known = SCORE_PARTS.filter((part) => parts[part] !== undefined && c.weights[part] > 0);
  // Wer nur zwei Dinge wichtig findet, bekommt mit diesen zweien eine Zahl
  const counted = SCORE_PARTS.filter((part) => c.weights[part] > 0).length || MIN_KNOWN;
  const weight = known.reduce((sum, part) => sum + c.weights[part], 0);
  const misses: string[] = [];
  if (facts.livingSpace !== undefined && facts.livingSpace < c.minLivingSpace) misses.push(`Unter ${c.minLivingSpace.toLocaleString('de-DE')} m² Wohnfläche`);
  if (facts.plot !== undefined && facts.plot < c.minPlot) misses.push(`Unter ${c.minPlot.toLocaleString('de-DE')} m² Grundstück`);
  return {
    total: known.length >= Math.min(MIN_KNOWN, counted) ? Math.round((known.reduce((sum, part) => sum + (parts[part] ?? 0) * c.weights[part], 0) / weight) * 100) : null,
    parts,
    renovation,
    extras: Math.round((facts.price ?? 0) * ((isSaxony(facts.postcode) ? 0.055 : 0.065) + 0.02 + (facts.broker === false ? 0 : 0.0357))),
    overBudget: base !== undefined && base > c.budget,
    misses,
  };
}

/* ---------- Wischen ---------- */

export interface RatedHome {
  home: HomeListing;
  facts: HomeFacts;
  score: HomeScore;
}

/** Ohne Zahl landet ein Hof in der Mitte des Stapels, nicht ganz hinten */
const UNRATED = 50;

export function rateHomes(homes: readonly HomeListing[], criteria: HomeCriteria = DEFAULT_CRITERIA): RatedHome[] {
  return homes
    .map((home) => {
      const facts = homeFacts(home);
      return { home, facts, score: scoreHome(facts, criteria) };
    })
    .sort((a, b) => (b.score.total ?? UNRATED) - (a.score.total ?? UNRATED) || b.home.createdAt.localeCompare(a.home.createdAt));
}

export const voteId = (homeId: string, memberId: string) => `${homeId}:${memberId}`;

/** Noch nicht gewischt und kein Muss-Kriterium sicher verfehlt, die besten zuerst */
export function swipeDeck(rated: readonly RatedHome[], votes: readonly HomeVote[], memberId: string): RatedHome[] {
  const done = new Set(votes.filter((vote) => vote.memberId === memberId).map((vote) => vote.homeId));
  return rated.filter(({ home, score }) => !done.has(home.id) && score.misses.length === 0);
}

export const likes = (choice: HomeChoice | undefined) => choice === 'yes' || choice === 'super';

/** Ein Match ist es erst, wenn alle im Haushalt den Hof wollen */
export function isMatch(homeId: string, votes: readonly HomeVote[], members: readonly HouseholdMember[]): boolean {
  return members.length > 0 && members.every((member) =>
    votes.some((vote) => vote.homeId === homeId && vote.memberId === member.id && likes(vote.choice)));
}

/* ---------- Steckbrief mit Augenzwinkern ---------- */

export function homeKind(home: HomeListing): string {
  const text = `${home.title} ${home.description}`;
  if (/vier[- ]?seit(?:en)?hof/i.test(text)) return 'Vierseithof';
  if (/drei[- ]?seit(?:en)?hof/i.test(text)) return 'Dreiseithof';
  if (/resthof/i.test(text)) return 'Resthof';
  if (/bauernh(?:aus|of)/i.test(text)) return 'Bauernhaus';
  if (/gehöft/i.test(text)) return 'Gehöft';
  if (/mühle/i.test(text)) return 'Mühle';
  return 'Haus';
}

function pick<T>(options: readonly T[], seed: string): T {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return options[hash % options.length];
}

/** Zwei, drei Sätze, die ein Hof über sich schreiben würde. Jeder stützt sich auf eine echte Angabe. */
export function homeBio({ home, facts, score }: RatedHome, year: number): string[] {
  const say = (key: string, options: readonly string[]) => pick(options, `${home.id}:${key}`);
  const lines: string[] = [];
  if (facts.condition === 'saniebed' || facts.condition === 'rohbau')
    lines.push(say('zustand', ['Suche jemanden mit Werkzeug und starken Nerven.', 'Innere Werte. Wirklich nur innere.', 'Ich habe Potenzial, sagt der Makler.']));
  else if (facts.condition === 'renov')
    lines.push(say('zustand', ['Ein bisschen Farbe, dann bin ich wie neu.', 'Nichts, was ein langes Wochenende nicht löst. Oder zwanzig.']));
  else if (facts.condition)
    lines.push(say('zustand', ['Frisch gemacht. Nur für euch.', 'Ich weiß, dass ich gut aussehe.']));
  if ((facts.plot ?? 0) >= 10_000) lines.push(say('land', ['Sucht ihr Abstand? Ich habe Hektar.', 'Rasenmähen dauert hier bis Dienstag.']));
  else if ((facts.plot ?? 0) >= DEFAULT_CRITERIA.minPlot) lines.push(say('land', ['Platz für Hühner, Obst und große Pläne.', 'Mein Garten hat einen Garten.']));
  if ((facts.outbuildings ?? 0) >= 2) lines.push(say('scheune', ['Ich bringe eine Scheune mit in die Beziehung.', 'Stauraum? Ihr ahnt es nicht.']));
  if (facts.train === 3) lines.push(say('bahn', ['Die Bahn hält bei mir. Meistens.', 'Man kommt sogar wieder weg von mir.']));
  else if (facts.train !== undefined && facts.train <= 1) lines.push(say('bahn', ['Bahnhof? Welcher Bahnhof?', 'Hier sagen sich Fuchs und Bus gute Nacht.']));
  if (facts.quiet === 3) lines.push(say('ruhe', ['Mein lautester Nachbar ist ein Specht.', 'Ich mag lange Abende und Stille.']));
  if (score.overBudget) lines.push(say('geld', ['Ich bin es wert. Sagt mein Preis.', 'Mit mir wird es ernst. Finanziell.']));
  if (facts.buildYear && year - facts.buildYear >= 120 && lines.length < 3) lines.push(say('alter', ['Ich habe schon ganz andere Winter erlebt.', 'Reife Persönlichkeit mit dicken Wänden.']));
  return lines.length ? lines.slice(0, 3) : ['Redet nicht viel über sich. Fragt lieber nach.'];
}
