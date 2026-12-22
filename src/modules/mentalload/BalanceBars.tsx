import type { HouseholdLoad } from '../../core/bubbles';

/** Zwei Balken nebeneinander: wer denkt daran (Kopf), wer macht es (Hände) */
export function BalanceBars({ load }: { load: HouseholdLoad }) {
  const rows = [
    { label: 'Kopf', values: load.people.map((p) => ({ person: p, percent: p.headPercent })) },
    { label: 'Hände', values: load.people.map((p) => ({ person: p, percent: p.handsPercent })) },
  ];
  return (
    <section className="card balance-bars" aria-label="Verteilung zwischen euch">
      {rows.map((row) => {
        const visible = row.values.filter((v) => v.percent > 0);
        return (
          <div key={row.label} className="balance-row">
            <span className="balance-label">{row.label}</span>
            <div className="balance-track">
              {visible.length === 0 && <span className="balance-empty mono">noch nichts</span>}
              {visible.map(({ person, percent }) => (
                <span
                  key={person.member.id}
                  className={`balance-seg tone-${person.member.tone}`}
                  style={{ flexGrow: percent }}
                >
                  <span className="balance-name">{person.member.name}</span>
                  <span className="mono">{percent} %</span>
                </span>
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
}
