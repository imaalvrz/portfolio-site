import {
  EmbedAppMessageSchema,
  type EmbedSessions,
  type SandboxEntryResponse,
} from '@/api/contracts';
import type { Entry, EntryFailure } from './entry';

export const READY_TIMEOUT_MS = 20_000;
export const GATHER_MS = 1_000;
export const MAX_RECOVERIES = 3;
// Si el sandbox vence con los marcos abiertos, cada app ofrece su propia entrada y se separan.
export const ENDS_BEFORE_MS = 30_000;
// Se mira de a tramos: un solo timer de 2 h no se entera de un cambio de hora ni de una siesta.
export const END_CHECK_MS = 30_000;

// Dos marcos (dueña y técnico) o uno con los dos usuarios.
export type DemoMode = 'two' | 'one';

export type DemoState =
  | { status: 'idle' | 'entering' | 'unopened' }
  // Los marcos existen solo en estos dos. En `recovering` van tapados.
  | { status: 'open'; mode: DemoMode; restarted: boolean }
  | { status: 'recovering'; mode: DemoMode }
  | { status: 'failed'; failure: EntryFailure }
  | { status: 'ended'; reason: 'expired' | 'interrupted' };

export interface FrameWindow {
  postMessage(message: EmbedSessions, targetOrigin: string): void;
}

export interface FrameMessageEvent {
  data: unknown;
  origin: string;
  source: unknown;
}

interface Deps {
  enter: Entry['enter'];
  listen: (handler: (event: FrameMessageEvent) => void) => () => void;
  appOrigin: string;
}

export interface DespachoDemo {
  getState: () => DemoState;
  subscribe: (listener: () => void) => () => void;
  start: (mode: DemoMode) => void;
  attach: (index: number, window: FrameWindow | null) => void;
  // Se llama también al volver a la página: con la pestaña oculta, los timers se atrasan.
  checkEnd: () => void;
  // Cierra todo. También es para el desmontaje.
  reset: () => void;
}

interface Frame {
  window: FrameWindow | null;
  ready: boolean;
  // Las sesiones que esperan el aviso del marco. Se olvidan al mandarlas.
  pending: EmbedSessions | undefined;
}

// Qué sesiones van a cada marco. Los técnicos vienen por nombre: el primero es Lucas.
function split(response: SandboxEntryResponse, mode: DemoMode): EmbedSessions[] | undefined {
  const { expiresAt, sessions } = response;
  const owner = sessions.find(({ user }) => user.role === 'owner');
  const technician = sessions.find(({ user }) => user.role === 'technician');
  if (!owner || !technician) return undefined;
  const groups = mode === 'two' ? [[owner], [technician]] : [[owner, technician]];
  return groups.map((group) => ({ type: 'despacho:sessions', expiresAt, sessions: group }));
}

export function createDespachoDemo({ enter, listen, appOrigin }: Deps): DespachoDemo {
  let state: DemoState = { status: 'idle' };
  let frames: Frame[] = [];
  let recoveries = 0;
  let endsAt = Infinity;
  // Cambia al cerrar: el resultado de una entrada anterior se descarta.
  let run = 0;
  let unlisten: (() => void) | undefined;
  let gathering: ReturnType<typeof setTimeout> | undefined;
  let opening: ReturnType<typeof setTimeout> | undefined;
  let ending: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();

  function setState(next: DemoState): void {
    state = next;
    for (const listener of listeners) listener();
  }

  function close(next: DemoState): void {
    run += 1;
    clearTimeout(gathering);
    clearTimeout(opening);
    clearTimeout(ending);
    unlisten?.();
    unlisten = undefined;
    frames = [];
    endsAt = Infinity;
    setState(next);
  }

  function deliver(frame: Frame): void {
    if (!frame.ready || !frame.pending || !frame.window) return;
    const { pending } = frame;
    frame.pending = undefined;
    frame.window.postMessage(pending, appOrigin);
  }

  function checkEnd(): void {
    clearTimeout(ending);
    if (endsAt === Infinity) return;
    const remaining = endsAt - ENDS_BEFORE_MS - Date.now();
    if (remaining <= 0) return close({ status: 'ended', reason: 'expired' });
    ending = setTimeout(checkEnd, Math.min(remaining, END_CHECK_MS));
  }

  async function requestEntry(mode: DemoMode, isRecovery: boolean): Promise<void> {
    const current = run;
    const result = await enter();
    if (current !== run) return;
    if (result.status === 'failed') return close(result);
    const messages = split(result.response, mode);
    if (!messages) return close({ status: 'failed', failure: { kind: 'unavailable' } });

    endsAt = result.endsAt;
    if (!isRecovery) {
      frames = messages.map(() => ({ window: null, ready: false, pending: undefined }));
      opening = setTimeout(() => {
        if (frames.some(({ ready }) => !ready)) close({ status: 'unopened' });
      }, READY_TIMEOUT_MS);
      // Antes de que existan los marcos: `ready` sale una sola vez por carga.
      unlisten = listen(onMessage);
    }
    frames.forEach((frame, index) => (frame.pending = messages[index]));
    setState({ status: 'open', mode, restarted: isRecovery && result.restarted });
    frames.forEach(deliver);
    checkEnd();
  }

  function recover(): void {
    // En `recovering` ya hay una entrada en camino, y sus sesiones van a todos los marcos.
    if (state.status !== 'open') return;
    if (recoveries === MAX_RECOVERIES) return close({ status: 'ended', reason: 'interrupted' });
    recoveries += 1;
    const { mode } = state;
    // Las que no se mandaron quedan anuladas con la entrada nueva.
    for (const frame of frames) frame.pending = undefined;
    gathering = setTimeout(() => void requestEntry(mode, true), GATHER_MS);
    setState({ status: 'recovering', mode });
  }

  function onMessage({ data, origin, source }: FrameMessageEvent): void {
    if (origin !== appOrigin || !source) return;
    const frame = frames.find(({ window }) => window === source);
    const message = EmbedAppMessageSchema.safeParse(data);
    if (!frame || !message.success) return;
    // Un segundo `ready` es un marco recargado. Sus sesiones pudieron rotar: reenviarlas las revoca.
    if (message.data.type === 'despacho:session-lost' || frame.ready) return recover();
    frame.ready = true;
    deliver(frame);
  }

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    start(mode) {
      if (['entering', 'open', 'recovering'].includes(state.status)) return;
      recoveries = 0;
      setState({ status: 'entering' });
      void requestEntry(mode, false);
    },
    attach(index, window) {
      const frame = frames[index];
      if (!frame) return;
      frame.window = window;
      deliver(frame);
    },
    checkEnd,
    reset: () => close({ status: 'idle' }),
  };
}
