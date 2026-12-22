import { useCallback, useEffect, useState } from 'react';

export type BrightSkyIcon =
  | 'clear-day'
  | 'clear-night'
  | 'partly-cloudy-day'
  | 'partly-cloudy-night'
  | 'cloudy'
  | 'fog'
  | 'wind'
  | 'rain'
  | 'sleet'
  | 'snow'
  | 'hail'
  | 'thunderstorm';

export interface WeatherLocation {
  name: string;
  region?: string;
  lat: number;
  lon: number;
}

export interface CurrentWeather {
  timestamp: string;
  temperature: number;
  relativeHumidity: number | null;
  windSpeed: number | null; // km/h (DWD-Standard)
  windDirection: number | null;
  cloudCover: number | null;
  precipitation: number | null; // mm in den letzten 60 Min
  condition: string | null;
  icon: BrightSkyIcon;
  stationName: string | null;
}

export interface HourlyWeather {
  timestamp: string;
  temperature: number | null;
  precipitation: number | null;
  precipitationProbability: number | null;
  windSpeed: number | null;
  relativeHumidity: number | null;
  cloudCover: number | null;
  condition: string | null;
  icon: BrightSkyIcon;
}

export interface DailyWeather {
  date: string; // YYYY-MM-DD (lokal)
  tempMin: number;
  tempMax: number;
  precipitationSum: number;
  precipitationProbabilityMax: number | null;
  icon: BrightSkyIcon;
  conditionLabel: string;
}

export interface WeatherAlert {
  id: string;
  event: string;
  headline: string;
  description: string;
  instruction: string | null;
  severity: 'minor' | 'moderate' | 'severe' | 'extreme' | 'unknown';
  effective: string | null;
  expires: string | null;
}

export interface WeatherSnapshot {
  location: WeatherLocation;
  fetchedAt: string;
  current: CurrentWeather;
  hourly: HourlyWeather[];
  daily: DailyWeather[];
  alerts: WeatherAlert[];
}

export const PRESET_LOCATIONS: readonly WeatherLocation[] = [
  { name: 'Hamburg', region: 'Hamburg', lat: 53.5511, lon: 9.9937 },
  { name: 'Berlin', region: 'Berlin', lat: 52.52, lon: 13.405 },
  { name: 'Hannover', region: 'Niedersachsen', lat: 52.3759, lon: 9.732 },
  { name: 'Bremen', region: 'Bremen', lat: 53.0793, lon: 8.8017 },
  { name: 'Kiel', region: 'Schleswig-Holstein', lat: 54.3233, lon: 10.1228 },
  { name: 'Lübeck', region: 'Schleswig-Holstein', lat: 53.8655, lon: 10.6866 },
  { name: 'Rostock', region: 'Mecklenburg-Vorpommern', lat: 54.0924, lon: 12.0991 },
  { name: 'Münster', region: 'Nordrhein-Westfalen', lat: 51.9607, lon: 7.6261 },
  { name: 'Dortmund', region: 'Nordrhein-Westfalen', lat: 51.5136, lon: 7.4653 },
  { name: 'Köln', region: 'Nordrhein-Westfalen', lat: 50.9375, lon: 6.9603 },
  { name: 'Leipzig', region: 'Sachsen', lat: 51.3397, lon: 12.3731 },
  { name: 'Dresden', region: 'Sachsen', lat: 51.0504, lon: 13.7373 },
  { name: 'Frankfurt', region: 'Hessen', lat: 50.1109, lon: 8.6821 },
  { name: 'Stuttgart', region: 'Baden-Württemberg', lat: 48.7758, lon: 9.1829 },
  { name: 'München', region: 'Bayern', lat: 48.1351, lon: 11.582 },
  { name: 'Freiburg', region: 'Baden-Württemberg', lat: 47.999, lon: 7.8421 },
];

const DEFAULT_LOCATION: WeatherLocation = PRESET_LOCATIONS[0];
const LOCATION_STORAGE_KEY = 'haushaltsplaner.weather.location';
const CACHE_STORAGE_KEY = 'haushaltsplaner.weather.cache';
const CACHE_TTL_MS = 20 * 60 * 1000; // 20 Minuten

const KNOWN_ICONS: readonly BrightSkyIcon[] = [
  'clear-day',
  'clear-night',
  'partly-cloudy-day',
  'partly-cloudy-night',
  'cloudy',
  'fog',
  'wind',
  'rain',
  'sleet',
  'snow',
  'hail',
  'thunderstorm',
];

