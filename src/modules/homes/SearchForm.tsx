import { useState } from 'react';
import type { FormEvent } from 'react';
import { Disclosure } from '../../components/Disclosure';
import { Icon } from '../../components/Icon';
import { PushableButton } from '../../components/PushableButton';
import { db } from '../../core/db';
import { addWords, normalizeSearch, PORTAL_LABEL, RADIUS_STEPS, REGION_LABEL, SEARCH_LIMITS, searchSummary } from '../../core/homeSearch';
import { parseGermanNumber } from '../../core/homes';
import { showToast } from '../../core/toast';
import { HOME_PORTALS, HOME_REGIONS } from '../../core/types';
import type { HomeCriteria, HomeSearch } from '../../core/types';
import { searchLocations } from '../../core/weather';
import type { WeatherLocation } from '../../core/weather';
import { sqm } from './homeText';
import { SearchStatus } from './SearchStatus';

function toggle<T>(list: readonly T[], entry: T): T[] {
  return list.includes(entry) ? list.filter((other) => other !== entry) : [...list, entry];
}

interface WordFieldProps {
  id: string;
  label: string;
  words: readonly string[];
  max: number;
  onChange: (words: string[]) => void;
}

function WordField({ id, label, words, max, onChange }: WordFieldProps) {
  const [draft, setDraft] = useState('');
  const full = words.length >= max;
  function add() {
    onChange(addWords(words, draft, max));
    setDraft('');
  }
  return (
    <div className="field form-wide">
      <label htmlFor={id}>{label}</label>
      {words.length > 0 && (
        <ul className="search-words">
          {words.map((word) => (
            <li key={word}>
              <button type="button" className="chip" aria-label={`${word} entfernen`} onClick={() => onChange(words.filter((other) => other !== word))}>
                <span>{word}</span> <Icon name="close" size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="search-add">
        <input
          id={id}
          className="input"
          value={draft}
          disabled={full}
          placeholder={full ? `Höchstens ${max}` : 'Wort'}
          enterKeyHint="done"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            add();
          }}
        />
        <button type="button" className="btn" disabled={full || draft.trim().length < 2} onClick={add}>Hinzufügen</button>
      </div>
    </div>
  );
}

function PlaceField({ place, onChange }: { place: HomeSearch['place']; onChange: (place: HomeSearch['place']) => void }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<WeatherLocation[] | null>(null);
  const [failed, setFailed] = useState(false);

  async function find() {
    setFailed(false);
    try {
      setResults(await searchLocations(query));
    } catch {
      setResults(null);
      setFailed(true);
    }
  }

  if (place) {
    return (
      <div className="field form-wide">
        <label htmlFor="search-radius">Umkreis</label>
        <div className="search-add">
          <button type="button" className="chip" aria-label={`Umkreis um ${place.name} entfernen`} onClick={() => onChange(null)}>
            <span>{place.name}</span> <Icon name="close" size={13} />
          </button>
          <select id="search-radius" className="input mono" value={place.km} onChange={(event) => onChange({ ...place, km: Number(event.target.value) })}>
            {RADIUS_STEPS.map((km) => <option key={km} value={km}>{km} km</option>)}
          </select>
        </div>
      </div>
    );
  }
  return (
    <div className="field form-wide">
      <label htmlFor="search-place">Umkreis um einen Ort</label>
      <div className="search-add">
        <input
          id="search-place"
          className="input"
          value={query}
          placeholder="Ganze Region"
          enterKeyHint="search"
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            void find();
          }}
        />
        <button type="button" className="btn" disabled={query.trim().length < 2} onClick={() => void find()}>Suchen</button>
      </div>
      {results && (
        <ul className="search-words" aria-label="Gefundene Orte">
          {results.map((hit) => (
            <li key={`${hit.lat}:${hit.lon}`}>
              <button type="button" className="chip" onClick={() => onChange({ name: hit.name, lat: hit.lat, lon: hit.lon, km: 30 })}>
                {hit.name}{hit.region ? `, ${hit.region}` : ''}
              </button>
            </li>
          ))}
        </ul>
      )}
      {results?.length === 0 && <p className="muted">Kein Ort gefunden.</p>}
      {failed && <p className="feedback-banner error" role="alert">Die Ortssuche ist gerade nicht erreichbar.</p>}
    </div>
  );
}

interface SearchFormProps {
  saved: HomeSearch | null;
  criteria: HomeCriteria;
}

/** Wonach Fredy sucht. Gespeichert wird im Haushalt, der Home-Server gibt es an Fredy weiter. */
export function SearchForm(props: SearchFormProps) {
  const { saved } = props;
  return (
    <Disclosure title="Wonach wir suchen" meta={saved ? searchSummary(normalizeSearch(saved)) : 'einstellen'} tone={1} id="home-search">
      {/* Der Schlüssel lädt neue Werte, ohne die Karte zuzuklappen */}
      <SearchFields key={saved?.updatedAt ?? 'neu'} {...props} />
    </Disclosure>
  );
}

function SearchFields({ saved, criteria }: SearchFormProps) {
  const [form, setForm] = useState(() => normalizeSearch(saved));
  const [price, setPrice] = useState(() => form.maxPrice.toLocaleString('de-DE'));
  const [links, setLinks] = useState(() => form.links.join('\n'));
  const change = (patch: Partial<HomeSearch>) => setForm((prev) => ({ ...prev, ...patch }));
  const nothing = links.trim() === '' && (form.regions.length === 0 || form.portals.length === 0);

  async function store(next: HomeSearch, text: string) {
    const now = new Date().toISOString();
    await db.put('homeSearch', { ...next, createdAt: saved?.createdAt || now, updatedAt: now });
    showToast({ text });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const urls = links.split(/\s+/).filter(Boolean);
    if (urls.some((url) => !/^https?:\/\//i.test(url) || !URL.canParse(url))) {
      showToast({ text: 'Einer der Links ist unvollständig.' });
      return;
    }
    const maxPrice = parseGermanNumber(price);
    if (!maxPrice) {
      showToast({ text: 'Der Preis fehlt.' });
      return;
    }
    void store({ ...form, active: true, maxPrice, links: [...new Set(urls)].slice(0, SEARCH_LIMITS.links) }, 'Suche gespeichert.');
  }

  return (
    <form className="stack-md" onSubmit={handleSubmit}>
      <SearchStatus saved={saved} />

      <fieldset className="search-group">
        <legend>Region</legend>
        <div className="search-words">
          {HOME_REGIONS.map((id) => (
            <button key={id} type="button" className="chip" aria-pressed={form.regions.includes(id)} onClick={() => change({ regions: toggle(form.regions, id) })}>
              {REGION_LABEL[id]}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="form-grid">
        <PlaceField place={form.place} onChange={(place) => change({ place })} />
        <div className="field">
          <label htmlFor="search-price">Kaufpreis bis (€)</label>
          <input id="search-price" className="input mono" inputMode="numeric" value={price} onChange={(event) => setPrice(event.target.value)} required />
        </div>
        <div className="field">
          <span className="search-label">Aus „Unsere Kriterien“</span>
          <span className="search-fixed mono">ab {sqm(criteria.minPlot)} Land, {sqm(criteria.minLivingSpace)} Wohnen</span>
        </div>
      </div>

      <fieldset className="search-group">
        <legend>Portale</legend>
        <div className="search-words">
          {HOME_PORTALS.map((id) => (
            <button key={id} type="button" className="chip" aria-pressed={form.portals.includes(id)} onClick={() => change({ portals: toggle(form.portals, id) })}>
              {PORTAL_LABEL[id]}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="form-grid">
        {form.portals.includes('kleinanzeigen') && (
          <WordField id="search-words" label="Suchwörter für Kleinanzeigen" words={form.words} max={SEARCH_LIMITS.words} onChange={(words) => change({ words })} />
        )}
        <WordField id="search-blocked" label="Nicht zeigen, wenn im Inserat steht" words={form.blocked} max={SEARCH_LIMITS.blocked} onChange={(blocked) => change({ blocked })} />
        <div className="field form-wide">
          <label htmlFor="search-links">Eigene Suchlinks von Portalen, einer je Zeile</label>
          <textarea id="search-links" className="input" rows={2} value={links} placeholder="https://…" onChange={(event) => setLinks(event.target.value)} />
        </div>
      </div>

      <div className="toolbar">
        <PushableButton type="submit" id="btn-search-save" size="sm" disabled={nothing}>
          {saved && !saved.active ? 'Speichern und fortsetzen' : 'Speichern'}
        </PushableButton>
        {saved?.active && (
          <button type="button" id="btn-search-pause" className="btn btn-ghost btn-sm" onClick={() => void store({ ...normalizeSearch(saved), active: false }, 'Suche pausiert.')}>
            Pausieren
          </button>
        )}
      </div>
    </form>
  );
}
