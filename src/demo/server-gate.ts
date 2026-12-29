import type { ServerMonitor } from './server-monitor';

export const WAKING_AFTER_MS = 20_000;

export type GateState = 'idle' | 'preparing' | 'waking' | 'awake' | 'passed' | 'down' | 'offline';

export interface ServerGate {
  getState: () => GateState;
  subscribe: (listener: () => void) => () => void;
  // El clic en "Probar demo", y también en "Reintentar".
  start: () => void;
  // Desde `awake`: el video no se corta solo.
  enter: () => void;
  // Vuelve a la fachada. También es para el desmontaje.
  reset: () => void;
}

export function createServerGate(monitor: ServerMonitor): ServerGate {
  let state: GateState = 'idle';
  let waking: ReturnType<typeof setTimeout> | undefined;
  let unwatch: (() => void) | undefined;
  const listeners = new Set<() => void>();

  function setState(next: GateState): void {
    if (next === state) return;
    state = next;
    for (const listener of listeners) listener();
  }

  function leave(next: GateState): void {
    clearTimeout(waking);
    unwatch?.();
    unwatch = undefined;
    setState(next);
  }

  function wait(): void {
    clearTimeout(waking);
    waking = setTimeout(() => setState('waking'), WAKING_AFTER_MS);
    setState('preparing');
  }

  function onServer(): void {
    switch (monitor.getState()) {
      case 'ready':
        return leave(state === 'waking' ? 'awake' : 'passed');
      case 'unresponsive':
        return leave('down');
      case 'offline':
        clearTimeout(waking);
        return setState('offline');
      case 'checking':
        // Volvió la red.
        if (state === 'offline') wait();
        return;
      case 'unknown':
        return;
    }
  }

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    start() {
      if (state !== 'idle' && state !== 'down') return;
      if (monitor.isFresh()) return setState('passed');
      unwatch = monitor.subscribe(onServer);
      if (monitor.getState() === 'offline') return setState('offline');
      wait();
      monitor.check();
    },
    enter() {
      if (state === 'awake') setState('passed');
    },
    reset: () => leave('idle'),
  };
}
