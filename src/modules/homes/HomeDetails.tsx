import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Icon } from '../../components/Icon';
import { PushableButton } from '../../components/PushableButton';
import { CONDITION_LABEL, homeBio, homeKind, parseGermanNumber, readHomeText, SCORE_LABEL } from '../../core/homes';
import type { RatedHome } from '../../core/homes';
import { HOME_CONDITIONS, SCORE_PARTS } from '../../core/types';
import type { HomeCondition, HomeFacts, HomeListing } from '../../core/types';
import { euro, factRows } from './homeText';
import { HomePhoto } from './HomePhoto';
import { IlbSection } from './IlbSection';

interface HomeDetailsProps {
  rated: RatedHome;
  year: number;
  onSave: (patch: Partial<HomeListing>) => void;
  onClose: () => void;
}

const NUMBER_FIELDS = [
  { key: 'price', label: 'Kaufpreis (€)' },
  { key: 'livingSpace', label: 'Wohnfläche (m²)' },
  { key: 'plot', label: 'Grundstück (m²)' },
  { key: 'rooms', label: 'Zimmer' },
  { key: 'buildYear', label: 'Baujahr' },
  { key: 'drive', label: 'Fahrzeit (Min.)' },
] as const;
const LEVELS = [
  { key: 'train', label: 'Bahn', options: ['Keine', 'Weit weg', 'Erreichbar', 'Nah dran'] },
  { key: 'quiet', label: 'Lage', options: [null, 'Laut', 'Ruhig', 'Sehr ruhig'] },
  { key: 'outbuildings', label: 'Nebengelass', options: ['Keins', 'Etwas', 'Viel'] },
] as const;

