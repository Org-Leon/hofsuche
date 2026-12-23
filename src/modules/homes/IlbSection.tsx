import { Icon } from '../../components/Icon';
import { checkIlb, ILB_LINKS } from '../../core/ilb';
import type { IlbAnswer } from '../../core/ilb';
import type { HomeFacts } from '../../core/types';

const RESULT = { possible: 'Könnte passen', open: 'Noch offen', unlikely: 'Eher nicht' } as const;
const ANSWER: Record<IlbAnswer, { icon: 'checkSquare' | 'close' | 'note'; text: string }> = {
  yes: { icon: 'checkSquare', text: 'passt' },
  no: { icon: 'close', text: 'passt nicht' },
  open: { icon: 'note', text: 'offen' },
};

/** Förderung der ILB: was schon passt, was offen ist und wo man es sicher erfährt */
export function IlbSection({ facts }: { facts: HomeFacts }) {
  const check = checkIlb(facts);
  if (!check) {
    return facts.postcode ? null : (
      <section className="stack-sm" aria-label="ILB-Förderung">
        <h3>ILB-Förderung</h3>
        <p className="muted">Postleitzahl fehlt. Die Förderung gibt es nur in Brandenburg.</p>
      </section>
    );
  }
  return (
    <section className="stack-sm" aria-label="ILB-Förderung">
      <h3>ILB-Förderung <span className={`badge home-ilb is-${check.result}`}>{RESULT[check.result]}</span></h3>
      <ul className="home-ilb-rows">
        {check.rows.map((row) => (
          <li key={row.label} className={`is-${row.answer}`}>
            <Icon name={ANSWER[row.answer].icon} size={17} />
            <span><strong>{row.label}</strong> <span className="sr-only">{ANSWER[row.answer].text}:</span> {row.text}</span>
          </li>
        ))}
      </ul>
      <p>
        Möglich sind <span className="mono">10.000 €</span> Zuschuss und bis zu <span className="mono">230.000 €</span> zinsfreies
        Darlehen, beim Kauf mit Modernisierung weitere <span className="mono">20.000 €</span> Darlehen. Es gelten Einkommensgrenzen
        und eine Eigenleistung von mindestens <span className="mono">15 %</span>.
      </p>
      <p className="gift-warning" role="note">Vor der Zusage nichts beginnen. Fragt die ILB, bevor ihr einen Kaufvertrag unterschreibt.</p>
      <div className="toolbar">
        {ILB_LINKS.map((link) => (
          <a key={link.url} className="btn btn-sm" href={link.url} target="_blank" rel="noreferrer noopener">{link.label}</a>
        ))}
      </div>
      <p className="muted">Eigene Einschätzung, Stand der Gebietsliste <span className="mono">30.06.2026</span></p>
    </section>
  );
}
