import { useEffect, useRef } from 'react';
import { PersonBadge } from '../../components/PersonBadge';
import { PushableButton } from '../../components/PushableButton';
import { launchFullscreenConfetti } from '../../components/AmbientConfetti';
import { cheer } from '../../core/cheer';
import { homeKind } from '../../core/homes';
import type { RatedHome } from '../../core/homes';
import type { HouseholdMember } from '../../core/types';
import { MATCH_LINES } from './homeText';
import { HomePhoto } from './HomePhoto';

interface MatchOverlayProps {
  rated: RatedHome;
  members: readonly HouseholdMember[];
  onDetails: () => void;
  onClose: () => void;
}

/** „It’s a Match“, nur mit Hof */
export function MatchOverlay({ rated, members, onDetails, onClose }: MatchOverlayProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    launchFullscreenConfetti(dialog);
    cheer();
    return () => dialog.close();
  }, []);
  const { home, facts } = rated;
  return (
    <dialog ref={dialogRef} className="match" aria-labelledby="match-title" onClose={onClose}>
      <h2 id="match-title">Hofzeit!</h2>
      <p>{MATCH_LINES[home.id.length % MATCH_LINES.length]}</p>
      <div className="match-photo"><HomePhoto home={home} eager /></div>
      <div className="match-people">
        {members.map((member) => <PersonBadge key={member.id} member={member} />)}
      </div>
      <strong>{homeKind(home)}{facts.town ? ` in ${facts.town}` : ''}</strong>
      <div className="toolbar">
        <PushableButton id="btn-match-details" onClick={onDetails}>Kennenlernen</PushableButton>
        <button type="button" id="btn-match-close" className="btn" onClick={onClose}>Weiterwischen</button>
      </div>
    </dialog>
  );
}
