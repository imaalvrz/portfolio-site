'use client';

import { useTranslations } from 'next-intl';
import { useServerState } from '@/demo/use-server';

// Con el servidor dormido, /docs tarda casi medio minuto en blanco: el enlace espera a que responda.
export function ApiDocsLink({ apiUrl }: { apiUrl: string }) {
  const t = useTranslations('project.docs');
  const state = useServerState();
  if (state !== 'ready') {
    return <p className="mt-block">{t(state === 'unresponsive' ? 'down' : 'waking')}</p>;
  }
  return (
    <a href={`${apiUrl}/docs`} className="mt-block inline-flex min-h-touch items-center underline">
      {t('ready')}
    </a>
  );
}
