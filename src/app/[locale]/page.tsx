import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { projectSlugs } from '@/content/projects';

export default function HomePage() {
  const t = useTranslations();
  return (
    <>
      <h1 className="text-title font-semibold">{t('site.title')}</h1>
      <ul className="mt-section">
        {projectSlugs.map((slug) => (
          <li key={slug} className="mt-block">
            <Link href={`/projects/${slug}`} className="underline">
              {t(`projects.${slug}.name`)}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
