import { useState } from 'react';
import { Icon } from '../../components/Icon';
import { checkIlb } from '../../core/ilb';
import { homeBio, homeKind } from '../../core/homes';
import type { RatedHome } from '../../core/homes';
import { euro, factRows, sqm } from './homeText';
import { HomePhoto } from './HomePhoto';

interface HomeCardProps {
  rated: RatedHome;
  /** Namen der anderen, die schon gewischt haben – aber nicht, wie */
  others: string[];
  active: boolean;
  year: number;
  onDetails: () => void;
}

/** Steckbrief eines Hofs: Foto, „Name, Alter“, die wichtigsten Zahlen und was er über sich sagt */
export function HomeCard({ rated, others, active, year, onDetails }: HomeCardProps) {
  const { home, facts, score } = rated;
  const [photo, setPhoto] = useState(0);
  const count = home.images.length;
  const ilbPossible = checkIlb(facts)?.result === 'possible';
  const age = facts.buildYear ? year - facts.buildYear : null;
  const chips = factRows(facts).filter((row) => row.value && ['condition', 'train', 'outbuildings', 'quiet', 'broker'].includes(row.key));

  return (
    <article className="home-card" aria-label={home.title} inert={!active || undefined}>
      <div className="home-card-media">
        <HomePhoto home={home} index={photo} eager={active} />
        {count > 1 && (
          <>
            <div className="home-dots" aria-hidden="true">
              {home.images.map((image, index) => <span key={image} className={index === photo ? 'is-current' : ''} />)}
            </div>
            <button type="button" className="home-tap home-tap-prev" aria-label="Voriges Bild" onClick={() => setPhoto((photo + count - 1) % count)} />
            <button type="button" className="home-tap home-tap-next" aria-label="Nächstes Bild" onClick={() => setPhoto((photo + 1) % count)} />
          </>
        )}
        <span className="retro-lcd home-score" title={score.total === null ? 'Zu wenige Angaben' : 'Passt zu euren Kriterien'}>
          {score.total === null ? '? %' : `${score.total} %`}
        </span>
        {others.length > 0 && <span className="home-seen">{others.join(' & ')} {others.length === 1 ? 'hat' : 'haben'} schon gewischt</span>}
        <div className="home-card-name">
          <h2>{homeKind(home)}{age !== null && <span className="mono">, {age}</span>}</h2>
          <p>{facts.town ?? home.address ?? 'Ort unbekannt'}</p>
        </div>
      </div>
      <div className="home-card-body">
        <dl className="home-numbers">
          <div><dt>Preis</dt><dd className="mono">{facts.price ? euro(facts.price) : '?'}</dd></div>
          <div><dt>Wohnen</dt><dd className="mono">{facts.livingSpace ? sqm(facts.livingSpace) : '?'}</dd></div>
          <div><dt>Land</dt><dd className="mono">{facts.plot ? sqm(facts.plot) : '?'}</dd></div>
        </dl>
        <ul className="home-bio">
          {homeBio(rated, year).slice(0, 2).map((line) => <li key={line}>{line}</li>)}
        </ul>
        <div className="home-chips">
          {ilbPossible && <span className="badge badge-tone-1">ILB möglich</span>}
          {chips.slice(0, ilbPossible ? 2 : 3).map((row) => <span key={row.key} className="badge badge-tone-2">{row.value}</span>)}
          <button type="button" className="btn btn-sm home-more" onClick={onDetails}>
            <Icon name="chevronDown" size={15} />
            Alles sehen
          </button>
        </div>
      </div>
    </article>
  );
}
