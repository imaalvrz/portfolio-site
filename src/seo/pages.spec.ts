import { expect, it } from 'vitest';
import { alternates, pagePaths } from './pages';

it('cada página se declara canónica en su idioma y enlaza al otro', () => {
  expect(alternates('es', '/projects/guia')).toEqual({
    canonical: 'http://localhost:3001/es/projects/guia',
    languages: {
      es: 'http://localhost:3001/es/projects/guia',
      en: 'http://localhost:3001/en/projects/guia',
    },
  });
});

it('sin la demo de Despacho ni el CV, sus páginas no se listan', () => {
  expect(pagePaths).toEqual(['', '/projects/guia']);
});
