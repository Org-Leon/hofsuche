// Katalog der voreingestellten Läden mit eigenen Vektor-Logos im „Sky & Tactile“-Stil.
// Die SVG-Inhalte entsprechen 1:1 der freigegebenen Logo-Vorschau (ViewBox 0 0 44 44).

export const STORE_GROUPS = ['Bio', 'Supermarkt', 'Discounter', 'Drogerie', 'Baumarkt', 'Lokal'] as const;
export type StoreGroup = (typeof STORE_GROUPS)[number];

export interface PresetStore {
  id: string;
  name: string;
  group: StoreGroup;
  /** Innerer SVG-Inhalt (statisch, vertrauenswürdig) */
  svg: string;
}

export const PRESET_STORES: readonly PresetStore[] = [
  {
    id: 'alnatura',
    name: 'Alnatura',
    group: 'Bio',
    svg: '<rect x="3" y="4" width="38" height="37" rx="11" fill="#141B26"/><rect x="2" y="2" width="38" height="37" rx="11" fill="#FFFFFF" stroke="#141B26" stroke-width="2.2"/><ellipse cx="21" cy="20.5" rx="14.6" ry="11.2" fill="#A4CE2A"/><path d="M25.56 20.31L33.48 18.77A12.7 9.35 0 0 0 32.33 16.27L25.26 19.35A4.65 4.65 0 0 1 25.56 20.31ZM24.96 18.77L31.21 14.94A12.7 9.35 0 0 0 29.06 13.28L24.32 17.94A4.65 4.65 0 0 1 24.96 18.77ZM23.83 17.51L27.65 12.53A12.7 9.35 0 0 0 25.33 11.71L22.93 16.97A4.65 4.65 0 0 1 23.83 17.51ZM22.32 16.74L23.9 11.4A12.7 9.35 0 0 0 21.61 11.16L21.28 16.56A4.65 4.65 0 0 1 22.32 16.74ZM20.72 16.56L20.39 11.16A12.7 9.35 0 0 0 18.1 11.4L19.68 16.74A4.65 4.65 0 0 1 20.72 16.56ZM19.07 16.97L16.67 11.71A12.7 9.35 0 0 0 14.35 12.53L18.17 17.51A4.65 4.65 0 0 1 19.07 16.97ZM17.68 17.94L12.94 13.28A12.7 9.35 0 0 0 10.79 14.94L17.04 18.77A4.65 4.65 0 0 1 17.68 17.94ZM16.74 19.35L9.67 16.27A12.7 9.35 0 0 0 8.52 18.77L16.44 20.31A4.65 4.65 0 0 1 16.74 19.35ZM12 27.1A12.8 12.8 0 0 1 30 27.1A12.7 9.35 0 0 1 28.7 27.93A11.3 11.3 0 0 0 13.3 27.93A12.7 9.35 0 0 1 12 27.1ZM14.45 28.51A10.1 10.1 0 0 1 27.55 28.51A12.7 9.35 0 0 1 25.89 29.13A8.6 8.6 0 0 0 16.11 29.13A12.7 9.35 0 0 1 14.45 28.51ZM17.77 29.54A7.4 7.4 0 0 1 24.23 29.54A12.7 9.35 0 0 1 17.77 29.54ZM8.3 20.38A12.75 12.75 0 0 1 15 23.5A14.05 14.05 0 0 0 13.63 24.24A11.3 11.3 0 0 0 8.44 21.87A12.7 9.35 0 0 1 8.3 20.38ZM33.7 20.38A12.75 12.75 0 0 0 27 23.5A14.05 14.05 0 0 1 28.37 24.24A11.3 11.3 0 0 1 33.56 21.87A12.7 9.35 0 0 0 33.7 20.38ZM8.85 23.23A10.05 10.05 0 0 1 12.55 24.98A14.05 14.05 0 0 0 11.41 25.94A8.6 8.6 0 0 0 9.97 25.13A12.7 9.35 0 0 1 8.85 23.23ZM33.15 23.23A10.05 10.05 0 0 0 29.45 24.98A14.05 14.05 0 0 1 30.59 25.94A8.6 8.6 0 0 1 32.03 25.13A12.7 9.35 0 0 0 33.15 23.23Z" fill="#181D16"/>',
  },
  {
    id: 'denns',
    name: 'Denns Bio',
    group: 'Bio',
    svg: '<rect x="3" y="4" width="38" height="37" rx="11" fill="#141B26"/><rect x="2" y="2" width="38" height="37" rx="11" fill="#A2CB14" stroke="#141B26" stroke-width="2.2"/><text x="21" y="15.5" text-anchor="middle" fill="#2A0F08" font-family="system-ui, sans-serif" font-weight="900" font-size="8.6" letter-spacing="0.2">Denns</text><path d="M19.8 18.2C21.8 17.8 23.2 18.8 23 20.6C21 20.8 19.6 19.8 19.8 18.2Z" fill="#2A0F08"/><path d="M24.2 20.6C24.4 18.4 26.8 17.6 29.2 18C28.8 20.2 26.4 21 24.2 20.6Z" fill="#2A0F08"/><text x="20.5" y="32" text-anchor="middle" fill="#2A0F08" font-family="system-ui, sans-serif" font-weight="900" font-size="14.5">Bıo</text>',
  },
  {
    id: 'rewe',
    name: 'REWE',
    group: 'Supermarkt',
    svg: '<rect x="3" y="4" width="38" height="37" rx="11" fill="#141B26"/><rect x="2" y="2" width="38" height="37" rx="11" fill="#D6232A" stroke="#141B26" stroke-width="2.2"/><rect x="5.5" y="13" width="31" height="15" rx="4.5" fill="#B6151B" stroke="#141B26" stroke-width="1.6"/><text x="21" y="24.2" text-anchor="middle" fill="#FFFFFF" font-family="system-ui, sans-serif" font-weight="900" font-size="10.5" letter-spacing="0.4">REWE</text>',
  },
  {
    id: 'edeka',
    name: 'EDEKA',
    group: 'Supermarkt',
    svg: '<rect x="3" y="4" width="38" height="37" rx="11" fill="#141B26"/><rect x="2" y="2" width="38" height="37" rx="11" fill="#FFD629" stroke="#141B26" stroke-width="2.2"/><rect x="5" y="5" width="32" height="31" rx="8" fill="#1761B2" stroke="#141B26" stroke-width="1.8"/><path d="M14.5 12H28V16.2H19.5V18.8H26.5V22.6H19.5V25.2H28.5V29.4H14.5V12Z" fill="#FFD629" stroke="#141B26" stroke-width="1.4" stroke-linejoin="round"/>',
  },
  {
    id: 'aldi',
    name: 'ALDI Nord',
    group: 'Discounter',
    svg: '<rect x="3" y="4" width="38" height="37" rx="11" fill="#141B26"/><rect x="2" y="2" width="38" height="37" rx="11" fill="#FFFFFF" stroke="#141B26" stroke-width="2.2"/><rect x="5" y="5" width="32" height="31" rx="7.5" fill="#FFFFFF" stroke="#C8191E" stroke-width="2.4"/><path d="M13 24L20.5 9.5H23.2L15.8 24H13Z" fill="#0B2D8C"/><path d="M16.2 24L22.2 12.2L28.5 24H25.2L22.2 18L19.2 24H16.2Z" fill="#1874D0"/><path d="M23.8 11.2L30.5 24H28.3L22.7 13.2L23.8 11.2Z" fill="#0B2D8C"/><rect x="17.5" y="19.6" width="7.2" height="2.2" fill="#0B2D8C"/><rect x="9" y="25.6" width="24" height="7.4" rx="1.6" fill="#0B2D8C"/><text x="21" y="31.3" text-anchor="middle" fill="#FFFFFF" font-family="system-ui, sans-serif" font-weight="900" font-size="6.8" letter-spacing="0.8">ALDI</text>',
  },
  {
    id: 'lidl',
    name: 'LIDL',
    group: 'Discounter',
    svg: '<rect x="3" y="4" width="38" height="37" rx="11" fill="#141B26"/><rect x="2" y="2" width="38" height="37" rx="11" fill="#1553B7" stroke="#141B26" stroke-width="2.2"/><circle cx="21" cy="20.5" r="13.5" fill="#FFE026" stroke="#D9252B" stroke-width="2.4"/><text x="21" y="24" text-anchor="middle" fill="#1553B7" font-family="system-ui, sans-serif" font-weight="900" font-size="9.6" letter-spacing="0.2">L<tspan fill="#D9252B">I</tspan>DL</text>',
  },
  {
    id: 'kaufland',
    name: 'Kaufland',
    group: 'Supermarkt',
    svg: '<rect x="3" y="4" width="38" height="37" rx="11" fill="#141B26"/><rect x="2" y="2" width="38" height="37" rx="11" fill="#E11B22" stroke="#141B26" stroke-width="2.2"/><rect x="11" y="9.5" width="6.5" height="9.8" rx="1.2" fill="#FFFFFF"/><rect x="11" y="21.7" width="6.5" height="9.8" rx="1.2" fill="#FFFFFF"/><polygon points="19.8,19.3 25.5,9.5 31.8,9.5 25.6,19.3" fill="#FFFFFF"/><polygon points="19.8,21.7 25.6,21.7 31.8,31.5 25.5,31.5" fill="#FFFFFF"/>',
  },
  {
    id: 'penny',
    name: 'PENNY',
    group: 'Discounter',
    svg: '<rect x="3" y="4" width="38" height="37" rx="11" fill="#141B26"/><rect x="2" y="2" width="38" height="37" rx="11" fill="#DA2428" stroke="#141B26" stroke-width="2.2"/><rect x="4.5" y="11.5" width="33" height="18" rx="9" fill="#FFD629" stroke="#141B26" stroke-width="1.8"/><text x="21" y="23.3" text-anchor="middle" fill="#C4161C" font-family="system-ui, sans-serif" font-weight="900" font-size="7.8" letter-spacing="0.2">PENNY</text>',
  },
  {
    id: 'netto',
    name: 'Netto',
    group: 'Discounter',
    svg: '<rect x="3" y="4" width="38" height="37" rx="11" fill="#141B26"/><rect x="2" y="2" width="38" height="37" rx="11" fill="#FFE026" stroke="#141B26" stroke-width="2.2"/><rect x="5.5" y="12" width="31" height="17" rx="5" fill="#E32227" stroke="#141B26" stroke-width="1.8"/><text x="21" y="24" text-anchor="middle" fill="#FFE026" font-family="system-ui, sans-serif" font-weight="900" font-size="10.2">Netto</text>',
  },
  {
    id: 'dm',
    name: 'dm',
    group: 'Drogerie',
    svg: '<rect x="3" y="4" width="38" height="37" rx="11" fill="#141B26"/><rect x="2" y="2" width="38" height="37" rx="11" fill="#FFFFFF" stroke="#141B26" stroke-width="2.2"/><path d="M8 14C13 9 20 9 24 13C28 16 32 14 34 11" stroke="#E83E8C" stroke-width="3.2" stroke-linecap="round"/><path d="M8 17C14 13 21 13 25 16C29 19 32 17 34 15" stroke="#FFCE2E" stroke-width="2.8" stroke-linecap="round"/><text x="21" y="30" text-anchor="middle" fill="#1F3B8F" font-family="system-ui, sans-serif" font-weight="900" font-size="15.5">dm</text>',
  },
  {
    id: 'rossmann',
    name: 'Rossmann',
    group: 'Drogerie',
    svg: '<rect x="3" y="4" width="38" height="37" rx="11" fill="#141B26"/><rect x="2" y="2" width="38" height="37" rx="11" fill="#FFFFFF" stroke="#141B26" stroke-width="2.2"/><circle cx="21" cy="20.5" r="13" fill="#FFFFFF" stroke="#C8102E" stroke-width="2.5"/><circle cx="24" cy="12.2" r="1.7" fill="#C8102E"/><path d="M10.8 14.2H31.2" stroke="#C8102E" stroke-width="2.2" stroke-linecap="round"/><path d="M22.2 14.5L26 14.5L25.5 21.8H14.6C13.6 21.8 13 22.6 13 23.8V26.2" stroke="#C8102E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.4 18.8H25.5V23.2H15.4Z" fill="#C8102E"/><path d="M21.8 14.4H25.6L25.2 19.2H22.8Z" fill="#C8102E"/><path d="M16.5 23L15.4 26.8L18.2 31.2M20.2 23L19.1 26.8L22.2 31.4M24.8 23L27.6 25.2L26.2 28.5M23.5 23.2L25.2 26.5L24.2 29.8" stroke="#C8102E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    id: 'obi',
    name: 'OBI / Baumarkt',
    group: 'Baumarkt',
    svg: '<rect x="3" y="4" width="38" height="37" rx="11" fill="#141B26"/><rect x="2" y="2" width="38" height="37" rx="11" fill="#FF6E1A" stroke="#141B26" stroke-width="2.2"/><rect x="6" y="12" width="30" height="17" rx="5.5" fill="#FFFFFF" stroke="#141B26" stroke-width="1.8"/><text x="21" y="24.5" text-anchor="middle" fill="#FF6E1A" font-family="system-ui, sans-serif" font-weight="900" font-size="12.5">OBI</text>',
  },
  {
    id: 'bakery',
    name: 'Bäcker',
    group: 'Lokal',
    svg: '<rect x="3" y="4" width="38" height="37" rx="11" fill="#141B26"/><rect x="2" y="2" width="38" height="37" rx="11" fill="#FFF0D4" stroke="#141B26" stroke-width="2.2"/><path d="M10 25C10 17.5 15 13.5 21 13.5C27 13.5 32 17.5 32 25C32 27.8 29.5 29.5 21 29.5C12.5 29.5 10 27.8 10 25Z" fill="#DF9338" stroke="#141B26" stroke-width="2"/><path d="M16 17.5L18.5 22M21 16.5L22.5 21.5M26 17.5L25 22" stroke="#141B26" stroke-width="1.8" stroke-linecap="round"/>',
  },
  {
    id: 'market',
    name: 'Wochenmarkt',
    group: 'Lokal',
    svg: '<rect x="3" y="4" width="38" height="37" rx="11" fill="#141B26"/><rect x="2" y="2" width="38" height="37" rx="11" fill="#E8F8EE" stroke="#141B26" stroke-width="2.2"/><path d="M14 29L25 14C27.5 15.5 29.5 18 30 20.5L17.5 31C15.5 31.5 13.5 30.5 14 29Z" fill="#FF7B29" stroke="#141B26" stroke-width="2" stroke-linejoin="round"/><path d="M25.5 14.5C26 10.5 29.5 9.5 31.5 11.5C29.5 13.5 28 14.5 25.5 14.5Z" fill="#46A758" stroke="#141B26" stroke-width="1.6" stroke-linejoin="round"/><path d="M27.5 16.5C31 15 33.5 17 32.5 19.8C30 19.2 28.5 18 27.5 16.5Z" fill="#65C975" stroke="#141B26" stroke-width="1.6" stroke-linejoin="round"/>',
  },
];

