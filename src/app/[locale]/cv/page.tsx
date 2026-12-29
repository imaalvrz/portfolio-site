import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import { hasCv, profile } from '@/content/profile';
import { routing } from '@/i18n/routing';
import { alternates } from '@/seo/pages';

export async function generateMetadata(): Promise<Metadata> {
  if (!hasCv) return {};
  const t = await getTranslations('cv');
  return { title: t('title'), alternates: alternates(await getLocale(), '/cv') };
}

export default function CvPage() {
  const t = useTranslations('cv');
  if (!hasCv) notFound();
  return (
    <>
      <h1 className="text-title font-semibold">{t('title')}</h1>
      <ul className="mt-block">
        {routing.locales.map((locale) => {
          const file = profile.cv[locale];
          return (
            file && (
              <li key={locale}>
                <a
                  href={file}
                  hrefLang={locale}
                  className="inline-flex min-h-touch items-center underline"
                >
                  {t(`download.${locale}`)}
                </a>
              </li>
            )
          );
        })}
      </ul>
    </>
  );
}
