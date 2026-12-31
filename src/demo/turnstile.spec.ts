import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CHALLENGE_TIMEOUT_MS,
  createTurnstileLoader,
  INTERACTIVE_TIMEOUT_MS,
  solveChallenge,
  type Turnstile,
  type TurnstileOptions,
} from './turnstile';

const container = {} as HTMLElement;

function setup() {
  let options!: TurnstileOptions;
  const turnstile = {
    render: vi.fn((_container: HTMLElement, next: TurnstileOptions) => {
      options = next;
      return 'widget';
    }),
    remove: vi.fn(),
  } satisfies Turnstile;
  const solving = solveChallenge(turnstile, container, 'clave');
  const outcome = solving.catch((error: unknown) => (error as { reason: string }).reason);
  return { turnstile, outcome, options };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('solveChallenge', () => {
  it('devuelve el token y saca el widget', async () => {
    const { turnstile, outcome, options } = setup();
    options.callback('token');
    await expect(outcome).resolves.toBe('token');
    expect(turnstile.remove).toHaveBeenCalledWith('widget');
  });

  it.each([
    ['error-callback', 'challenge'],
    ['expired-callback', 'expired'],
    ['timeout-callback', 'expired'],
    ['unsupported-callback', 'unsupported'],
  ] as const)('%s → %s', async (callback, reason) => {
    const { turnstile, outcome, options } = setup();
    options[callback]('300010');
    await expect(outcome).resolves.toBe(reason);
    expect(turnstile.remove).toHaveBeenCalled();
  });

  it('si Cloudflare no contesta, termina igual', async () => {
    const { outcome } = setup();
    await vi.advanceTimersByTimeAsync(CHALLENGE_TIMEOUT_MS);
    await expect(outcome).resolves.toBe('timeout');
  });

  it('con interacción da más tiempo', async () => {
    const { outcome, options } = setup();
    options['before-interactive-callback']();
    await vi.advanceTimersByTimeAsync(INTERACTIVE_TIMEOUT_MS - 1);
    options.callback('token');
    await expect(outcome).resolves.toBe('token');
  });
});

it('carga el script una sola vez, y tras una falla lo vuelve a intentar', async () => {
  const turnstile = {} as Turnstile;
  const load = vi.fn().mockRejectedValueOnce(new Error('red')).mockResolvedValue(turnstile);
  const get = createTurnstileLoader(load);
  await expect(get()).rejects.toMatchObject({ reason: 'script' });
  await expect(Promise.all([get(), get()])).resolves.toEqual([turnstile, turnstile]);
  expect(load).toHaveBeenCalledTimes(2);
});
