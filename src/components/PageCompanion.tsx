import { useState } from 'react';
import { useHousehold } from '../core/household';
import { HintCard } from './HintCard';
import { SceneCompanionSlot } from './SceneCompanionSlot';
import type { CompanionSlotId } from './SceneCompanionSlot';

interface PageCompanionProps {
  slot: CompanionSlotId;
  /** Bereich, dessen Hinweise dieser Begleiter kennt */
  moduleId: string;
}

/** Begleiter im Seitenkopf: winkt mit „!“, wenn er etwas zu sagen hat, und spricht beim Antippen */
export function PageCompanion({ slot, moduleId }: PageCompanionProps) {
  const { hints } = useHousehold();
  const [open, setOpen] = useState(false);
  const own = hints.filter((hint) => hint.moduleId === moduleId);
  const hint = own[0];
  return (
    <>
      <span className="page-companion" onClickCapture={() => setOpen((prev) => !prev)}>
        <SceneCompanionSlot slot={slot} size="md" placement="title" />
        {hint && !open && (
          <span className="page-companion-ping mono">
            <span aria-hidden="true">!</span>
            <span className="sr-only">Hinweis vorhanden</span>
          </span>
        )}
      </span>
      {hint && open && (
        <div className="page-companion-speech">
          <HintCard hint={hint} more={own.length - 1} />
        </div>
      )}
    </>
  );
}
