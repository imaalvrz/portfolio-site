'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { fetchHealth } from '@/api/health';
import { env } from '@/config/env';
import { createServerGate, type GateState, type ServerGate } from './server-gate';
import { createServerMonitor, type ServerState } from './server-monitor';

const { apiUrl } = env;

// Uno por pestaña: lo que se sabe del servidor vale para todas las páginas.
const monitor = createServerMonitor((signal) =>
  apiUrl ? fetchHealth(apiUrl, signal) : Promise.reject(new Error('Falta la URL de la API')),
);

export function useServerState(): ServerState {
  return useSyncExternalStore(monitor.subscribe, monitor.getState, () => 'unknown');
}

// Despierta la API mientras se lee la página. Oculta y sin nadie esperando, no hace pedidos.
export function useServerGate(): { state: GateState } & Pick<ServerGate, 'start' | 'enter'> {
  const [gate] = useState(() => createServerGate(monitor));
  const state = useSyncExternalStore(gate.subscribe, gate.getState, () => 'idle' as const);

  useEffect(() => {
    const isWaiting = () => ['preparing', 'waking', 'offline'].includes(gate.getState());
    const onVisibility = () => {
      if (isWaiting()) return;
      if (document.hidden) monitor.stop();
      else if (monitor.getState() === 'unknown') monitor.check();
    };
    const onNetwork = () => monitor.setOnline(navigator.onLine);
    onNetwork();
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onNetwork);
    window.addEventListener('offline', onNetwork);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onNetwork);
      window.removeEventListener('offline', onNetwork);
      gate.reset();
      monitor.stop();
    };
  }, [gate]);

  return { state, start: gate.start, enter: gate.enter };
}
