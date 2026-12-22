const currencyFormatter = new Intl.NumberFormat('de-DE', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

const monthFormatter = new Intl.DateTimeFormat('de-DE', {
  month: 'long',
  year: 'numeric',
});

const todayLongFormatter = new Intl.DateTimeFormat('de-DE', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function todayIso(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function currentMonthIso(now: Date = new Date()): string {
  return todayIso(now).slice(0, 7);
}

export function shiftMonth(monthIso: string, delta: number): string {
  const [yearStr, monthStr] = monthIso.split('-');
  const date = new Date(Number(yearStr), Number(monthStr) - 1 + delta, 1);
  return currentMonthIso(date);
}

export function formatCurrency(amount: number): string {
  return currencyFormatter.format(amount);
}

export function formatDate(isoDate: string): string {
  if (!isoDate) return '–';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return dateFormatter.format(new Date(y, m - 1, d));
}

export function formatMonthLabel(monthIso: string): string {
  const [y, m] = monthIso.split('-').map(Number);
  if (!y || !m) return monthIso;
  return monthFormatter.format(new Date(y, m - 1, 1));
}

export function formatTodayLong(now: Date = new Date()): string {
  return todayLongFormatter.format(now);
}

const weekdayFormatter = new Intl.DateTimeFormat('de-DE', { weekday: 'short' });

/** Kompakter Tag relativ zu heute: „heute“, „morgen“, „Mi 30.12.“ */
export function formatShortDay(isoDate: string, today: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const [ty, tm, td] = today.split('-').map(Number);
  const delta = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(ty, tm - 1, td)) / 86_400_000);
  if (delta === 0) return 'heute';
  if (delta === 1) return 'morgen';
  if (delta === -1) return 'gestern';
  const weekday = weekdayFormatter.format(new Date(y, m - 1, d)).replace('.', '');
  return `${weekday} ${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.`;
}
