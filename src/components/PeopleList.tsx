import { useState } from 'react';
import type { FormEvent } from 'react';
import { useAccount } from '../core/account';
import { useHousehold } from '../core/household';
import { addPerson, renamePerson, settleIn } from '../core/moveIn';
import { showToast } from '../core/toast';
import { Icon } from './Icon';
import { PushableButton } from './PushableButton';

/** Alle im Haushalt: antippen, wer man ist, umbenennen, jemanden hinzufügen */
export function PeopleList({ onPicked }: { onPicked?: () => void }) {
  const { members } = useHousehold();
  const { accounts, activeAccount } = useAccount();
  const [editingId, setEditingId] = useState<string | null>(null);
  const known = members.length > 0;
  const people = known ? members : accounts;

  async function pick(name: string) {
    await settleIn(name, people.map((person) => person.name));
    onPicked?.();
  }

  async function handleRename(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get('name') ?? '');
    if (await renamePerson(id, name)) setEditingId(null);
    else showToast({ text: 'Diesen Namen gibt es schon.' });
  }

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = String(new FormData(form).get('name') ?? '').trim();
    if (!name) return;
    const added = await addPerson(name);
    showToast({ text: added ? `${name} wohnt jetzt auch hier.` : `${name} wohnt schon hier.` });
    form.reset();
  }

  return (
    <div className="stack-sm">
      <ul className="people-list">
        {people.map((person) => {
          const isMe = person.name === activeAccount?.name;
          return (
            <li key={person.id}>
              {editingId === person.id ? (
                <form className="people-edit" onSubmit={(event) => void handleRename(event, person.id)}>
                  <input name="name" className="input" aria-label={`Neuer Name für ${person.name}`} defaultValue={person.name} maxLength={30} autoComplete="off" autoFocus required />
                  <PushableButton type="submit" size="sm">Speichern</PushableButton>
                </form>
              ) : (
                <>
                  <button type="button" className={`account-card ${isMe ? 'is-active' : ''}`} aria-pressed={isMe} onClick={() => void pick(person.name)}>
                    <span className={`account-avatar mono tone-${person.tone}`} aria-hidden="true">{person.initials}</span>
                    <strong className="people-name">{person.name}</strong>
                    {isMe ? <span className="badge badge-ok">Du</span> : <span className="people-pick">Das bin ich</span>}
                  </button>
                  {known && (
                    <button type="button" className="btn btn-ghost btn-icon" aria-label={`${person.name} umbenennen`} onClick={() => setEditingId(person.id)}>
                      <Icon name="pencil" size={17} />
                    </button>
                  )}
                </>
              )}
            </li>
          );
        })}
      </ul>
      {known && (
        <form className="people-edit" onSubmit={(event) => void handleAdd(event)}>
          <div className="field">
            <label htmlFor="person-new">Wohnt auch hier</label>
            <input id="person-new" name="name" className="input" placeholder="Name" maxLength={30} autoComplete="off" required />
          </div>
          <PushableButton type="submit" id="btn-person-add">Hinzufügen</PushableButton>
        </form>
      )}
    </div>
  );
}
