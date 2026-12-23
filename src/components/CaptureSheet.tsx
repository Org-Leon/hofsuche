import { useEffect, useMemo, useRef, useState } from 'react';
import { CAPTURE_TARGET, saveCapture } from '../core/actions';
import { CAPTURE_KINDS, changeDraftKind, parseCapture } from '../core/capture';
import type { CaptureContext, CaptureDraft, CaptureKind } from '../core/capture';
import { closeCapture } from '../core/captureSheet';
import type { CaptureRequest } from '../core/captureSheet';
import { formatCurrency, formatShortDay } from '../core/format';
import { useHousehold } from '../core/household';
import { showToast } from '../core/toast';
import { CAPTURE_EXAMPLES, CAPTURE_KIND_META } from './captureMeta';
import { Icon } from './Icon';
import { PushableButton } from './PushableButton';

interface CaptureSheetProps {
  request: CaptureRequest;
  onNavigate: (moduleId: string) => void;
}

const FREQUENCY_TEXT = { once: '', daily: 'täglich', weekly: 'jede Woche', monthly: 'jeden Monat' } as const;

/** „Abladen“: ein Feld für alles, darunter sofort sichtbar, wohin es geht */
export function CaptureSheet({ request, onNavigate }: CaptureSheetProps) {
  const { today, members, responsibilities, me, memberById } = useHousehold();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [text, setText] = useState(request.text);
  const [corrections, setCorrections] = useState<Record<string, CaptureDraft>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  const ctx: CaptureContext = useMemo(
    () => ({ today, members, responsibilities, activeMemberId: me?.id ?? null }),
    [today, members, responsibilities, me],
  );
  // Korrekturen gelten, solange der Wortlaut derselben Zeile unverändert ist
  const drafts = useMemo(
    () =>
      parseCapture(text, ctx).map((draft) => {
        const corrected = corrections[draft.key];
        return corrected && corrected.raw === draft.raw ? corrected : draft;
      }),
    [text, ctx, corrections],
  );

  const correct = (draft: CaptureDraft) =>
    setCorrections((prev) => ({ ...prev, [draft.key]: draft }));

  async function handleSave() {
    if (drafts.length === 0 || saving) return;
    setSaving(true);
    const undo = await saveCapture(drafts, request.noteId);
    const targets = new Set(drafts.map((d) => CAPTURE_TARGET[d.kind].moduleId));
    closeCapture();
    showToast({
      text:
        drafts.length === 1
          ? `Raus aus dem Kopf: ${drafts[0].title}`
          : `${drafts.length} Dinge raus aus dem Kopf.`,
      actionLabel: 'Rückgängig',
      onAction: () => void undo(),
    });
    // Nur bei eindeutigem Ziel dorthin springen, sonst bleibt man, wo man war
    if (request.noteId === undefined && targets.size === 1 && drafts.length > 1) {
      onNavigate([...targets][0]);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="capture-sheet"
      aria-labelledby="capture-title"
      onCancel={(event) => {
        event.preventDefault();
        closeCapture();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) closeCapture();
      }}
    >
      <div className="capture-inner">
        <div className="capture-head">
          <h2 id="capture-title">{request.noteId ? 'Zettel einsortieren' : 'Was ist im Kopf?'}</h2>
          <button type="button" className="header-icon-btn" aria-label="Schließen" onClick={closeCapture}>
            <Icon name="close" size={17} />
          </button>
        </div>

        <textarea
          id="capture-text"
          className="input capture-text"
          rows={3}
          autoFocus
          aria-label="Gedanken, einer pro Zeile"
          placeholder="Ein Gedanke pro Zeile"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) void handleSave();
          }}
        />

        {drafts.length === 0 ? (
          <div className="toolbar" role="group" aria-label="Beispiele zum Antippen">
            {CAPTURE_EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                className="chip"
                onClick={() => setText((prev) => (prev.trim() ? `${prev.trim()}\n${example}` : example))}
              >
                {example}
              </button>
            ))}
          </div>
        ) : (
          <ul className="capture-drafts" aria-label="Erkannte Einträge">
            {drafts.map((draft) => {
              const meta = CAPTURE_KIND_META[draft.kind];
              const person = draft.memberId ? memberById.get(draft.memberId) : undefined;
              const bubble = responsibilities.find((r) => r.id === draft.responsibilityId);
              const planned = draft.kind === 'task' || draft.kind === 'event';
              return (
                <li key={draft.key} className={`capture-draft tone-${meta.tone}`}>
                  <label className="overlay-select capture-kind">
                    <span className="stat-icon-badge" aria-hidden="true">
                      <Icon name={meta.icon} size={17} />
                    </span>
                    <span className="capture-kind-label">
                      {meta.label}
                      <Icon name="chevronDown" size={13} />
                    </span>
                    <span className="sr-only">Art von „{draft.title}“ ändern</span>
                    <select
                      value={draft.kind}
                      onChange={(event) => correct(changeDraftKind(draft, event.target.value as CaptureKind, ctx))}
                    >
                      {CAPTURE_KINDS.map((kind) => (
                        <option key={kind} value={kind}>
                          {CAPTURE_KIND_META[kind].label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="capture-draft-body">
                    <strong>{draft.title}</strong>
                    <div className="capture-draft-meta">
                      {draft.kind === 'expense' && <span className="badge mono">{formatCurrency(draft.amount)}</span>}
                      {(draft.kind === 'expense' || draft.kind === 'shopping') && (
                        <span className="badge">{draft.category}</span>
                      )}
                      {draft.kind === 'shopping' && draft.quantity && (
                        <span className="badge mono">{draft.quantity}</span>
                      )}
                      {planned && (
                        <label className="overlay-select badge mono capture-date">
                          {draft.date ? formatShortDay(draft.date, today) : 'ohne Tag'}
                          {draft.time && ` · ${draft.time}`}
                          <span className="sr-only">Tag von „{draft.title}“ ändern</span>
                          <input
                            type="date"
                            value={draft.date}
                            onClick={(event) => event.currentTarget.showPicker?.()}
                            onChange={(event) => correct({ ...draft, date: event.target.value || (draft.kind === 'event' ? today : '') })}
                          />
                        </label>
                      )}
                      {draft.kind === 'task' && draft.frequency !== 'once' && (
                        <span className="badge">{FREQUENCY_TEXT[draft.frequency]}</span>
                      )}
                      {planned && !draft.birthday && members.length > 0 && (
                        <label className={`overlay-select badge capture-person tone-${person?.tone ?? 'person-open'}`}>
                          {person?.name ?? (draft.kind === 'event' ? 'Gemeinsam' : 'Offen')}
                          <span className="sr-only">Person für „{draft.title}“ ändern</span>
                          <select
                            value={draft.memberId ?? ''}
                            onChange={(event) => correct({ ...draft, memberId: event.target.value || null })}
                          >
                            <option value="">{draft.kind === 'event' ? 'Gemeinsam' : 'Offen'}</option>
                            {members.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                      {planned && bubble && (
                        <span className="badge capture-bubble">
                          <Icon name="bubbles" size={13} />
                          {bubble.title}
                        </span>
                      )}
                      {draft.kind === 'note' && <span className="badge">am Kühlschrank</span>}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <PushableButton
          id="btn-capture-save"
          fullWidth
          disabled={drafts.length === 0 || saving}
          onClick={() => void handleSave()}
        >
          {drafts.length > 1 ? `${drafts.length} Dinge einsortieren` : 'Einsortieren'}
        </PushableButton>
      </div>
    </dialog>
  );
}
