import { useSyncExternalStore } from 'react';

/** Kurze Rückmeldung am unteren Rand, optional mit einer Aktion (z. B. „Rückgängig“) */
export interface Toast {
  id: number;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}

let current: Toast | null = null;
let counter = 0;
let timer = 0;
const listeners = new Set<() => void>();

function emit(next: Toast | null): void {
  current = next;
  for (const listener of listeners) listener();
}

export function dismissToast(): void {
  window.clearTimeout(timer);
  emit(null);
}

export function showToast(input: Omit<Toast, 'id'>, durationMs = 6000): void {
  window.clearTimeout(timer);
  counter += 1;
  emit({ ...input, id: counter });
  timer = window.setTimeout(() => emit(null), durationMs);
}

export function useToast(): Toast | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
  );
}
