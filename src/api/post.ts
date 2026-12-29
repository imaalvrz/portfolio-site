import type { z } from 'zod';
import { SandboxUnavailableErrorSchema } from './contracts';

export const POST_TIMEOUT_MS = 30_000;

export type ApiFailure =
  | { kind: 'unauthorized' }
  | { kind: 'rate-limited' | 'sandbox-full' | 'sandbox-busy'; retryAfterSeconds?: number }
  // La API respondió otra cosa: un error suyo o una forma que no es la del contrato.
  | { kind: 'server' }
  | { kind: 'network' };

export class ApiError extends Error {
  override readonly name = 'ApiError';

  constructor(readonly failure: ApiFailure) {
    super(`API: ${failure.kind}`);
  }
}

function retryAfter(response: Response): { retryAfterSeconds?: number } {
  const seconds = Number(response.headers.get('Retry-After') ?? NaN);
  return Number.isFinite(seconds) && seconds >= 0 ? { retryAfterSeconds: seconds } : {};
}

async function failureOf(response: Response): Promise<ApiFailure> {
  if (response.status === 401) return { kind: 'unauthorized' };
  if (response.status === 429) return { kind: 'rate-limited', ...retryAfter(response) };
  const body = SandboxUnavailableErrorSchema.safeParse(await response.json().catch(() => null));
  return body.success ? { kind: body.data.code, ...retryAfter(response) } : { kind: 'server' };
}

// Falla siempre con un ApiError. Los tokens van en el encabezado o en el cuerpo, nunca en la URL.
export async function post<T>(
  url: string,
  schema: z.ZodType<T>,
  { token, body }: { token?: string; body?: unknown } = {},
): Promise<T> {
  const headers = new Headers();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (body !== undefined) headers.set('Content-Type', 'application/json');
  const controller = new AbortController();
  // Cubre también la lectura del cuerpo.
  const timer = setTimeout(() => controller.abort(), POST_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
      credentials: 'omit',
      cache: 'no-store',
    });
    if (!response.ok) throw new ApiError(await failureOf(response));
    const parsed = schema.safeParse(await response.json().catch(() => null));
    if (controller.signal.aborted) throw new ApiError({ kind: 'network' });
    if (!parsed.success) throw new ApiError({ kind: 'server' });
    return parsed.data;
  } catch (error) {
    throw error instanceof ApiError ? error : new ApiError({ kind: 'network' });
  } finally {
    clearTimeout(timer);
  }
}
