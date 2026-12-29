'use client';

import { useLocale } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';

// Lleva a la misma página en el otro idioma.
export function LanguageLink({ label }: { label: string }) {
  const other = useLocale() === 'es' ? 'en' : 'es';
  return (
    <Link href={usePathname()} locale={other} lang={other} className="underline">
      {label}
    </Link>
  );
}
