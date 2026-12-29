import type { Metadata } from 'next';
import { env } from '@/config/env';
import { hasCv } from '@/content/profile';
import { publishedSlugs } from '@/content/projects';
import { routing, type Locale } from '@/i18n/routing';

export const siteUrl = env.siteUrl ?? 'http://localhost:3001';

// Las rutas que existen, sin el idioma. La home es la ruta vacía.
export const pagePaths: readonly string[] = [
  '',
  ...publishedSlugs.map((slug) => `/projects/${slug}`),
  ...(hasCv ? ['/cv'] : []),
];

export function languageUrls(path: string): Record<Locale, string> {
  return Object.fromEntries(
    routing.locales.map((locale) => [locale, `${siteUrl}/${locale}${path}`]),
  ) as Record<Locale, string>;
}

export function alternates(locale: Locale, path: string): NonNullable<Metadata['alternates']> {
  const languages = languageUrls(path);
  // Sin idioma en la URL, decide el navegador.
  return {
    canonical: languages[locale],
    languages: { ...languages, 'x-default': `${siteUrl}${path || '/'}` },
  };
}
