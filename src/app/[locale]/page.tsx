import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getLocale } from 'next-intl/server';
import { env } from '@/config/env';
import { featuredMetrics } from '@/content/metrics';
import { hasCv } from '@/content/profile';
import { projectSlugs, publishedSlugs } from '@/content/projects';
import { Link } from '@/i18n/navigation';
import { alternates } from '@/seo/pages';
import { ContactLinks } from '@/ui/contact-links';
import { MetricList } from '@/ui/metric-list';

const tagKeys = ['first', 'second', 'third'] as const;
const stackKeys = ['mobile', 'ai', 'backend'] as const;

export async function generateMetadata(): Promise<Metadata> {
  return { alternates: alternates(await getLocale(), '') };
}

export default function HomePage() {
  const t = useTranslations();
  const secondary = 'inline-flex min-h-touch items-center rounded-card border border-line px-4';
  return (
    <>
      <h1 className="text-title font-semibold">{t('site.title')}</h1>
      <p className="mt-block max-w-prose">
        {t('home.pitch')} {env.guiaUrl && t('home.tryIt')}
      </p>
      <div className="mt-block flex flex-wrap gap-4">
        {env.guiaUrl && (
          <Link
            href="/projects/guia#demo"
            className="inline-flex min-h-touch items-center rounded-card bg-action px-4 text-on-action"
          >
            {t('home.demo')}
          </Link>
        )}
        {hasCv && (
          <Link href="/cv" className={secondary}>
            {t('cv.title')}
          </Link>
        )}
        <a href="#contact" className={secondary}>
          {t('contact.title')}
        </a>
      </div>

      <h2 className="mt-section text-heading font-semibold">{t('home.projects')}</h2>
      <ul className="mt-block grid gap-4 md:grid-cols-2">
        {projectSlugs.map((slug) => (
          <li key={slug} className="rounded-card bg-surface-raised p-4">
            <h3 className="font-semibold">
              {publishedSlugs.includes(slug) ? (
                <Link href={`/projects/${slug}`} className="underline">
                  {t(`projects.${slug}.name`)}
                </Link>
              ) : (
                t(`projects.${slug}.name`)
              )}
            </h3>
            {!publishedSlugs.includes(slug) && (
              <p className="text-small">{t('home.inDevelopment')}</p>
            )}
            <p className="mt-2">{t(`projects.${slug}.summary`)}</p>
            <ul className="mt-2 flex flex-wrap gap-2 text-small">
              {tagKeys.map((key) => (
                <li key={key} className="rounded-card border border-line px-2">
                  {t(`projects.${slug}.tags.${key}`)}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>

      <h2 className="mt-section text-heading font-semibold">{t('home.stack')}</h2>
      <dl className="mt-block">
        {stackKeys.map((key) => (
          <div key={key} className="mt-2">
            <dt className="font-semibold">{t(`stack.${key}.name`)}</dt>
            <dd>{t(`stack.${key}.items`)}</dd>
          </div>
        ))}
      </dl>

      <h2 className="mt-section text-heading font-semibold">{t('home.metrics')}</h2>
      <MetricList ids={featuredMetrics} />

      <h2 id="contact" className="mt-section text-heading font-semibold">
        {t('contact.title')}
      </h2>
      <ContactLinks />
    </>
  );
}
