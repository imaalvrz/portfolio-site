'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { SandboxEntryResponseSchema, SessionResponseSchema } from '@/api/contracts';
import { ApiError, post } from '@/api/post';
import { env } from '@/config/env';
import {
  createTurnstileLoader,
  solveChallenge,
  TurnstileError,
  type Turnstile,
} from '../turnstile';
import { createDespachoDemo, type DemoMode, type DespachoDemo } from './despacho-demo';
import { createEntry } from './entry';

const { apiUrl, turnstileSiteKey } = env;
const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const loadTurnstile = createTurnstileLoader(
  () =>
    new Promise<Turnstile>((resolve, reject) => {
      // En desarrollo, al recargar el módulo el script ya está en la página.
      if (window.turnstile) return resolve(window.turnstile);
      const script = document.createElement('script');
      const fail = () => {
        script.remove();
        reject(new TurnstileError('script'));
      };
      script.src = SCRIPT_URL;
      script.onload = () => (window.turnstile ? resolve(window.turnstile) : fail());
      script.onerror = fail;
      document.head.append(script);
    }),
);

async function requestSession(): Promise<string> {
  if (!turnstileSiteKey) throw new Error('Falta la clave de Turnstile');
  const turnstile = await loadTurnstile();
  // Fuera de React: el desafío queda por encima de los marcos y termina aunque se cambie de página.
  const container = document.createElement('div');
  container.className = 'fixed right-4 bottom-4 z-10';
  document.body.append(container);
  try {
    const turnstileToken = await solveChallenge(turnstile, container, turnstileSiteKey);
    const { token } = await post(`${apiUrl}/core/session`, SessionResponseSchema, {
      body: { turnstileToken },
    });
    return token;
  } catch (error) {
    // Acá un 401 es que la API rechazó el token de Turnstile, no una sesión vencida.
    if (error instanceof ApiError && error.failure.kind === 'unauthorized') {
      throw new TurnstileError('rejected');
    }
    throw error;
  } finally {
    container.remove();
  }
}

// Una por pestaña: volver a la página dentro de los 30 minutos recupera el mismo sandbox.
const entry = createEntry({
  requestSession,
  requestSandbox: (token) =>
    post(`${apiUrl}/despacho/sandbox`, SandboxEntryResponseSchema, { token }),
});

function listen(handler: (event: MessageEvent) => void): () => void {
  window.addEventListener('message', handler);
  return () => window.removeEventListener('message', handler);
}

// Dos marcos si entran lado a lado. Se decide al abrir: cambiarlo después recargaría las apps.
const currentMode = (): DemoMode => (matchMedia('(min-width: 780px)').matches ? 'two' : 'one');

export function useDespachoDemo(url: string) {
  const [demo] = useState<DespachoDemo>(() =>
    createDespachoDemo({ enter: entry.enter, listen, appOrigin: new URL(url).origin }),
  );
  const state = useSyncExternalStore(demo.subscribe, demo.getState, demo.getState);

  // Se monta con el clic en "Probar demo", cuando el servidor ya respondió.
  useEffect(() => {
    demo.start(currentMode());
    document.addEventListener('visibilitychange', demo.checkEnd);
    return () => {
      document.removeEventListener('visibilitychange', demo.checkEnd);
      demo.reset();
    };
  }, [demo]);

  return { state, attach: demo.attach, start: () => demo.start(currentMode()) };
}
