import { defineRouting } from 'next-intl/routing';

// El idioma va siempre en la URL. En `/` decide el navegador; si no es español, inglés.
export const routing = defineRouting({
  locales: ['es', 'en'],
  defaultLocale: 'en',
});

export type Locale = (typeof routing.locales)[number];
