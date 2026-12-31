import { ACCESS_TOKEN_TTL_SECONDS, type SandboxEntryResponse } from '@/api/contracts';
import { ApiError } from '@/api/post';
import { TurnstileError } from '../turnstile';

// El token de demo dura 30 minutos: se deja uno de margen.
export const TOKEN_USABLE_MS = 29 * 60_000;
const BUSY_RETRIES = 3;
const BUSY_WAIT_SECONDS = 5;

export type EntryFailure =
  | { kind: 'full' | 'rate-limited'; retryAfterSeconds?: number }
  | { kind: 'busy' | 'verification' | 'unsupported' | 'unavailable' };

export type EntryResult =
  | {
      status: 'ready';
      response: SandboxEntryResponse;
      // Cuándo vence el sandbox, en el reloj del visitante.
      endsAt: number;
      // El sandbox no es el de la entrada anterior.
      restarted: boolean;
    }
  | { status: 'failed'; failure: EntryFailure };

interface Deps {
  // Resuelve Turnstile y devuelve el token de demo.
  requestSession: () => Promise<string>;
  requestSandbox: (token: string) => Promise<SandboxEntryResponse>;
}

export interface Entry {
  enter: () => Promise<EntryResult>;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function toFailure(error: unknown): EntryFailure {
  if (error instanceof TurnstileError) {
    return { kind: error.reason === 'unsupported' ? 'unsupported' : 'verification' };
  }
  if (!(error instanceof ApiError)) return { kind: 'unavailable' };
  const { failure } = error;
  switch (failure.kind) {
    case 'sandbox-full':
      return { kind: 'full', retryAfterSeconds: failure.retryAfterSeconds };
    case 'rate-limited':
      return { kind: 'rate-limited', retryAfterSeconds: failure.retryAfterSeconds };
    case 'sandbox-busy':
      return { kind: 'busy' };
    default:
      return { kind: 'unavailable' };
  }
}

// Lo que le queda al sandbox, con dos fechas del servidor: el reloj del visitante puede estar mal.
// Vale porque el token de demo vence mucho antes que el sandbox: el acceso dura siempre 10 minutos.
function remainingMs({ expiresAt, sessions }: SandboxEntryResponse): number {
  const { accessExpiresAt } = sessions[0]!.tokens;
  return Date.parse(expiresAt) - Date.parse(accessExpiresAt) + ACCESS_TOKEN_TTL_SECONDS * 1_000;
}

// Una por pestaña. El token vive solo en esta memoria.
export function createEntry({ requestSession, requestSandbox }: Deps): Entry {
  let demo: { token: string; usableUntil: number } | undefined;
  // El token de la última entrada que salió bien.
  let enteredWith: string | undefined;
  let last: Promise<unknown> = Promise.resolve();

  async function getToken(): Promise<string> {
    if (demo && Date.now() < demo.usableUntil) return demo.token;
    demo = undefined;
    const usableUntil = Date.now() + TOKEN_USABLE_MS;
    demo = { token: await requestSession(), usableUntil };
    return demo.token;
  }

  async function run(): Promise<EntryResult> {
    let renewed = false;
    let busy = 0;
    for (;;) {
      try {
        const token = await getToken();
        const askedAt = Date.now();
        const response = await requestSandbox(token);
        const restarted = enteredWith !== undefined && enteredWith !== token;
        enteredWith = token;
        return { status: 'ready', response, endsAt: askedAt + remainingMs(response), restarted };
      } catch (error) {
        const failure = error instanceof ApiError ? error.failure : undefined;
        if (failure?.kind === 'unauthorized') {
          demo = undefined;
          if (!renewed) {
            renewed = true;
            continue;
          }
        }
        if (failure?.kind === 'sandbox-busy' && busy < BUSY_RETRIES) {
          busy += 1;
          await wait(Math.max(failure.retryAfterSeconds ?? BUSY_WAIT_SECONDS, 1) * 1_000);
          continue;
        }
        return { status: 'failed', failure: toFailure(error) };
      }
    }
  }

  return {
    // Cada entrada anula las sesiones de la anterior: dos en vuelo dejarían marcos con sesiones
    // muertas. `run` nunca rechaza.
    enter() {
      const result = last.then(run);
      // Sin la respuesta: guardarla dejaría los refresh en memoria.
      last = result.then(() => undefined);
      return result;
    },
  };
}
