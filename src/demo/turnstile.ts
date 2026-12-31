export const SCRIPT_TIMEOUT_MS = 15_000;
export const CHALLENGE_TIMEOUT_MS = 30_000;
// Cuando Cloudflare pide interacción, la persona necesita tiempo para resolverla.
export const INTERACTIVE_TIMEOUT_MS = 120_000;

export interface TurnstileOptions {
  sitekey: string;
  retry: 'never';
  callback: (token: string) => void;
  // Devolver true le avisa a Turnstile que el error está manejado.
  'error-callback': (code: string) => boolean;
  'expired-callback': () => void;
  'timeout-callback': () => void;
  'unsupported-callback': () => void;
  'before-interactive-callback': () => void;
  'after-interactive-callback': () => void;
}

export interface Turnstile {
  render(container: HTMLElement, options: TurnstileOptions): string | undefined;
  remove(widgetId: string): void;
}

export type TurnstileFailure =
  | 'script'
  | 'challenge'
  | 'expired'
  | 'unsupported'
  // Se cumplió el tope propio sin ningún aviso de Cloudflare.
  | 'timeout'
  // Hubo token, pero la API no lo aceptó.
  | 'rejected';

export class TurnstileError extends Error {
  override readonly name = 'TurnstileError';

  constructor(readonly reason: TurnstileFailure) {
    super(`Turnstile: ${reason}`);
  }
}

// Carga el script una sola vez. Si falla, el intento siguiente lo carga de nuevo; si solo se pasó
// del tope, el siguiente espera la misma carga.
export function createTurnstileLoader(load: () => Promise<Turnstile>): () => Promise<Turnstile> {
  let loading: Promise<Turnstile> | undefined;
  return async () => {
    loading ??= load().catch(() => {
      loading = undefined;
      throw new TurnstileError('script');
    });
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new TurnstileError('script')), SCRIPT_TIMEOUT_MS);
    });
    try {
      return await Promise.race([loading, timeout]);
    } finally {
      clearTimeout(timer);
    }
  };
}

// Muestra el desafío y termina siempre: con un token o con un TurnstileError.
export async function solveChallenge(
  turnstile: Turnstile,
  container: HTMLElement,
  sitekey: string,
): Promise<string> {
  let widgetId: string | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await new Promise<string>((resolve, reject) => {
      const fail = (reason: TurnstileFailure) => reject(new TurnstileError(reason));
      const limit = (ms: number) => {
        clearTimeout(timer);
        timer = setTimeout(() => fail('timeout'), ms);
      };
      limit(CHALLENGE_TIMEOUT_MS);
      widgetId = turnstile.render(container, {
        sitekey,
        retry: 'never',
        callback: resolve,
        'error-callback': () => {
          fail('challenge');
          return true;
        },
        'expired-callback': () => fail('expired'),
        'timeout-callback': () => fail('expired'),
        'unsupported-callback': () => fail('unsupported'),
        'before-interactive-callback': () => limit(INTERACTIVE_TIMEOUT_MS),
        'after-interactive-callback': () => limit(CHALLENGE_TIMEOUT_MS),
      });
    });
  } finally {
    clearTimeout(timer);
    if (widgetId !== undefined) turnstile.remove(widgetId);
  }
}
