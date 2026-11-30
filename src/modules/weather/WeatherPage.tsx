import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Icon } from '../../components/Icon';
import { PushableButton } from '../../components/PushableButton';
import { SceneCompanionSlot } from '../../components/SceneCompanionSlot';
import { formatDayMonth, getFirstAdvent, getTotensonntag } from '../../core/holidays';
import { useSkyScene } from '../../core/skyScene';
import {
  formatTemperature,
  formatWeatherCondition,
  formatWindDirection,
  PRESET_LOCATIONS,
  searchLocations,
  useWeather,
} from '../../core/weather';
import type { WeatherLocation } from '../../core/weather';
import { WeatherIcon } from './WeatherIcon';

function formatHourLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(11, 16);
  return `${String(date.getHours()).padStart(2, '0')} Uhr`;
}

function formatTimeShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit' }).format(date);
}

function formatWeekdayShort(isoDate: string, idx: number): string {
  if (idx === 0) return 'Heute';
  if (idx === 1) return 'Morgen';
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  return new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' }).format(
    date,
  );
}

export function WeatherPage() {
  const weather = useWeather();
  const sky = useSkyScene();
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<WeatherLocation[]>([]);
  const [geoBusy, setGeoBusy] = useState(false);

  const snapshot = weather.snapshot;
  const current = snapshot?.current ?? null;
  const todayForecast = snapshot?.daily[0] ?? null;

  // Nächste 24 Stunden ab Abrufzeitpunkt (funktioniert auch stabil mit Offline-Cache)
  const next24Hours = useMemo(() => {
    if (!snapshot) return [];
    const cutoff = new Date(snapshot.fetchedAt).getTime() - 45 * 60 * 1000;
    const upcoming = snapshot.hourly.filter((h) => new Date(h.timestamp).getTime() >= cutoff);
    return (upcoming.length > 0 ? upcoming : snapshot.hourly).slice(0, 24);
  }, [snapshot]);

  // Globales Min/Max über die Mehrtages-Vorschau für die Temperatur-Balken
  const weekRange = useMemo(() => {
    const days = snapshot?.daily ?? [];
    if (days.length === 0) return { min: 0, max: 20 };
    const min = Math.min(...days.map((d) => d.tempMin));
    const max = Math.max(...days.map((d) => d.tempMax));
    return { min, max: max > min ? max : min + 1 };
  }, [snapshot]);

  const [currentYear] = useState(() => new Date().getFullYear());
  const totensonntag = getTotensonntag(currentYear);
  const firstAdvent = getFirstAdvent(currentYear);

  async function handleSearch(event: FormEvent) {
    event.preventDefault();
    const cleaned = query.trim();
    if (cleaned.length < 2) return;
    setSearching(true);
    setSearchError(null);
    try {
      const results = await searchLocations(cleaned);
      setSearchResults(results);
      if (results.length === 0) {
        setSearchError(`Kein Ort für „${cleaned}“ gefunden.`);
      }
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Ortssuche fehlgeschlagen.');
    } finally {
      setSearching(false);
    }
  }

  async function handlePickLocation(loc: WeatherLocation) {
    setSearchResults([]);
    setQuery('');
    setSearchError(null);
    await weather.setLocation(loc);
  }

  function handleGeolocate() {
    if (!navigator.geolocation) {
      setSearchError('Standortermittlung wird von diesem Browser nicht unterstützt.');
      return;
    }
    setGeoBusy(true);
    setSearchError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoBusy(false);
        void weather.setLocation({
          name: 'Mein Standort',
          lat: Number(pos.coords.latitude.toFixed(4)),
          lon: Number(pos.coords.longitude.toFixed(4)),
        });
      },
      () => {
        setGeoBusy(false);
        setSearchError('Standortzugriff abgelehnt oder nicht verfügbar.');
      },
      { timeout: 8000 },
    );
  }

  return (
    <div className="stack-md">
      <header className="page-header">
        <div className="page-title-row">
          <div>
            <div className="page-eyebrow">Bright Sky · DWD</div>
            <h1>Wetter</h1>
          </div>
          <SceneCompanionSlot slot="overviewHeader" size="md" />
        </div>
        <button
          type="button"
          id="btn-refresh-weather"
          className="btn btn-sm"
          disabled={weather.loading}
          onClick={() => void weather.refresh(true)}
        >
          <Icon name="refresh" size={15} />
          {weather.loading ? 'Lädt …' : 'Aktualisieren'}
        </button>
      </header>

      {weather.error && (
        <div className="feedback-banner error" role="status">
          {weather.error}
          {snapshot ? ' — Es werden die zuletzt gespeicherten Daten angezeigt.' : ''}
        </div>
      )}

      {/* Aktuelles Wetter */}
      <section className="card card-framed tone-1" aria-label="Aktuelles Wetter">
        <div className="card-titlebar">
          <h2>
            {weather.location.name}
            {weather.location.region && weather.location.region !== weather.location.name
              ? ` · ${weather.location.region}`
              : ''}
          </h2>
          <span className="mono" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
            {snapshot
              ? `${weather.isStale ? 'Cache · ' : ''}${formatTimeShort(snapshot.fetchedAt)} Uhr`
              : 'Lade …'}
          </span>
        </div>
        <div className="card-body">
          {!current ? (
            <div className="empty-state">
              <h3>{weather.loading ? 'Lade DWD-Wetterdaten …' : 'Noch keine Wetterdaten geladen'}</h3>
            </div>
          ) : (
            <div className="weather-hero">
              <div className="weather-hero-main">
                <WeatherIcon icon={current.icon} size={74} />
                <div>
                  <div className="weather-hero-temp mono">
                    {formatTemperature(current.temperature, 1)}C
                  </div>
                  <div className="weather-hero-cond">
                    {formatWeatherCondition(current.icon, current.condition)}
                    {todayForecast && (
                      <span className="muted mono">
                        {' '}
                        · {formatTemperature(todayForecast.tempMin)} /{' '}
                        {formatTemperature(todayForecast.tempMax)}
                      </span>
                    )}
                  </div>
                  {current.stationName && (
                    <div className="weather-hero-station muted">
                      DWD-Station {current.stationName}
                    </div>
                  )}
                </div>
              </div>

              <div className="weather-metrics">
                <div className="weather-metric">
                  <span className="weather-metric-label">Wind</span>
                  <strong className="mono">
                    {current.windSpeed !== null
                      ? `${Math.round(current.windSpeed)} km/h ${formatWindDirection(current.windDirection)}`.trim()
                      : '–'}
                  </strong>
                </div>
                <div className="weather-metric">
                  <span className="weather-metric-label">Luftfeuchte</span>
                  <strong className="mono">
                    {current.relativeHumidity !== null ? `${Math.round(current.relativeHumidity)} %` : '–'}
                  </strong>
                </div>
                <div className="weather-metric">
                  <span className="weather-metric-label">Regen (1 h)</span>
                  <strong className="mono">
                    {current.precipitation !== null
                      ? `${current.precipitation.toFixed(1).replace('.', ',')} mm`
                      : '0,0 mm'}
                  </strong>
                </div>
                <div className="weather-metric">
                  <span className="weather-metric-label">Bewölkung</span>
                  <strong className="mono">
                    {current.cloudCover !== null ? `${Math.round(current.cloudCover)} %` : '–'}
                  </strong>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Amtliche DWD-Warnungen */}
      {snapshot && snapshot.alerts.length > 0 ? (
        <section className="card card-framed tone-3" aria-label="Amtliche DWD-Wetterwarnungen">
          <div className="card-titlebar">
            <h2>DWD-Warnungen</h2>
            <span className="badge badge-danger mono">{snapshot.alerts.length} aktiv</span>
          </div>
          <div className="card-body stack-sm">
            {snapshot.alerts.map((alert) => (
              <article key={alert.id} className={`weather-alert severity-${alert.severity}`}>
                <div className="row-between">
                  <strong>{alert.headline}</strong>
                  <span className="badge badge-warn">{alert.event}</span>
                </div>
                {alert.description && <p className="weather-alert-desc">{alert.description}</p>}
                {alert.instruction && (
                  <p className="weather-alert-inst">
                    <strong>Hinweis:</strong> {alert.instruction}
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      ) : snapshot ? (
        <div className="weather-alerts-clear" role="status">
          <span className="badge badge-ok">DWD</span>
          <span>Keine amtlichen Wetterwarnungen für {weather.location.name}.</span>
        </div>
      ) : null}

      {/* 24-Stunden-Verlauf */}
      {next24Hours.length > 0 && (
        <section className="card card-framed tone-2" aria-label="24-Stunden-Verlauf">
          <div className="card-titlebar">
            <h2>Nächste 24 Stunden</h2>
            <span className="mono" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
              Stündlich
            </span>
          </div>
          <div className="card-body">
            <div className="weather-hourly-strip">
              {next24Hours.map((hour, idx) => (
                <div key={hour.timestamp} className={`weather-hour-tile ${idx === 0 ? 'is-now' : ''}`}>
                  <span className="weather-hour-time mono">
                    {idx === 0 ? 'Jetzt' : formatHourLabel(hour.timestamp)}
                  </span>
                  <WeatherIcon icon={hour.icon} size={32} />
                  <strong className="weather-hour-temp mono">
                    {formatTemperature(hour.temperature)}
                  </strong>
                  <span className="weather-hour-rain mono">
                    {hour.precipitationProbability !== null
                      ? `${Math.round(hour.precipitationProbability)}%`
                      : hour.precipitation && hour.precipitation > 0
                        ? `${hour.precipitation.toFixed(1).replace('.', ',')} mm`
                        : '0%'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Mehrtages-Vorschau */}
      {snapshot && snapshot.daily.length > 0 && (
        <section className="card card-framed tone-3" aria-label="Mehrtages-Vorschau">
          <div className="card-titlebar">
            <h2>{snapshot.daily.length}-Tage-Vorschau</h2>
            <span className="mono" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
              {formatTemperature(weekRange.min)} bis {formatTemperature(weekRange.max)}
            </span>
          </div>
          <div className="card-body">
            <div className="weather-daily-list">
              {snapshot.daily.map((day, idx) => {
                const span = weekRange.max - weekRange.min;
                const leftPct = ((day.tempMin - weekRange.min) / span) * 100;
                const widthPct = Math.max(8, ((day.tempMax - day.tempMin) / span) * 100);
                return (
                  <div key={day.date} className="weather-day-row">
                    <span className="weather-day-name">{formatWeekdayShort(day.date, idx)}</span>
                    <div className="weather-day-icon-wrap">
                      <WeatherIcon icon={day.icon} size={32} />
                      <span className="weather-day-rain mono">
                        {day.precipitationProbabilityMax !== null
                          ? `${Math.round(day.precipitationProbabilityMax)}%`
                          : day.precipitationSum > 0
                            ? `${day.precipitationSum.toFixed(1).replace('.', ',')} mm`
                            : '–'}
                      </span>
                    </div>
                    <span className="weather-day-min mono">{formatTemperature(day.tempMin)}</span>
                    <div className="weather-range-track" aria-hidden="true">
                      <div
                        className="weather-range-fill"
                        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                      />
                    </div>
                    <span className="weather-day-max mono">{formatTemperature(day.tempMax)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Standort & Himmel-Automatik */}
      <section className="module-grid" aria-label="Standort und Himmel-Automatik">
        <div className="card card-framed tone-2">
          <div className="card-titlebar">
            <h2>Standort</h2>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={geoBusy}
              onClick={handleGeolocate}
            >
              {geoBusy ? 'Suche …' : 'Mein Standort'}
            </button>
          </div>
          <div className="card-body stack-sm">
            <form className="form-inline" onSubmit={(e) => void handleSearch(e)}>
              <div className="field field-grow">
                <label htmlFor="weather-city-search" className="sr-only">
                  Ort suchen
                </label>
                <input
                  id="weather-city-search"
                  className="input"
                  type="search"
                  placeholder="Stadt oder Gemeinde suchen …"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <PushableButton type="submit" disabled={searching}>
                {searching ? 'Sucht …' : 'Suchen'}
              </PushableButton>
            </form>

            {searchError && <div className="feedback-banner error">{searchError}</div>}

            {searchResults.length > 0 && (
              <div className="list-stack">
                {searchResults.map((res) => (
                  <button
                    key={`${res.name}-${res.lat}-${res.lon}`}
                    type="button"
                    className="list-row weather-search-hit"
                    onClick={() => void handlePickLocation(res)}
                  >
                    <strong>{res.name}</strong>
                    <span className="muted">{res.region ?? ''}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="toolbar" role="group" aria-label="Schnellauswahl Städte">
              {PRESET_LOCATIONS.slice(0, 10).map((loc) => {
                const isActive =
                  Math.abs(loc.lat - weather.location.lat) < 0.02 &&
                  Math.abs(loc.lon - weather.location.lon) < 0.02;
                return (
                  <button
                    key={loc.name}
                    type="button"
                    className="chip"
                    aria-pressed={isActive}
                    onClick={() => void handlePickLocation(loc)}
                  >
                    {loc.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="card card-framed tone-1">
          <div className="card-titlebar">
            <h2>Himmel-Automatik</h2>
            <span className="badge badge-tone-1">
              {sky.meta.emoji} {sky.meta.shortLabel}
            </span>
          </div>
          <div className="card-body stack-sm">
            <div className="weather-auto-box">
              <div className="weather-auto-row">
                <span className="muted">Modus</span>
                <strong>{sky.preference === 'auto' ? '✨ Automatisch' : 'Manuell gewählt'}</strong>
              </div>
              <div className="weather-auto-row">
                <span className="muted">Aktiver Auslöser</span>
                <strong>{sky.autoReason}</strong>
              </div>
              <div className="weather-auto-row">
                <span className="muted">Weihnachtszeit {currentYear}</span>
                <strong className="mono">
                  nach {formatDayMonth(totensonntag)} (1. Advent {formatDayMonth(firstAdvent)}) bis 26.12.
                </strong>
              </div>
            </div>

            {sky.preference !== 'auto' && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => sky.setPreference('auto')}
              >
                <Icon name="sparkles" size={15} />
                Wieder auf Automatisch schalten
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
