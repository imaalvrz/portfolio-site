import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('notFound');
  return { title: t('title') };
}

// Una ruta desconocida dentro de un idioma muestra el 404 de ese idioma.
export default function UnknownPage() {
  notFound();
}
