import { HealthResponseSchema } from './contracts';

// Un arranque en frío midió 29,4 s: menos que esto lo cortaría; más, frena los reintentos.
const ATTEMPT_TIMEOUT_MS = 40_000;

// Se cumple solo con una respuesta válida de la API: un 502 de Render despertando es una espera más.
export async function fetchHealth(apiUrl: string, signal: AbortSignal): Promise<void> {
  const response = await fetch(`${apiUrl}/health`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(ATTEMPT_TIMEOUT_MS)]),
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`/health: ${response.status}`);
  HealthResponseSchema.parse(await response.json());
}
