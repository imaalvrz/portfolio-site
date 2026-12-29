import { describe, expect, it } from 'vitest';
import { assertDeployable, EnvSchema } from './env';
import { contentSecurityPolicy } from './security-headers';

describe('EnvSchema', () => {
  it('toma una variable vacía como ausente y saca la barra final', () => {
    expect(EnvSchema.parse({ guiaUrl: '', apiUrl: 'https://api.test/' })).toEqual({
      guiaUrl: undefined,
      apiUrl: 'https://api.test',
    });
  });

  it('rechaza una URL que no es http', () => {
    expect(EnvSchema.safeParse({ apiUrl: 'javascript:alert(1)' }).success).toBe(false);
  });
});

describe('assertDeployable', () => {
  it('no deja publicar sin la URL del sitio o la de la API', () => {
    const siteUrl = 'https://sitio.test';
    const apiUrl = 'https://api.test';
    expect(() => assertDeployable({ apiUrl })).toThrow('NEXT_PUBLIC_SITE_URL');
    expect(() => assertDeployable({ siteUrl })).toThrow('NEXT_PUBLIC_API_URL');
    expect(() => assertDeployable({ siteUrl, apiUrl })).not.toThrow();
  });
});

describe('contentSecurityPolicy', () => {
  it('permite solo los marcos de las apps configuradas y las conexiones a la API', () => {
    const csp = contentSecurityPolicy(
      { apiUrl: 'https://api.test', guiaUrl: 'https://guia.test/es' },
      false,
    );
    expect(csp).toContain('frame-src https://challenges.cloudflare.com https://guia.test;');
    expect(csp).toContain("connect-src 'self' https://api.test;");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain('unsafe-eval');
  });
});
