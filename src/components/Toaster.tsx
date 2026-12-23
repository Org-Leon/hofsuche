import { dismissToast, useToast } from '../core/toast';
import { Icon } from './Icon';

export function Toaster() {
  const toast = useToast();
  return (
    <div className="toaster" role="status" aria-live="polite">
      {toast && (
        <div key={toast.id} className="toast">
          <span className="toast-text">{toast.text}</span>
          {toast.actionLabel && (
            <button
              type="button"
              className="toast-action"
              onClick={() => {
                toast.onAction?.();
                dismissToast();
              }}
            >
              {toast.actionLabel}
            </button>
          )}
          <button type="button" className="toast-close" aria-label="Meldung schließen" onClick={dismissToast}>
            <Icon name="close" size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
