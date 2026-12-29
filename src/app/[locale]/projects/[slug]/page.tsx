import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import type { ComponentType } from 'react';
import { isProjectSlug, projectSlugs } from '@/content/projects';

interface Props {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return projectSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isProjectSlug(slug)) return {};
  const t = await getTranslations(`projects.${slug}`);
  return { title: t('name'), description: t('summary') };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  if (!isProjectSlug(slug)) notFound();
  const t = await getTranslations(`projects.${slug}`);
  const { default: CaseStudy } = (await import(`@/content/${slug}/${await getLocale()}.mdx`)) as {
    default: ComponentType;
  };
  return (
    <article className="max-w-prose">
      <h1 className="text-title font-semibold">{t('name')}</h1>
      <p className="mt-block">{t('summary')}</p>
      <CaseStudy />
    </article>
  );
}
