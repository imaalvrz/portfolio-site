import { afterEach, expect, it, vi } from 'vitest';
import { fetchHealth } from './health';

afterEach(() => vi.unstubAllGlobals());

it.each([
  ['un 502 de Render despertando', () => new Response('Bad gateway', { status: 502 })],
  ['un 200 que no es de la API', () => Response.json({ hola: 1 })],
  ['un 200 que no es JSON', () => new Response('<html>')],
])('%s no cuenta como despierto', async (_name, respond) => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respond()));
  await expect(fetchHealth('https://api.test', new AbortController().signal)).rejects.toThrow();
});
