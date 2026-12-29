import { ApiError } from '@/api/post';
import { TurnstileError } from '../turnstile';

interface Deps {
  solveTurnstile: () => Promise<string>;
  createSession: (turnstileToken: string) => Promise<{ token: string }>;
}

export function createSessionRequest({ solveTurnstile, createSession }: Deps) {
  return async (): Promise<string> => {
    const turnstileToken = await solveTurnstile();
    try {
      return (await createSession(turnstileToken)).token;
    } catch (error) {
      // Acá un 401 es que la API rechazó el token de Turnstile, no una sesión vencida: repetirlo
      // mostraría un segundo desafío.
      if (error instanceof ApiError && error.failure.kind === 'unauthorized') {
        throw new TurnstileError('rejected');
      }
      throw error;
    }
  };
}
