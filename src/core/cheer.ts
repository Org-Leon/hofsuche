/** „Geschafft!“ – wer zuhört, freut sich mit (z. B. die Szenen-Begleiter) */
const listeners = new Set<() => void>();

export function cheer(): void {
  for (const listener of listeners) listener();
}

export function onCheer(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
