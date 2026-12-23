import { useSyncExternalStore } from 'react';

/** Zustand des „Abladen“-Fensters, damit es von überall geöffnet werden kann */
export interface CaptureRequest {
  /** Vorbelegter Text, z. B. von einem Kühlschrank-Zettel */
  text: string;
  /** Zettel, der nach dem Einsortieren vom Kühlschrank verschwindet */
  noteId?: string;
}

let request: CaptureRequest | null = null;
const listeners = new Set<() => void>();

function emit(next: CaptureRequest | null): void {
  request = next;
  for (const listener of listeners) listener();
}

export function openCapture(input: CaptureRequest = { text: '' }): void {
  emit(input);
}

export function closeCapture(): void {
  emit(null);
}

export function useCaptureRequest(): CaptureRequest | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => request,
  );
}
