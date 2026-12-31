import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ApiError, post, POST_TIMEOUT_MS } from './post';

const schema = z.object({ ok: z.literal(true) });
const respond = (response: Response) => vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
const failureOf = (promise: Promise<unknown>) =>
  promise.then(
    () => undefined,
    (error: unknown) => (error instanceof ApiError ? error.failure : error),
  );

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('post', () => {
  it('manda el token en Authorization y valida la respuesta', async () => {
    respond(Response.json({ ok: true }));
    await expect(post('https://api.test/x', schema, { token: 'abc' })).resolves.toEqual({
      ok: true,
    });
    const [url, init] = vi.mocked(fetch).mock.calls[0]!;
    expect(url).toBe('https://api.test/x');
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer abc');
    expect(init).toMatchObject({ method: 'POST', credentials: 'omit', cache: 'no-store' });
  });

  it.each([
    [401, {}, {}, { kind: 'unauthorized' }],
    [429, {}, { 'Retry-After': '12' }, { kind: 'rate-limited', retryAfterSeconds: 12 }],
    [429, {}, {}, { kind: 'rate-limited' }],
    [
      503,
      { statusCode: 503, message: 'm', error: 'e', code: 'sandbox-full' },
      { 'Retry-After': '600' },
      { kind: 'sandbox-full', retryAfterSeconds: 600 },
    ],
    [
      503,
      { statusCode: 503, message: 'm', error: 'e', code: 'sandbox-busy' },
      { 'Retry-After': '5' },
      { kind: 'sandbox-busy', retryAfterSeconds: 5 },
    ],
    [503, {}, {}, { kind: 'server' }],
    [500, {}, {}, { kind: 'server' }],
  ])('%i %j → %j', async (status, body, headers, failure) => {
    respond(Response.json(body, { status, headers }));
    await expect(failureOf(post('https://api.test/x', schema))).resolves.toEqual(failure);
  });

  it('una respuesta con otra forma es una falla del servidor, no datos', async () => {
    respond(Response.json({ ok: 'sí' }));
    await expect(failureOf(post('https://api.test/x', schema))).resolves.toEqual({
      kind: 'server',
    });
  });

  it('sin red', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(failureOf(post('https://api.test/x', schema))).resolves.toEqual({
      kind: 'network',
    });
  });

  it('corta un pedido que no termina', async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, { signal }: { signal: AbortSignal }) =>
          new Promise((_, reject) =>
            signal.addEventListener('abort', () => reject(new Error('cortado'))),
          ),
      ),
    );
    const failure = failureOf(post('https://api.test/x', schema));
    await vi.advanceTimersByTimeAsync(POST_TIMEOUT_MS);
    await expect(failure).resolves.toEqual({ kind: 'network' });
  });
});