export function normalizeBrightSkyIcon(raw: unknown): BrightSkyIcon {
  if (typeof raw === 'string' && (KNOWN_ICONS as readonly string[]).includes(raw)) {
    return raw as BrightSkyIcon;
  }
  return 'partly-cloudy-day';
}

export function formatWeatherCondition(icon: BrightSkyIcon, condition?: string | null): string {
  switch (icon) {
    case 'clear-day':
      return 'Sonnig';
    case 'clear-night':
      return 'Klar';
    case 'partly-cloudy-day':
    case 'partly-cloudy-night':
      return 'Leicht bewölkt';
    case 'cloudy':
      return 'Bewölkt';
    case 'fog':
      return 'Nebel';
    case 'wind':
      return 'Windig';
    case 'rain':
      return 'Regen';
    case 'sleet':
      return 'Schneeregen';
    case 'snow':
      return 'Schneefall';
    case 'hail':
      return 'Hagel';
    case 'thunderstorm':
      return 'Gewitter';
    default:
      return condition ?? 'Wechselhaft';
  }
}

export function formatWindDirection(deg: number | null): string {
  if (deg === null || Number.isNaN(deg)) return '';
  const dirs = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}

export function formatTemperature(temp: number | null | undefined, decimals = 0): string {
  if (temp === null || temp === undefined || Number.isNaN(temp)) return '–';
  const rounded = decimals === 0 ? Math.round(temp) : Number(temp.toFixed(decimals));
  return `${String(rounded).replace('.', ',')}°`;
}

function localDateKey(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return isoTimestamp.slice(0, 10);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftIsoDate(base: Date, days: number): string {
  const shifted = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
  const y = shifted.getFullYear();
  const m = String(shifted.getMonth() + 1).padStart(2, '0');
  const d = String(shifted.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const ICON_SEVERITY_WEIGHT: Record<BrightSkyIcon, number> = {
  thunderstorm: 10,
  hail: 9,
  snow: 8,
  sleet: 7,
  rain: 6,
  fog: 4,
  wind: 4,
  cloudy: 3,
  'partly-cloudy-day': 2,
  'partly-cloudy-night': 2,
  'clear-day': 1,
  'clear-night': 1,
};

/** Verdichtet stündliche Bright-Sky-Daten zu einer kompakten Tagesvorschau */
export function aggregateDailyForecast(hourly: readonly HourlyWeather[]): DailyWeather[] {
  const byDay = new Map<string, HourlyWeather[]>();
  for (const row of hourly) {
    const key = localDateKey(row.timestamp);
    const list = byDay.get(key) ?? [];
    list.push(row);
    byDay.set(key, list);
  }

  const days: DailyWeather[] = [];
  const entries = [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b));
  for (let idx = 0; idx < entries.length; idx++) {
    const [date, rows] = entries[idx];
    // Den letzten Randtag weglassen, falls Bright Sky nur den 00:00-Uhr-Punkt liefert
    if (idx > 0 && idx === entries.length - 1 && rows.length < 6) continue;
    const temps = rows
      .map((r) => r.temperature)
      .filter((t): t is number => typeof t === 'number' && !Number.isNaN(t));
    if (temps.length === 0) continue;

    const precipSum = rows.reduce((sum, r) => sum + (r.precipitation ?? 0), 0);
    const probs = rows
      .map((r) => r.precipitationProbability)
      .filter((p): p is number => typeof p === 'number' && !Number.isNaN(p));

    // Tagsüber-Stunden (8–19 Uhr) bevorzugen für das repräsentative Tages-Icon
    const daytimeRows = rows.filter((r) => {
      const h = new Date(r.timestamp).getHours();
      return h >= 8 && h <= 19;
    });
    const iconPool = daytimeRows.length > 0 ? daytimeRows : rows;

    // Häufigstes bzw. markantestes Wetter-Icon (Niederschlag/Gewitter gewinnt bei deutlicher Präsenz)
    let bestIcon: BrightSkyIcon = iconPool[Math.floor(iconPool.length / 2)].icon;
    let bestWeight = -1;
    const freq = new Map<BrightSkyIcon, number>();
    for (const r of iconPool) {
      const normalizedDayIcon: BrightSkyIcon =
        r.icon === 'clear-night'
          ? 'clear-day'
          : r.icon === 'partly-cloudy-night'
            ? 'partly-cloudy-day'
            : r.icon;
      freq.set(normalizedDayIcon, (freq.get(normalizedDayIcon) ?? 0) + 1);
    }
    for (const [icon, count] of freq.entries()) {
      const weight = ICON_SEVERITY_WEIGHT[icon] * 1.4 + count;
      if (weight > bestWeight) {
        bestWeight = weight;
        bestIcon = icon;
      }
    }

    days.push({
      date,
      tempMin: Math.min(...temps),
      tempMax: Math.max(...temps),
      precipitationSum: Math.round(precipSum * 10) / 10,
      precipitationProbabilityMax: probs.length > 0 ? Math.max(...probs) : null,
      icon: bestIcon,
      conditionLabel: formatWeatherCondition(bestIcon),
    });
  }

  return days.slice(0, 5);
}

export function readStoredLocation(): WeatherLocation {
  try {
    const raw = localStorage.getItem(LOCATION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WeatherLocation>;
      if (
        typeof parsed.name === 'string' &&
        typeof parsed.lat === 'number' &&
        typeof parsed.lon === 'number' &&
        !Number.isNaN(parsed.lat) &&
        !Number.isNaN(parsed.lon)
      ) {
        return {
          name: parsed.name,
          region: typeof parsed.region === 'string' ? parsed.region : undefined,
          lat: parsed.lat,
          lon: parsed.lon,
        };
      }
    }
  } catch {
    // ignorieren
  }
  return DEFAULT_LOCATION;
}

export function saveStoredLocation(location: WeatherLocation): void {
  try {
    localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(location));
  } catch {
    // ignorieren
  }
}

export function readCachedWeather(): WeatherSnapshot | null {
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WeatherSnapshot>;
    if (parsed.current && parsed.location && typeof parsed.fetchedAt === 'string') {
      return parsed as WeatherSnapshot;
    }
  } catch {
    // ignorieren
  }
  return null;
}

