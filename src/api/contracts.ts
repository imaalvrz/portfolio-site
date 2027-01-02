import { z } from 'zod';

// Copiado de packages/shared del repo de la API, commit de origen: 8a05a8d (health.ts).
const CheckSchema = z.enum(['up', 'down']);

export const HealthResponseSchema = z.object({
  status: z.enum(['ok', 'degraded', 'down']),
  checks: z.object({ postgres: CheckSchema, redis: CheckSchema }),
});

// Los de abajo, copiados de packages/shared con su commit de origen: los campos nuevos de la API se
// ignoran, y solo se valida lo que el sitio usa o reenvía.

// session.ts, 2db2b5c.
export const SessionResponseSchema = z.object({
  token: z.string().min(1),
  scope: z.enum(['demo:web', 'demo:native']),
  expiresAt: z.iso.datetime(),
});

// auth.ts, e7623b3.
export const ACCESS_TOKEN_TTL_SECONDS = 600;
const AuthTokensSchema = z.object({
  accessToken: z.string().min(1),
  accessExpiresAt: z.iso.datetime(),
  refreshToken: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  refreshExpiresAt: z.iso.datetime(),
});

// despacho/entry.ts, fc61ddc; roles de despacho/roles.ts, 38c4d60.
export const SandboxEntryResponseSchema = z.object({
  expiresAt: z.iso.datetime(),
  sessions: z
    .array(
      z.object({
        user: z.object({
          id: z.uuid(),
          name: z.string().min(1),
          role: z.enum(['owner', 'technician']),
        }),
        tokens: AuthTokensSchema,
      }),
    )
    .min(1),
});
export type SandboxEntryResponse = z.infer<typeof SandboxEntryResponseSchema>;

export const SandboxUnavailableErrorSchema = z.object({
  statusCode: z.literal(503),
  message: z.string(),
  error: z.string(),
  code: z.enum(['sandbox-full', 'sandbox-busy']),
});

// despacho/embed.ts, c6c9b91. App → sitio y sitio → app.
export const EmbedAppMessageSchema = z.object({
  type: z.enum(['despacho:ready', 'despacho:session-lost']),
});
export type EmbedSessions = SandboxEntryResponse & { type: 'despacho:sessions' };
