import type { ResolvedSkyScene } from './skyScene';

export interface DateOccasion {
  scene: ResolvedSkyScene;
  label: string;
  kind: 'birthday' | 'christmas' | 'holiday';
}

/** Lokales Tagesdatum ohne Uhrzeitanteil für saubere Datumsvergleiche */
function toDayStamp(year: number, monthIndex: number, day: number): number {
  return Date.UTC(year, monthIndex, day);
}

function dateToDayStamp(date: Date): number {
  return toDayStamp(date.getFullYear(), date.getMonth(), date.getDate());
}

/** 4. Advent: der Sonntag am oder unmittelbar vor dem 24. Dezember */
export function getFourthAdvent(year: number): Date {
  const dec24 = new Date(year, 11, 24);
  const offset = dec24.getDay(); // 0 = Sonntag … 6 = Samstag
  return new Date(year, 11, 24 - offset);
}

/** 1. Advent: genau 3 Wochen (21 Tage) vor dem 4. Advent */
export function getFirstAdvent(year: number): Date {
  const fourth = getFourthAdvent(year);
  return new Date(fourth.getFullYear(), fourth.getMonth(), fourth.getDate() - 21);
}

/** Totensonntag (Ewigkeitssonntag): der letzte Sonntag vor dem 1. Advent (20.–26. Nov.) */
export function getTotensonntag(year: number): Date {
  const firstAdvent = getFirstAdvent(year);
  return new Date(firstAdvent.getFullYear(), firstAdvent.getMonth(), firstAdvent.getDate() - 7);
}

/** Ostersonntag nach der gregorianischen Meeus/Jones/Butcher-Osterformel */
export function getEasterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3 = März, 4 = April
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

/**
 * Weihnachts- und Adventszeit nach deutscher Tradition:
 * beginnt am Tag nach Totensonntag (Montag) und endet am 2. Weihnachtstag (26.12.).
 */
export function isChristmasSeason(now: Date): boolean {
  const year = now.getFullYear();
  const stamp = dateToDayStamp(now);
  const totensonntagStamp = dateToDayStamp(getTotensonntag(year));
  const dec26Stamp = toDayStamp(year, 11, 26);
  return stamp > totensonntagStamp && stamp <= dec26Stamp;
}

/** Formatiert ein lokales Datum kompakt als TT.MM. */
export function formatDayMonth(date: Date): string {
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${d}.${m}.`;
}

/**
 * Prüft, ob am gegebenen Datum ein Geburtstag, die Advents-/Weihnachtszeit
 * oder ein fester/beweglicher Festtag (Silvester, Neujahr, Ostern) liegt.
 */
export function detectDateOccasion(
  now: Date = new Date(),
  birthdayTitles: readonly string[] = [],
): DateOccasion | null {
  if (birthdayTitles.length > 0) {
    const label =
      birthdayTitles.length === 1
        ? `Geburtstag: ${birthdayTitles[0]}`
        : `Geburtstage: ${birthdayTitles.slice(0, 2).join(', ')}`;
    return { scene: 'birthday', label, kind: 'birthday' };
  }

  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const day = now.getDate();

  if (isChristmasSeason(now)) {
    if (month === 12 && day >= 24 && day <= 26) {
      return { scene: 'christmas', label: 'Frohe Weihnachten', kind: 'christmas' };
    }
    const firstAdventStamp = dateToDayStamp(getFirstAdvent(year));
    const nowStamp = dateToDayStamp(now);
    const totensonntagLabel = formatDayMonth(getTotensonntag(year));
    const label =
      nowStamp >= firstAdventStamp
        ? `Adventszeit (nach Totensonntag ${totensonntagLabel})`
        : `Vorweihnachtszeit (nach Totensonntag ${totensonntagLabel})`;
    return { scene: 'christmas', label, kind: 'christmas' };
  }

  if (month === 12 && day === 31) {
    return { scene: 'birthday', label: 'Silvester', kind: 'holiday' };
  }
  if (month === 1 && day === 1) {
    return { scene: 'birthday', label: 'Neujahr', kind: 'holiday' };
  }

  const easter = getEasterSunday(year);
  const easterStamp = dateToDayStamp(easter);
  const easterMondayStamp = toDayStamp(easter.getFullYear(), easter.getMonth(), easter.getDate() + 1);
  const nowStamp = dateToDayStamp(now);
  if (nowStamp === easterStamp || nowStamp === easterMondayStamp) {
    return { scene: 'birthday', label: 'Ostern', kind: 'holiday' };
  }

  return null;
}
