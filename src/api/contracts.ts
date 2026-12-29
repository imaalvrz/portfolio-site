import { z } from 'zod';

// Copiado de packages/shared del repo de la API, commit de origen: 8a05a8d (health.ts).
const CheckSchema = z.enum(['up', 'down']);

export const HealthResponseSchema = z.object({
  status: z.enum(['ok', 'degraded', 'down']),
  checks: z.object({ postgres: CheckSchema, redis: CheckSchema }),
});