/** Filter-/Gruppenschlüssel für Artikel ohne Laden */
export const NO_STORE_KEY = '__ohne__';

const PRESET_BY_ID = new Map(PRESET_STORES.map((store) => [store.id, store]));
const PRESET_BY_NAME = new Map(
  PRESET_STORES.flatMap((store) => [
    [store.name.toLocaleLowerCase('de'), store] as const,
    // „OBI / Baumarkt“ → auch „OBI“, „Denns Bio“ → auch „Denns“
    [store.name.split(/[\s/]+/)[0].toLocaleLowerCase('de'), store] as const,
  ]),
);

/** Findet einen voreingestellten Laden per ID oder (Kurz-)Name, unabhängig von Groß-/Kleinschreibung. */
export function getPresetStore(value?: string | null): PresetStore | undefined {
  const cleaned = value?.trim();
  if (!cleaned) return undefined;
  return PRESET_BY_ID.get(cleaned) ?? PRESET_BY_NAME.get(cleaned.toLocaleLowerCase('de'));
}

/** Normalisiert eine Eingabe: Preset → ID, eigener Laden → getrimmter Name, leer → ''. */
export function normalizeStoreValue(value?: string | null): string {
  const cleaned = value?.trim() ?? '';
  return getPresetStore(cleaned)?.id ?? cleaned;
}