function saveCachedWeather(snapshot: WeatherSnapshot): void {
  try {
    localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // ignorieren
  }
}

function isSameLocation(a: WeatherLocation, b: WeatherLocation): boolean {
  return Math.abs(a.lat - b.lat) < 0.01 && Math.abs(a.lon - b.lon) < 0.01;
}

function isCacheFresh(snapshot: WeatherSnapshot | null, location: WeatherLocation): boolean {
  if (!snapshot) return false;
  if (!isSameLocation(snapshot.location, location)) return false;
  const age = Date.now() - new Date(snapshot.fetchedAt).getTime();
  return age >= 0 && age < CACHE_TTL_MS;
}

interface BrightSkyCurrentResp {
  weather?: {
    timestamp?: string;
    temperature?: number | null;
    relative_humidity?: number | null;
    wind_speed_10?: number | null;
    wind_speed_30?: number | null;
    wind_direction_10?: number | null;
    cloud_cover?: number | null;
    precipitation_60?: number | null;
    precipitation_10?: number | null;
    condition?: string | null;
    icon?: string | null;
  };
  sources?: Array<{ station_name?: string | null }>;
}

interface BrightSkyWeatherResp {
  weather?: Array<{
    timestamp: string;
    temperature?: number | null;
    precipitation?: number | null;
    precipitation_probability?: number | null;
    wind_speed?: number | null;
    relative_humidity?: number | null;
    cloud_cover?: number | null;
    condition?: string | null;
    icon?: string | null;
  }>;
  sources?: Array<{ station_name?: string | null }>;
}

interface BrightSkyAlertsResp {
  alerts?: Array<{
    id?: string | number;
    event_de?: string | null;
    event_en?: string | null;
    headline_de?: string | null;
    headline_en?: string | null;
    description_de?: string | null;
    description_en?: string | null;
    instruction_de?: string | null;
    severity?: string | null;
    effective?: string | null;
    expires?: string | null;
  }>;
}

function normalizeSeverity(raw: unknown): WeatherAlert['severity'] {
  if (raw === 'minor' || raw === 'moderate' || raw === 'severe' || raw === 'extreme') {
    return raw;
  }
  return 'unknown';
}

