import { useState } from 'react';
import type { FormEvent } from 'react';
import { Disclosure } from '../../components/Disclosure';
import { PushableButton } from '../../components/PushableButton';
import { db } from '../../core/db';
import { DEFAULT_CRITERIA, normalizeCriteria, parseGermanNumber, SCORE_LABEL } from '../../core/homes';
import { showToast } from '../../core/toast';
import { SCORE_PARTS } from '../../core/types';
import type { HomeCriteria } from '../../core/types';
import { euro } from './homeText';

const LIMITS = [
  { key: 'budget', label: 'Budget mit Sanierung (€)' },
  { key: 'minPlot', label: 'Grundstück ab (m²)' },
  { key: 'minLivingSpace', label: 'Wohnfläche ab (m²)' },
  { key: 'maxDrive', label: 'Fahrzeit höchstens (Min.)' },
] as const;
const WEIGHT_LABELS = ['Egal', 'Etwas', 'Wichtig', 'Sehr'];

/** Gemeinsame Kriterien: gelten sofort für Stapel, Prozentzahl und Reihenfolge */
export function CriteriaForm({ criteria }: { criteria: HomeCriteria }) {
  const [weights, setWeights] = useState(criteria.weights);

  async function save(next: HomeCriteria, text: string) {
    const now = new Date().toISOString();
    await db.put('homeCriteria', { ...next, createdAt: criteria.createdAt || now, updatedAt: now });
    showToast({ text });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const limits = Object.fromEntries(LIMITS.map(({ key }) => [key, parseGermanNumber(String(form.get(key) ?? ''))]));
    void save(normalizeCriteria({ ...criteria, ...limits, weights }), 'Kriterien gespeichert, Stapel neu sortiert.');
  }

  return (
    <Disclosure title="Unsere Kriterien" meta={`bis ${euro(criteria.budget)}`} tone={3} id="home-criteria">
      <form className="stack-md" onSubmit={handleSubmit}>
        <div className="form-grid">
          {LIMITS.map(({ key, label }) => (
            <div key={key} className="field">
              <label htmlFor={`criteria-${key}`}>{label}</label>
              <input id={`criteria-${key}`} name={key} className="input mono" inputMode="numeric" defaultValue={criteria[key].toLocaleString('de-DE')} required />
            </div>
          ))}
        </div>
        <fieldset className="criteria-weights">
          <legend>Wie wichtig?</legend>
          {SCORE_PARTS.map((part) => (
            <label key={part} htmlFor={`weight-${part}`}>
              <span>{SCORE_LABEL[part]}</span>
              <input
                id={`weight-${part}`}
                type="range"
                min={0}
                max={3}
                step={1}
                value={weights[part]}
                aria-valuetext={WEIGHT_LABELS[weights[part]]}
                onChange={(event) => setWeights({ ...weights, [part]: Number(event.target.value) })}
              />
              <span className="criteria-value">{WEIGHT_LABELS[weights[part]]}</span>
            </label>
          ))}
        </fieldset>
        <div className="toolbar">
          <PushableButton type="submit" id="btn-criteria-save" size="sm">Speichern</PushableButton>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => void save(DEFAULT_CRITERIA, 'Startwerte wiederhergestellt.')}>Zurücksetzen</button>
        </div>
      </form>
    </Disclosure>
  );
}
