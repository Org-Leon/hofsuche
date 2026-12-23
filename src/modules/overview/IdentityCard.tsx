import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { PushableButton } from '../../components/PushableButton';
import { buildInitials, useAccount } from '../../core/account';
import { findHousehold, settleIn } from '../../core/moveIn';
import type { HouseholdMember } from '../../core/types';

/** Erste Frage auf einem neuen Gerät. Kennt der Home-Server den Haushalt schon, stehen dessen Personen zur Wahl. */
export function IdentityCard({ members }: { members: readonly HouseholdMember[] }) {
  const { accounts, activeAccount } = useAccount();
  const [naming, setNaming] = useState(false);
  const people = members.length > 0 ? members : accounts;

  useEffect(() => {
    void findHousehold();
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const names = ['me', 'partner'].map((key) => String(form.get(key) ?? '').trim()).filter(Boolean);
    if (names[0]) void settleIn(names[0], names);
  }

  return (
    <section className="card identity-card" aria-labelledby="identity-title">
      <h2 id="identity-title">Wer bist du?</h2>
      {naming && members.length === 0 ? (
        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="identity-me">Ich</label>
            <input id="identity-me" name="me" className="input" maxLength={30} autoComplete="off" required />
          </div>
          <div className="field">
            <label htmlFor="identity-partner">Wohnt auch hier</label>
            <input id="identity-partner" name="partner" className="input" maxLength={30} autoComplete="off" />
          </div>
          <div className="toolbar form-wide">
            <PushableButton type="submit" id="btn-identity-save" size="sm">Einziehen</PushableButton>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setNaming(false)}>Zurück</button>
          </div>
        </form>
      ) : (
        <div className="toolbar">
          {people.map((person) => (
            <button
              key={person.id}
              type="button"
              className="chip person-chip"
              aria-pressed={person.name === activeAccount?.name}
              onClick={() => void settleIn(person.name, people.map((other) => other.name))}
            >
              <span className={`person-chip-dot mono tone-${person.tone}`} aria-hidden="true">
                {buildInitials(person.name)}
              </span>
              {person.name}
            </button>
          ))}
          {members.length === 0 && (
            <button type="button" id="btn-identity-names" className="btn btn-ghost btn-sm" onClick={() => setNaming(true)}>
              Andere Namen
            </button>
          )}
        </div>
      )}
    </section>
  );
}