/** Lädt aktuelle Messwerte, 5-Tage-Stundenvorhersage und DWD-Warnungen über Bright Sky */
export async function fetchBrightSkyWeather(
  location: WeatherLocation,
  now: Date = new Date(),
): Promise<WeatherSnapshot> {
  const lat = location.lat.toFixed(4);
  const lon = location.lon.toFixed(4);
  const startDate = shiftIsoDate(now, 0);
  const lastDate = shiftIsoDate(now, 5);

  const [currentRes, forecastRes, alertsRes] = await Promise.all([
    fetch(`https://api.brightsky.dev/current_weather?lat=${lat}&lon=${lon}`),
    fetch(
      `https://api.brightsky.dev/weather?lat=${lat}&lon=${lon}&date=${startDate}&last_date=${lastDate}`,
    ),
    fetch(`https://api.brightsky.dev/alerts?lat=${lat}&lon=${lon}`).catch(() => null),
  ]);

  if (!currentRes.ok && !forecastRes.ok) {
    throw new Error(`DWD-Wetterdienst nicht erreichbar (HTTP ${currentRes.status}).`);
  }

  const currentJson = currentRes.ok ? ((await currentRes.json()) as BrightSkyCurrentResp) : null;
  const forecastJson = forecastRes.ok ? ((await forecastRes.json()) as BrightSkyWeatherResp) : null;
  const alertsJson =
    alertsRes && alertsRes.ok ? ((await alertsRes.json()) as BrightSkyAlertsResp) : null;

  const hourly: HourlyWeather[] = (forecastJson?.weather ?? []).map((row) => ({
    timestamp: row.timestamp,
    temperature: typeof row.temperature === 'number' ? row.temperature : null,
    precipitation: typeof row.precipitation === 'number' ? row.precipitation : null,
    precipitationProbability:
      typeof row.precipitation_probability === 'number' ? row.precipitation_probability : null,
    windSpeed: typeof row.wind_speed === 'number' ? row.wind_speed : null,
    relativeHumidity: typeof row.relative_humidity === 'number' ? row.relative_humidity : null,
    cloudCover: typeof row.cloud_cover === 'number' ? row.cloud_cover : null,
    condition: row.condition ?? null,
    icon: normalizeBrightSkyIcon(row.icon),
  }));

  // Fallback auf aktuelle Stunde aus Forecast, falls /current_weather unvollständig ist
  const nowMs = now.getTime();
  const closestHour =
    hourly.find((h) => new Date(h.timestamp).getTime() >= nowMs - 45 * 60 * 1000) ?? hourly[0];

  const cw = currentJson?.weather;
  const stationName =
    currentJson?.sources?.[0]?.station_name ?? forecastJson?.sources?.[0]?.station_name ?? null;

  const temperature =
    typeof cw?.temperature === 'number'
      ? cw.temperature
      : typeof closestHour?.temperature === 'number'
        ? closestHour.temperature
        : 0;

  const current: CurrentWeather = {
    timestamp: cw?.timestamp ?? closestHour?.timestamp ?? now.toISOString(),
    temperature,
    relativeHumidity:
      typeof cw?.relative_humidity === 'number'
        ? cw.relative_humidity
        : (closestHour?.relativeHumidity ?? null),
    windSpeed:
      typeof cw?.wind_speed_10 === 'number'
        ? cw.wind_speed_10
        : typeof cw?.wind_speed_30 === 'number'
          ? cw.wind_speed_30
          : (closestHour?.windSpeed ?? null),
    windDirection: typeof cw?.wind_direction_10 === 'number' ? cw.wind_direction_10 : null,
    cloudCover:
      typeof cw?.cloud_cover === 'number' ? cw.cloud_cover : (closestHour?.cloudCover ?? null),
    precipitation:
      typeof cw?.precipitation_60 === 'number'
        ? cw.precipitation_60
        : typeof cw?.precipitation_10 === 'number'
          ? cw.precipitation_10
          : (closestHour?.precipitation ?? null),
    condition: cw?.condition ?? closestHour?.condition ?? null,
    icon: normalizeBrightSkyIcon(cw?.icon ?? closestHour?.icon),
    stationName,
  };

  const alerts: WeatherAlert[] = (alertsJson?.alerts ?? []).map((a, idx) => ({
    id: String(a.id ?? idx),
    event: a.event_de ?? a.event_en ?? 'Wetterwarnung',
    headline: a.headline_de ?? a.headline_en ?? 'Amtliche DWD-Warnung',
    description: a.description_de ?? a.description_en ?? '',
    instruction: a.instruction_de ?? null,
    severity: normalizeSeverity(a.severity),
    effective: a.effective ?? null,
    expires: a.expires ?? null,
  }));

  const daily = aggregateDailyForecast(hourly);

  return {
    location,
    fetchedAt: now.toISOString(),
    current,
    hourly,
    daily,
    alerts,
  };
}

