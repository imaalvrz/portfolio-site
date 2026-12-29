import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

export default function NotFound() {
  const t = useTranslations('notFound');
  return (
    <>
      <h1 className="text-title font-semibold">{t('title')}</h1>
      <Link href="/" className="mt-block inline-block underline">
        {t('home')}
      </Link>
    </>
  );
}
