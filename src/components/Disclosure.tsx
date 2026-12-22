import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { Icon } from './Icon';

interface DisclosureProps {
  title: string;
  /** Kleine Zusatzangabe in der Titelleiste, z. B. eine Anzahl */
  meta?: ReactNode;
  tone?: 1 | 2 | 3;
  defaultOpen?: boolean;
  id?: string;
  children: ReactNode;
}

/** Aufklappbare Karte: Formulare und Seltenes bleiben erreichbar, ohne den Inhalt zu verdrängen */
export function Disclosure({ title, meta, tone = 1, defaultOpen = false, id, children }: DisclosureProps) {
  const [open, setOpen] = useState(defaultOpen);
  const bodyId = useId();
  return (
    <section className={`card card-framed disclosure tone-${tone} ${open ? 'is-open' : ''}`} id={id}>
      <h2 className="card-titlebar disclosure-head">
        <button
          type="button"
          className="disclosure-toggle"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen((prev) => !prev)}
        >
          <span>{title}</span>
          {meta !== undefined && <span className="disclosure-meta mono">{meta}</span>}
          <Icon name="chevronDown" size={18} />
        </button>
      </h2>
      <div className="card-body" id={bodyId} hidden={!open}>
        {children}
      </div>
    </section>
  );
}