/** Sucht Orte in Deutschland/DACH per kostenfreier Open-Meteo Geocoding API (ohne API-Key) */
export async function searchLocations(query: string): Promise<WeatherLocation[]> {
  const cleaned = query.trim();
  if (cleaned.length < 2) return [];

  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleaned)}&count=6&language=de&format=json`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('Ortssuche aktuell nicht erreichbar.');
  }
  const data = (await res.json()) as {
    results?: Array<{
      name: string;
      admin1?: string;
      country_code?: string;
      latitude: number;
      longitude: number;
    }>;
  };
  const results = data.results ?? [];
  // Deutsche Orte priorisieren (Bright Sky / DWD deckt Deutschland und Grenzregionen optimal ab)
  return [...results]
    .sort((a, b) => (a.country_code === 'DE' ? -1 : 0) - (b.country_code === 'DE' ? -1 : 0))
    .map((r) => ({
      name: r.name,
      region: r.admin1 ?? r.country_code,
      lat: r.latitude,
      lon: r.longitude,
    }));
}

// Gemeinsamer modulübergreifender Wetter-State (Übersicht, Wetterseite, Himmel-Automatik)
interface SharedWeatherState {
  location: WeatherLocation;
  snapshot: WeatherSnapshot | null;
  loading: boolean;
  error: string | null;
}

const weatherListeners = new Set<() => void>();
let inflightRefresh: Promise<void> | null = null;
let sharedState: SharedWeatherState = {
  location: readStoredLocation(),
  snapshot: readCachedWeather(),
  loading: false,
  error: null,
};

function notifyWeather(): void {
  for (const listener of weatherListeners) {
    listener();
  }
}

async function loadWeather(targetLocation: WeatherLocation, force: boolean): Promise<void> {
  if (!force && isCacheFresh(sharedState.snapshot, targetLocation)) {
    return;
  }
  if (inflightRefresh && !force && isSameLocation(sharedState.location, targetLocation)) {
    return inflightRefresh;
  }

  sharedState = { ...sharedState, location: targetLocation, loading: true, error: null };
  notifyWeather();

  const task = (async () => {
    try {
      const snapshot = await fetchBrightSkyWeather(targetLocation);
      saveCachedWeather(snapshot);
      sharedState = {
        location: targetLocation,
        snapshot,
        loading: false,
        error: null,
      };
    } catch (err) {
      sharedState = {
        ...sharedState,
        loading: false,
        // Browser melden Netzausfälle als englischen TypeError
        error:
          err instanceof Error && !(err instanceof TypeError)
            ? err.message
            : 'Wetterdienst gerade nicht erreichbar.',
      };
    } finally {
      inflightRefresh = null;
      notifyWeather();
    }
  })();

  inflightRefresh = task;
  return task;
}

export interface UseWeatherResult {
  location: WeatherLocation;
  snapshot: WeatherSnapshot | null;
  loading: boolean;
  error: string | null;
  isStale: boolean;
  refresh: (force?: boolean) => Promise<void>;
  setLocation: (next: WeatherLocation) => Promise<void>;
}

export function useWeather(): UseWeatherResult {
  const [state, setState] = useState<SharedWeatherState>(sharedState);

  useEffect(() => {
    const sync = () => setState(sharedState);
    weatherListeners.add(sync);
    // Beim ersten Mount automatisch laden, wenn Cache abgelaufen oder leer
    void loadWeather(sharedState.location, false);
    return () => {
      weatherListeners.delete(sync);
    };
  }, []);

  const refresh = useCallback(async (force = true) => {
    await loadWeather(sharedState.location, force);
  }, []);

  const setLocation = useCallback(async (next: WeatherLocation) => {
    saveStoredLocation(next);
    sharedState = { ...sharedState, location: next, error: null };
    notifyWeather();
    await loadWeather(next, true);
  }, []);

  const isStale = state.snapshot !== null && !isCacheFresh(state.snapshot, state.location);

  return {
    location: state.location,
    snapshot: state.snapshot,
    loading: state.loading,
    error: state.error,
    isStale,
    refresh,
    setLocation,
  };
}
