import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { env } from '@/config/env';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import '../globals.css';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('site');
  return {
    metadataBase: new URL(env.siteUrl ?? 'http://localhost:3001'),
    title: { default: t('title'), template: `%s · ${t('name')}` },
    description: t('description'),
  };
}

export default async function LocaleLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const t = await getTranslations('site');
  return (
    <html lang={locale}>
      <body className="font-sans text-body">
        <NextIntlClientProvider messages={null}>
          <header className="mx-auto flex max-w-page items-center justify-between px-4 py-4">
            <Link href="/" className="font-semibold">
              {t('name')}
            </Link>
            <Link href="/" locale={locale === 'es' ? 'en' : 'es'} className="underline">
              {t('otherLanguage')}
            </Link>
          </header>
          <main className="mx-auto max-w-page px-4 pb-section">{children}</main>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
