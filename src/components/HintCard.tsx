import type { Hint } from '../core/hints';
import { useHousehold } from '../core/household';
import { PushableButton } from './PushableButton';

interface HintCardProps {
  hint: Hint;
  /** Weitere Hinweise in der Warteschlange */
  more?: number;
}

/** Sprechblase eines Begleiters: ein Hinweis, eine Aktion, „Später“ */
export function HintCard({ hint, more = 0 }: HintCardProps) {
  const { runHint, snoozeHint } = useHousehold();
  return (
    <div className="hint-card" role="note">
      <p>{hint.text}</p>
      <div className="hint-actions">
        <PushableButton size="sm" onClick={() => void runHint(hint)}>
          {hint.actionLabel}
        </PushableButton>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => snoozeHint(hint.id)}>
          Später
        </button>
        {more > 0 && (
          <span className="hint-more mono" aria-label={`${more} weitere Hinweise`}>
            +{more}
          </span>
        )}
      </div>
    </div>
  );
}
