import { z } from 'zod';

// Vacía equivale a ausente. Sin barra final, para comparar orígenes y armar rutas.
const OptionalUrl = z
  .string()
  .trim()
  .transform((value) => value.replace(/\/+$/, '') || undefined)
  .pipe(z.url({ protocol: /^https?$/ }).optional())
  .optional();

export const EnvSchema = z.object({
  siteUrl: OptionalUrl,
  apiUrl: OptionalUrl,
  guiaUrl: OptionalUrl,
  despachoUrl: OptionalUrl,
  turnstileSiteKey: z
    .string()
    .trim()
    .transform((value) => value || undefined)
    .optional(),
});
export type Env = z.infer<typeof EnvSchema>;

// Next reemplaza cada process.env.NEXT_PUBLIC_* al compilar: hay que nombrarlas enteras.
export const env: Env = EnvSchema.parse({
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
  apiUrl: process.env.NEXT_PUBLIC_API_URL,
  guiaUrl: process.env.NEXT_PUBLIC_GUIA_URL,
  despachoUrl: process.env.NEXT_PUBLIC_DESPACHO_URL,
  turnstileSiteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
});

// Sin estas dos, la publicación saldría con enlaces a localhost y la API bloqueada por la CSP.
export function assertDeployable(env: Env): void {
  if (!env.siteUrl) throw new Error('Falta NEXT_PUBLIC_SITE_URL');
  if (!env.apiUrl) throw new Error('Falta NEXT_PUBLIC_API_URL');
}
