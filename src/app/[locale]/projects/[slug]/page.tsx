import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import type { ComponentType } from 'react';
import { isPublished, publishedSlugs } from '@/content/projects';
import { alternates } from '@/seo/pages';

const tldrKeys = ['problem', 'solution', 'proof'] as const;

interface Props {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return publishedSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isPublished(slug)) return {};
  const t = await getTranslations(`projects.${slug}`);
  return {
    title: t('name'),
    description: t('summary'),
    alternates: alternates(await getLocale(), `/projects/${slug}`),
  };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  if (!isPublished(slug)) notFound();
  const t = await getTranslations();
  const { default: CaseStudy } = (await import(`@/content/${slug}/${await getLocale()}.mdx`)) as {
    default: ComponentType;
  };
  return (
    <article className="max-w-prose">
      <h1 className="text-title font-semibold">{t(`projects.${slug}.name`)}</h1>
      <ul className="mt-block">
        {tldrKeys.map((key) => (
          <li key={key} className="mt-2">
            {t(`projects.${slug}.tldr.${key}`)}
          </li>
        ))}
      </ul>
      <h2 id="demo" className="mt-section text-heading font-semibold">
        {t('demo.title')}
      </h2>
      <p className="mt-block">{t('demo.unavailable')}</p>
      <CaseStudy />
      <h2 className="mt-section text-heading font-semibold">{t('project.links')}</h2>
      <p className="mt-block">{t('project.code')}</p>
    </article>
  );
}
