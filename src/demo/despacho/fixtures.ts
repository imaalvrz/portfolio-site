import type { SandboxEntryResponse } from '@/api/contracts';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

// La respuesta de la API: primero la dueña y después los técnicos por nombre. `round` distingue los
// tokens de cada entrada.
export function entryResponse(round = 1): SandboxEntryResponse {
  const user = (n: number, name: string, role: 'owner' | 'technician') => ({
    user: { id: uuid(n), name, role },
    tokens: {
      accessToken: `acceso-${round}-${n}`,
      accessExpiresAt: '2026-12-29T12:10:00.000Z',
      refreshToken: `${round}${n}`.padEnd(43, 'x'),
      refreshExpiresAt: '2026-12-29T14:00:00.000Z',
    },
  });
  return {
    expiresAt: '2026-12-29T14:00:00.000Z',
    sessions: [
      user(1, 'Marta Quiroga', 'owner'),
      user(2, 'Lucas Ferreyra', 'technician'),
      user(3, 'Sofía Benítez', 'technician'),
    ],
  };
}
