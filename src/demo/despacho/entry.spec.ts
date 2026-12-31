import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SandboxEntryResponse } from '@/api/contracts';
import { ApiError, type ApiFailure } from '@/api/post';
import { TurnstileError } from '../turnstile';
import { createEntry, TOKEN_USABLE_MS } from './entry';
import { entryResponse } from './fixtures';

const MINUTE = 60_000;
const START = new Date('2026-12-29T12:00:00.000Z');

function setup() {
  let tokens = 0;
  let rounds = 0;
  const requestSession = vi.fn(() => Promise.resolve(`demo-${++tokens}`));
  const requestSandbox = vi.fn<(token: string) => Promise<SandboxEntryResponse>>(() =>
    Promise.resolve(entryResponse(++rounds)),
  );
  return { requestSession, requestSandbox, entry: createEntry({ requestSession, requestSandbox }) };
}
const fail = (failure: ApiFailure) => Promise.reject(new ApiError(failure));
const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);

beforeEach(() => void vi.useFakeTimers({ now: START }));
afterEach(() => void vi.useRealTimers());

describe('entrada', () => {
  it('pide la sesión de demo y con ella el sandbox', async () => {
    const { entry, requestSandbox } = setup();
    const result = await entry.enter();
    expect(requestSandbox).toHaveBeenCalledWith('demo-1');
    expect(result).toMatchObject({ status: 'ready', restarted: false, response: entryResponse(1) });
  });

  it('el final sale de las fechas del servidor, aunque el reloj del visitante esté corrido', async () => {
    vi.setSystemTime('2030-01-01T00:00:00.000Z');
    const { entry } = setup();
    const result = await entry.enter();
    if (result.status !== 'ready') throw new Error('no entró');
    expect(result.endsAt - Date.now()).toBe(120 * MINUTE);
  });

  it('lo que tardan el desafío y la API se descuenta de los plazos', async () => {
    const { entry, requestSession, requestSandbox } = setup();
    const after = <T>(ms: number, value: T) =>
      new Promise<T>((resolve) => setTimeout(() => resolve(value), ms));
    requestSession.mockImplementationOnce(() => after(MINUTE, 'demo-lento'));
    requestSandbox.mockImplementationOnce(() => after(10_000, entryResponse(1)));
    const entering = entry.enter();
    await pass(MINUTE + 10_000);
    const result = await entering;
    if (result.status !== 'ready') throw new Error('no entró');
    expect(result.endsAt).toBe(START.getTime() + 121 * MINUTE);
    vi.setSystemTime(START.getTime() + TOKEN_USABLE_MS);
    await entry.enter();
    expect(requestSession).toHaveBeenCalledTimes(2);
  });

  it('dentro de los 29 minutos reusa el token: es el mismo sandbox', async () => {
    const { entry, requestSession, requestSandbox } = setup();
    await entry.enter();
    await pass(TOKEN_USABLE_MS - 1);
    await expect(entry.enter()).resolves.toMatchObject({ restarted: false });
    expect(requestSession).toHaveBeenCalledTimes(1);
    expect(requestSandbox).toHaveBeenLastCalledWith('demo-1');
  });

  it('después pide otro token y avisa que la demo volvió a empezar', async () => {
    const { entry, requestSandbox } = setup();
    await entry.enter();
    await pass(TOKEN_USABLE_MS);
    await expect(entry.enter()).resolves.toMatchObject({ restarted: true });
    expect(requestSandbox).toHaveBeenLastCalledWith('demo-2');
  });

  it('ante un 401 pide otro token, una sola vez', async () => {
    const { entry, requestSession, requestSandbox } = setup();
    requestSandbox.mockImplementation(() => fail({ kind: 'unauthorized' }));
    await expect(entry.enter()).resolves.toEqual({
      status: 'failed',
      failure: { kind: 'unavailable' },
    });
    expect(requestSession).toHaveBeenCalledTimes(2);
    expect(requestSandbox).toHaveBeenCalledTimes(2);
  });

  it('nunca hay dos pedidos en vuelo: la segunda entrada espera a la primera', async () => {
    const { entry, requestSandbox } = setup();
    let answer: (response: SandboxEntryResponse) => void = () => {};
    requestSandbox.mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
    const first = entry.enter();
    const second = entry.enter();
    await pass(1_000);
    expect(requestSandbox).toHaveBeenCalledTimes(1);
    answer(entryResponse(1));
    await first;
    await expect(second).resolves.toMatchObject({ status: 'ready' });
    expect(requestSandbox).toHaveBeenCalledTimes(2);
  });

  it('una entrada que falla no traba la siguiente', async () => {
    const { entry, requestSession } = setup();
    requestSession.mockRejectedValueOnce(new TurnstileError('challenge'));
    const first = entry.enter();
    const second = entry.enter();
    await expect(first).resolves.toMatchObject({ status: 'failed' });
    await expect(second).resolves.toMatchObject({ status: 'ready' });
  });

  it('ocupada: espera lo que pide la API y reintenta hasta 3 veces', async () => {
    const { entry, requestSandbox } = setup();
    requestSandbox.mockImplementation(() => fail({ kind: 'sandbox-busy', retryAfterSeconds: 5 }));
    const result = entry.enter();
    await pass(4_999);
    expect(requestSandbox).toHaveBeenCalledTimes(1);
    await pass(1);
    expect(requestSandbox).toHaveBeenCalledTimes(2);
    await pass(10_000);
    await expect(result).resolves.toEqual({ status: 'failed', failure: { kind: 'busy' } });
    expect(requestSandbox).toHaveBeenCalledTimes(4);
  });

  it.each<[ApiFailure, object]>([
    [
      { kind: 'sandbox-full', retryAfterSeconds: 600 },
      { kind: 'full', retryAfterSeconds: 600 },
    ],
    [
      { kind: 'rate-limited', retryAfterSeconds: 30 },
      { kind: 'rate-limited', retryAfterSeconds: 30 },
    ],
    [{ kind: 'network' }, { kind: 'unavailable' }],
    [{ kind: 'server' }, { kind: 'unavailable' }],
  ])('%j no se reintenta', async (failure, expected) => {
    const { entry, requestSandbox } = setup();
    requestSandbox.mockImplementation(() => fail(failure));
    await expect(entry.enter()).resolves.toEqual({ status: 'failed', failure: expected });
    expect(requestSandbox).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['challenge', 'verification'],
    ['unsupported', 'unsupported'],
  ] as const)('Turnstile %s → %s', async (reason, kind) => {
    const { entry, requestSession } = setup();
    requestSession.mockRejectedValue(new TurnstileError(reason));
    await expect(entry.enter()).resolves.toEqual({ status: 'failed', failure: { kind } });
  });
});
