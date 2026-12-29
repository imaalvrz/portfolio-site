export const RETRY_EVERY_MS = 3_000;
export const UNRESPONSIVE_AFTER_MS = 2 * 60_000;
// Render se duerme a los 15 minutos: una respuesta vieja no dice que siga despierto.
export const FRESH_FOR_MS = 60_000;

export type ServerState = 'unknown' | 'checking' | 'ready' | 'unresponsive' | 'offline';

export interface ServerMonitor {
  getState: () => ServerState;
  subscribe: (listener: () => void) => () => void;
  isFresh: () => boolean;
  // Comprueba desde cero y corta la comprobación en curso. Sin red espera a `setOnline`.
  check: () => void;
  // Corta la comprobación en curso, sin perder una respuesta anterior.
  stop: () => void;
  setOnline: (online: boolean) => void;
}

export function createServerMonitor(
  probe: (signal: AbortSignal) => Promise<unknown>,
): ServerMonitor {
  let state: ServerState = 'unknown';
  let respondedAt: number | undefined;
  let cancel: (() => void) | undefined;
  const listeners = new Set<() => void>();

  function setState(next: ServerState): void {
    if (next === state) return;
    state = next;
    for (const listener of listeners) listener();
  }

  function finish(next: ServerState): void {
    cancel?.();
    cancel = undefined;
    setState(next);
  }

  function check(): void {
    if (state === 'offline') return;
    cancel?.();
    const controller = new AbortController();
    const { signal } = controller;
    const deadline = setTimeout(() => finish('unresponsive'), UNRESPONSIVE_AFTER_MS);
    let retry: ReturnType<typeof setTimeout> | undefined;
    cancel = () => {
      clearTimeout(deadline);
      clearTimeout(retry);
      controller.abort();
    };

    async function attempt(): Promise<void> {
      try {
        await probe(signal);
      } catch {
        if (!signal.aborted) retry = setTimeout(() => void attempt(), RETRY_EVERY_MS);
        return;
      }
      if (signal.aborted) return;
      respondedAt = Date.now();
      finish('ready');
    }

    setState('checking');
    void attempt();
  }

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    isFresh: () =>
      state === 'ready' && respondedAt !== undefined && Date.now() - respondedAt < FRESH_FOR_MS,
    check,
    stop() {
      if (state === 'checking') finish('unknown');
    },
    setOnline(online) {
      if (!online) finish('offline');
      else if (state === 'offline') {
        setState('unknown');
        check();
      }
    },
  };
}
