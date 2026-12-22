import { useState } from 'react';
import type { FormEvent } from 'react';
import { saveCapture } from '../core/actions';
import { changeDraftKind, parseCapture, parseShoppingList } from '../core/capture';
import type { CaptureContext, CaptureDraft } from '../core/capture';
import { useHousehold } from '../core/household';
import { showToast } from '../core/toast';
import { Icon } from './Icon';
import { PushableButton } from './PushableButton';

interface QuickAddProps {
  id: string;
  kind: 'task' | 'shopping';
  label: string;
  placeholder: string;
  /** Feste Werte, z. B. die Blase oder die gefilterte Person */
  preset?: Partial<Pick<CaptureDraft, 'responsibilityId' | 'memberId'>>;
}

/** Einzeilige Eingabe mit derselben Erkennung wie „Abladen“, aber fest für einen Bereich */
export function QuickAdd({ id, kind, label, placeholder, preset }: QuickAddProps) {
  const { today, members, responsibilities, me } = useHousehold();
  const [text, setText] = useState('');

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const ctx: CaptureContext = { today, members, responsibilities, activeMemberId: me?.id ?? null };
    const drafts =
      kind === 'shopping'
        ? parseShoppingList(text)
        : parseCapture(text, ctx).map((draft) => ({ ...changeDraftKind(draft, 'task', ctx), ...preset }));
    if (drafts.length === 0) return;
    setText('');
    const undo = await saveCapture(drafts);
    showToast({
      text: drafts.length === 1 ? `Notiert: ${drafts[0].title}` : `${drafts.length} Einträge notiert.`,
      actionLabel: 'Rückgängig',
      onAction: () => void undo(),
    });
  }

  return (
    <form className="quick-add" onSubmit={(event) => void handleSubmit(event)}>
      <input
        id={id}
        className="input"
        type="text"
        aria-label={label}
        placeholder={placeholder}
        value={text}
        onChange={(event) => setText(event.target.value)}
        required
      />
      <PushableButton type="submit" aria-label={label}>
        <Icon name="plus" size={18} />
      </PushableButton>
    </form>
  );
}
