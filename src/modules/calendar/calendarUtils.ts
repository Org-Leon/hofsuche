import type { CalendarCategory, CalendarEvent, HouseholdMember } from '../../core/types';

export const MONTHS_DE = [
  'Januar',
  'Februar',
  'März',
  'April',
  'Mai',
  'Juni',
  'Juli',
  'August',
  'September',
  'Oktober',
  'November',
  'Dezember',
] as const;

export const WEEKDAYS_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'] as const;

export const TIMELINE_START_HOUR = 7;
export const TIMELINE_END_HOUR = 21;
export const SNAP_MINUTES = 15;

export interface CalendarLayerSpec {
  id: string; // 'shared' | 'work' | 'house' | 'birthday' | `member:${memberId}`
  label: string;
  category: CalendarCategory;
  memberId: string | null;
  toneClass: string;
}

export function buildCalendarLayers(members: readonly HouseholdMember[]): CalendarLayerSpec[] {
  return [
    {
      id: 'shared',
      label: 'Gemeinsam',
      category: 'shared',
      memberId: null,
      toneClass: 'cal-tone-shared',
    },
    ...members.map((m) => ({
      id: `member:${m.id}`,
      label: m.name,
      category: 'member' as const,
      memberId: m.id,
      toneClass: `tone-${m.tone}`,
    })),
    {
      id: 'work',
      label: 'Arbeit',
      category: 'work',
      memberId: null,
      toneClass: 'cal-tone-work',
    },
    {
      id: 'house',
      label: 'Haushalt',
      category: 'house',
      memberId: null,
      toneClass: 'cal-tone-house',
    },
    {
      id: 'birthday',
      label: 'Geburtstage',
      category: 'birthday',
      memberId: null,
      toneClass: 'cal-tone-birthday',
    },
  ];
}

export function eventLayerId(ev: Pick<CalendarEvent, 'category' | 'memberId'>): string {
  if (ev.category === 'member' && ev.memberId) {
    return `member:${ev.memberId}`;
  }
  return ev.category === 'member' ? 'shared' : ev.category;
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta);
}

export function startOfWeekMonday(date: Date): Date {
  const dow = (date.getDay() + 6) % 7;
  return addDays(date, -dow);
}

export function formatDateDE(iso: string): string {
  const d = parseIsoDate(iso);
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
}

export function hhmmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToHHMM(totalMinutes: number): string {
  const clamped = Math.max(
    TIMELINE_START_HOUR * 60,
    Math.min(TIMELINE_END_HOUR * 60, Math.round(totalMinutes)),
  );
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function eventDurationMinutes(ev: Pick<CalendarEvent, 'start' | 'end'>): number {
  if (!ev.start || !ev.end) return 60;
  return Math.max(SNAP_MINUTES, hhmmToMinutes(ev.end) - hhmmToMinutes(ev.start));
}

export function snapMinutes(rawMinutes: number, minMinutes: number, maxMinutes: number): number {
  const snapped = Math.round(rawMinutes / SNAP_MINUTES) * SNAP_MINUTES;
  return Math.max(minMinutes, Math.min(maxMinutes, snapped));
}

export interface ParsedIcsEvent {
  title: string;
  date: string;
  allDay: boolean;
  start?: string;
  end?: string;
  note: string;
}

function parseIcsDateToken(raw: string): { date: string; time?: string } | null {
  const cleaned = raw.trim();
  // Format: YYYYMMDD oder YYYYMMDDTHHMMSS(Z)
  const match = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/.exec(cleaned);
  if (!match) return null;
  const [, y, m, d, hh, mm] = match;
  return {
    date: `${y}-${m}-${d}`,
    time: hh && mm ? `${hh}:${mm}` : undefined,
  };
}

/**
 * Kompakter Offline-Parser für .ics-Dateien (z. B. exportierte Arbeitstermine).
 */
export function parseIcsEvents(icsText: string): ParsedIcsEvent[] {
  const unfolded = icsText.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '');
  const blocks = unfolded.split('BEGIN:VEVENT').slice(1);
  const results: ParsedIcsEvent[] = [];

  for (const rawBlock of blocks) {
    const endIdx = rawBlock.indexOf('END:VEVENT');
    const block = endIdx >= 0 ? rawBlock.slice(0, endIdx) : rawBlock;
    const lines = block.split(/\r?\n/);

    let summary = '';
    let dtStartRaw = '';
    let dtEndRaw = '';
    let location = '';

    for (const line of lines) {
      const sep = line.indexOf(':');
      if (sep < 0) continue;
      const key = line.slice(0, sep).split(';')[0].toUpperCase();
      const val = line.slice(sep + 1).trim();
      if (key === 'SUMMARY') summary = val.replace(/\\,/g, ',').replace(/\\n/g, ' ');
      else if (key === 'DTSTART') dtStartRaw = val;
      else if (key === 'DTEND') dtEndRaw = val;
      else if (key === 'LOCATION') location = val.replace(/\\,/g, ',');
    }

    const parsedStart = parseIcsDateToken(dtStartRaw);
    if (!parsedStart) continue;
    const parsedEnd = parseIcsDateToken(dtEndRaw);

    const allDay = !parsedStart.time;
    results.push({
      title: summary || 'Importierter Termin',
      date: parsedStart.date,
      allDay,
      start: parsedStart.time,
      end: !allDay
        ? parsedEnd?.time && parsedEnd.time > (parsedStart.time ?? '')
          ? parsedEnd.time
          : minutesToHHMM(hhmmToMinutes(parsedStart.time ?? '09:00') + 60)
        : undefined,
      note: location ? `Ort: ${location}` : 'Importiert (.ics)',
    });
  }

  return results;
}
