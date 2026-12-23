import { useEffect } from 'react';
import { Icon } from './Icon';
import { PeopleList } from './PeopleList';

export function PeopleModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="account-modal-backdrop" role="presentation" onClick={onClose}>
      <div className="card card-framed tone-1 account-modal" role="dialog" aria-modal="true" aria-labelledby="people-title" onClick={(event) => event.stopPropagation()}>
        <div className="card-titlebar">
          <h2 id="people-title">Wer wohnt hier?</h2>
          <button type="button" className="btn btn-ghost btn-sm" aria-label="Schließen" onClick={onClose}>
            <Icon name="close" size={16} />
          </button>
        </div>
        <div className="card-body">
          <PeopleList onPicked={onClose} />
        </div>
      </div>
    </div>
  );
}