/** Alles über einen Hof: Bilder, Angaben, Kosten, Bewertung, Originaltext und eure Ergänzungen */
export function HomeDetails({ rated, year, onSave, onClose }: HomeDetailsProps) {
  const { home, facts, score } = rated;
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [editing, setEditing] = useState(false);
  const [pasted, setPasted] = useState('');
  const [note, setNote] = useState(home.note ?? '');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next: HomeFacts = { ...home.facts };
    // Nur echte Änderungen speichern, damit spätere Angaben aus dem Inserat weiter ankommen
    for (const { key } of NUMBER_FIELDS) {
      const raw = String(form.get(key) ?? '').trim();
      const value = raw ? parseGermanNumber(raw) : undefined;
      if (value !== facts[key]) next[key] = value;
    }
    for (const { key } of LEVELS) {
      const raw = String(form.get(key) ?? '');
      const value = raw === '' ? undefined : Number(raw);
      if (value !== (facts[key] === undefined ? undefined : Math.round(facts[key]))) next[key] = value;
    }
    const condition = (String(form.get('condition') ?? '') || undefined) as HomeCondition | undefined;
    if (condition !== facts.condition) next.condition = condition;
    const town = String(form.get('town') ?? '').trim() || undefined;
    if (town !== facts.town) next.town = town;
    const postcode = String(form.get('postcode') ?? '').trim() || undefined;
    if (postcode !== facts.postcode) next.postcode = postcode;
    onSave({ facts: next });
    setEditing(false);
  }

  function handlePaste() {
    onSave({ description: `${home.description}\n\n${pasted}`.trim().slice(0, 12_000), facts: { ...readHomeText(pasted), ...home.facts } });
    setPasted('');
  }

  return (
    <dialog ref={dialogRef} className="capture-sheet home-sheet" aria-labelledby="home-sheet-title" onClose={onClose} onClick={(event) => event.target === dialogRef.current && onClose()}>
      <div className="home-sheet-inner">
        <header className="home-sheet-head">
          <div>
            <h2 id="home-sheet-title">{home.title}</h2>
            <p className="muted">{homeKind(home)} · {facts.town ?? home.address ?? 'Ort unbekannt'} · {home.source}</p>
          </div>
          <button type="button" className="btn btn-icon" aria-label="Schließen" onClick={onClose}><Icon name="close" size={18} /></button>
        </header>

        <div className="home-gallery" tabIndex={0} role="group" aria-label="Bilder">
          {(home.images.length ? home.images : ['']).map((image, index) => (
            <div key={image || 'portrait'} className="home-gallery-item"><HomePhoto home={home} index={index} /></div>
          ))}
        </div>

        <ul className="home-bio">{homeBio(rated, year).map((line) => <li key={line}>{line}</li>)}</ul>

        {(score.misses.length > 0 || score.overBudget) && (
          <p className="gift-warning" role="note">{[...score.misses, ...(score.overBudget ? ['Mit Sanierung über eurem Budget'] : [])].join(' · ')}</p>
        )}

        <section className="stack-sm" aria-label="Angaben">
          <dl className="home-facts">
            {factRows(facts).map((row) => (
              <div key={row.key} className={row.value ? '' : 'is-unknown'}>
                <dt>{row.label}</dt>
                <dd className="mono">{row.value ?? 'fehlt'}</dd>
              </div>
            ))}
          </dl>
          {!editing && (
            <button type="button" id="btn-home-edit" className="btn btn-sm" onClick={() => setEditing(true)}>Angaben ergänzen</button>
          )}
        </section>

        {editing && (
          <form className="form-grid home-edit" onSubmit={handleSubmit}>
            {NUMBER_FIELDS.map(({ key, label }) => (
              <div key={key} className="field">
                <label htmlFor={`home-${key}`}>{label}</label>
                <input id={`home-${key}`} name={key} className="input mono" inputMode="decimal" defaultValue={facts[key]?.toLocaleString('de-DE', { useGrouping: key !== 'buildYear' }) ?? ''} />
              </div>
            ))}
            <div className="field">
              <label htmlFor="home-town">Ort</label>
              <input id="home-town" name="town" className="input" defaultValue={facts.town ?? ''} />
            </div>
            <div className="field">
              <label htmlFor="home-postcode">Postleitzahl</label>
              <input id="home-postcode" name="postcode" className="input mono" inputMode="numeric" pattern="\d{5}" maxLength={5} defaultValue={facts.postcode ?? ''} />
            </div>
            <div className="field">
              <label htmlFor="home-condition">Zustand</label>
              <select id="home-condition" name="condition" className="input" defaultValue={facts.condition ?? ''}>
                <option value="">Unbekannt</option>
                {HOME_CONDITIONS.map((value) => <option key={value} value={value}>{CONDITION_LABEL[value]}</option>)}
              </select>
            </div>
            {LEVELS.map(({ key, label, options }) => (
              <div key={key} className="field">
                <label htmlFor={`home-${key}`}>{label}</label>
                <select id={`home-${key}`} name={key} className="input" defaultValue={facts[key] === undefined ? '' : String(Math.round(facts[key]))}>
                  <option value="">Unbekannt</option>
                  {options.map((option, value) => option && <option key={option} value={value}>{option}</option>)}
                </select>
              </div>
            ))}
            <div className="toolbar form-wide">
              <PushableButton type="submit" size="sm">Speichern</PushableButton>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(false)}>Abbrechen</button>
            </div>
          </form>
        )}

        <section className="stack-sm" aria-label="Kosten">
          <h3>Was ihr ungefähr braucht</h3>
          <dl className="home-costs">
            <div><dt>Kaufpreis</dt><dd className="mono">{facts.price ? euro(facts.price) : '?'}</dd></div>
            <div><dt>Sanierung (geschätzt)</dt><dd className="mono">{euro(score.renovation)}</dd></div>
            <div><dt>Steuer, Notar{facts.broker === false ? '' : ', Makler'}</dt><dd className="mono">{facts.price ? euro(score.extras) : '?'}</dd></div>
            <div className="is-total"><dt>Zusammen</dt><dd className="mono">{facts.price ? euro(facts.price + score.renovation + score.extras) : '?'}</dd></div>
          </dl>
        </section>

        <IlbSection facts={facts} />

        <section className="stack-sm" aria-label="Bewertung">
          <h3>Passt zu euch <span className="mono">{score.total === null ? '? %' : `${score.total} %`}</span></h3>
          <ul className="home-parts">
            {SCORE_PARTS.map((part) => {
              const value = score.parts[part];
              return (
                <li key={part}>
                  <span>{SCORE_LABEL[part]}</span>
                  {value === undefined ? <span className="muted">fehlt</span> : (
                    <span className="progress-track" role="img" aria-label={`${Math.round(value * 100)} Prozent`}>
                      <span className="progress-fill" style={{ width: `${Math.round(value * 100)}%` }} />
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {home.description && (
          <details className="home-original">
            <summary>Text aus dem Inserat</summary>
            <p>{home.description}</p>
          </details>
        )}

        <div className="field">
          <label htmlFor="home-paste">Mehr Text aus dem Inserat einfügen</label>
          <textarea id="home-paste" className="input" rows={3} value={pasted} onChange={(e) => setPasted(e.target.value)} />
          {pasted.trim().length > 10 && <PushableButton id="btn-home-paste" size="sm" onClick={handlePaste}>Angaben übernehmen</PushableButton>}
        </div>

        <div className="field">
          <label htmlFor="home-note">Eure Notiz</label>
          <textarea id="home-note" className="input" rows={2} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => note !== (home.note ?? '') && onSave({ note })} />
        </div>

        <a className="btn home-link" href={home.url} target="_blank" rel="noreferrer noopener">
          Bei {home.source} ansehen
          <Icon name="chevronRight" size={16} />
        </a>
      </div>
    </dialog>
  );
}
