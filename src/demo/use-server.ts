'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { fetchHealth } from '@/api/health';
import { env } from '@/config/env';
import { createServerGate, type GateState, type ServerGate } from './server-gate';
import { createServerMonitor, type ServerState } from './server-monitor';
import { createServerWatch } from './server-watch';

const { apiUrl } = env;

// Uno por pestaña: lo que se sabe del servidor vale para todas las páginas.
const monitor = createServerMonitor((signal) =>
  apiUrl ? fetchHealth(apiUrl, signal) : Promise.reject(new Error('Falta la URL de la API')),
);
const { watch } = createServerWatch(monitor, {
  isVisible: () => !document.hidden,
  isOnline: () => navigator.onLine,
  listen(onChange) {
    document.addEventListener('visibilitychange', onChange);
    window.addEventListener('online', onChange);
    window.addEventListener('offline', onChange);
    return () => {
      document.removeEventListener('visibilitychange', onChange);
      window.removeEventListener('online', onChange);
      window.removeEventListener('offline', onChange);
    };
  },
});

export function useServerState(): ServerState {
  useEffect(() => watch(), []);
  return useSyncExternalStore(monitor.subscribe, monitor.getState, () => 'unknown');
}

interface Gate extends Pick<ServerGate, 'start' | 'enter'> {
  state: GateState;
  // Con la demo ya abierta: vuelve a pasar por la compuerta, porque el servidor pudo dormirse.
  restart: () => void;
}

export function useServerGate(): Gate {
  const [gate] = useState(() => createServerGate(monitor));
  const state = useSyncExternalStore(gate.subscribe, gate.getState, () => 'idle' as const);

  useEffect(() => {
    const unwatch = watch(() => ['preparing', 'waking', 'offline'].includes(gate.getState()));
    return () => {
      gate.reset();
      unwatch();
    };
  }, [gate]);

  const restart = () => {
    gate.reset();
    gate.start();
  };
  return { state, start: gate.start, enter: gate.enter, restart };
}
