import type { Locale } from '@/i18n/routing';

interface Profile {
  github: string;
  email?: string;
  linkedin?: string;
  // Rutas dentro de `public/`.
  cv: Partial<Record<Locale, string>>;
}

// Lo que falta no se muestra.
export const profile: Profile = {
  github: 'https://github.com/imaalvrz',
  cv: {},
};

export const hasCv = Object.keys(profile.cv).length > 0;
