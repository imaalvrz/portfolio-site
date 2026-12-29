import { expect, it, vi } from 'vitest';
import { ApiError } from '@/api/post';
import { createSessionRequest } from './session-request';

const solveTurnstile = () => Promise.resolve('desafío');

it('cambia el token de Turnstile por el de demo', async () => {
  const createSession = vi.fn().mockResolvedValue({ token: 'demo' });
  await expect(createSessionRequest({ solveTurnstile, createSession })()).resolves.toBe('demo');
  expect(createSession).toHaveBeenCalledWith('desafío');
});

it('un 401 es una verificación rechazada, no una sesión vencida', async () => {
  const createSession = vi.fn().mockRejectedValue(new ApiError({ kind: 'unauthorized' }));
  await expect(createSessionRequest({ solveTurnstile, createSession })()).rejects.toMatchObject({
    name: 'TurnstileError',
    reason: 'rejected',
  });
});

it('las demás fallas pasan como son', async () => {
  const error = new ApiError({ kind: 'rate-limited' });
  const createSession = vi.fn().mockRejectedValue(error);
  await expect(createSessionRequest({ solveTurnstile, createSession })()).rejects.toBe(error);
});
