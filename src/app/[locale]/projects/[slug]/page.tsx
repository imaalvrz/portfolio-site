import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import type { ComponentType } from 'react';
import { env } from '@/config/env';
import { isPublished, publishedSlugs } from '@/content/projects';
import { alternates } from '@/seo/pages';
import { ApiDocsLink } from '@/ui/api-docs-link';
import { DespachoDemo } from '@/ui/despacho-demo';
import { GuiaDemo } from '@/ui/guia-demo';
import { ProjectVideo } from '@/ui/project-video';

const { apiUrl, guiaUrl, despachoUrl, turnstileSiteKey } = env;
const demoUrls = {
  guia: apiUrl && guiaUrl,
  // La entrada de Despacho la hace el sitio, con su propio Turnstile.
  despacho: apiUrl && turnstileSiteKey && despachoUrl,
};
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
  const demoUrl = demoUrls[slug];
  return (
    // Los dos marcos de Despacho necesitan más ancho que el texto.
    <article className="*:max-w-prose">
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
      {demoUrl ? (
        <>
          <div className="max-w-none!">
            {slug === 'guia' ? <GuiaDemo url={demoUrl} /> : <DespachoDemo url={demoUrl} />}
          </div>
          {slug === 'despacho' && <p className="mt-block">{t('demo.despacho.hint')}</p>}
          <p className="mt-block">
            <a href={demoUrl} target="_blank" rel="noopener" className="underline">
              {t('demo.newTab')}
            </a>
          </p>
          <p className="mt-2 text-small text-ink-muted">{t('demo.quota')}</p>
        </>
      ) : (
        <p className="mt-block">{t('demo.unavailable')}</p>
      )}
      <ProjectVideo slug={slug} />
      <CaseStudy />
      <h2 className="mt-section text-heading font-semibold">{t('project.links')}</h2>
      {apiUrl && <ApiDocsLink apiUrl={apiUrl} />}
      <p className="mt-block">{t('project.code')}</p>
    </article>
  );
}
