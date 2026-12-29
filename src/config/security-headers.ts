import type { Env } from './env';

const TURNSTILE = 'https://challenges.cloudflare.com';

// Sin nonce: obligaría a generar cada página en el servidor. Por eso los scripts en línea, que Next
// necesita en las páginas estáticas, quedan permitidos.
export function contentSecurityPolicy(env: Env, isDev: boolean): string {
  const origins = (...urls: (string | undefined)[]) =>
    urls.filter((url) => url !== undefined).map((url) => new URL(url).origin);
  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    'script-src': ["'self'", "'unsafe-inline'", TURNSTILE, ...(isDev ? ["'unsafe-eval'"] : [])],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:'],
    'connect-src': ["'self'", ...origins(env.apiUrl), ...(isDev ? ['ws:'] : [])],
    'frame-src': [TURNSTILE, ...origins(env.guiaUrl, env.despachoUrl)],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'none'"],
  };
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(' ')}`)
    .join('; ');
}

export function securityHeaders(env: Env, isDev: boolean) {
  return [
    { key: 'Content-Security-Policy', value: contentSecurityPolicy(env, isDev) },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  ];
}
