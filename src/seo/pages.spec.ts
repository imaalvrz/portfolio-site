import { expect, it } from 'vitest';
import { alternates, pagePaths, siteUrl } from './pages';

it('cada página se declara canónica en su idioma y enlaza al otro', () => {
  expect(alternates('es', '/projects/guia')).toEqual({
    canonical: `${siteUrl}/es/projects/guia`,
    languages: {
      es: `${siteUrl}/es/projects/guia`,
      en: `${siteUrl}/en/projects/guia`,
      'x-default': `${siteUrl}/projects/guia`,
    },
  });
});

it('sin la demo de Despacho ni el CV, sus páginas no se listan', () => {
  expect(pagePaths).toEqual(['', '/projects/guia']);
});