/** Anzeigename eines Ladens (Preset-Name, eigener Name oder „Ohne Laden“). */
export function formatStoreLabel(value?: string | null): string {
  const cleaned = value?.trim();
  if (!cleaned) return 'Ohne Laden';
  return getPresetStore(cleaned)?.name ?? cleaned;
}

/** Stabiler Schlüssel zum Filtern & Gruppieren (eigene Läden ohne Groß-/Kleinschreibung). */
export function storeKey(value?: string | null): string {
  const cleaned = value?.trim();
  if (!cleaned) return NO_STORE_KEY;
  return getPresetStore(cleaned)?.id ?? cleaned.toLocaleLowerCase('de');
}

/** Sortierreihenfolge: Presets in Katalog-Reihenfolge, dann eigene Läden alphabetisch, „Ohne Laden“ zuletzt. */
export function compareStoreKeys(a: string, b: string): number {
  if (a === b) return 0;
  if (a === NO_STORE_KEY) return 1;
  if (b === NO_STORE_KEY) return -1;
  const ia = PRESET_STORES.findIndex((store) => store.id === a);
  const ib = PRESET_STORES.findIndex((store) => store.id === b);
  if (ia !== -1 && ib !== -1) return ia - ib;
  if (ia !== -1) return -1;
  if (ib !== -1) return 1;
  return a.localeCompare(b, 'de');
}
