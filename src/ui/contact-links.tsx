import { useTranslations } from 'next-intl';
import { profile } from '@/content/profile';

export function ContactLinks() {
  const t = useTranslations('contact');
  const links = [
    profile.email && { label: profile.email, href: `mailto:${profile.email}` },
    profile.linkedin && { label: 'LinkedIn', href: profile.linkedin },
    { label: 'GitHub', href: profile.github },
  ].filter((link) => !!link);
  return (
    <ul aria-label={t('title')} className="mt-block flex flex-wrap gap-4">
      {links.map(({ label, href }) => (
        <li key={href}>
          <a href={href} className="inline-flex min-h-touch items-center underline">
            {label}
          </a>
        </li>
      ))}
    </ul>
  );
}
