import { HealthResponseSchema } from './contracts';

// Se cumple solo con una respuesta válida de la API: un 502 de Render despertando es una espera más.
export async function fetchHealth(apiUrl: string, signal: AbortSignal): Promise<void> {
  const response = await fetch(`${apiUrl}/health`, { signal, cache: 'no-store' });
  if (!response.ok) throw new Error(`/health: ${response.status}`);
  HealthResponseSchema.parse(await response.json());
}
