'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { videos } from '@/content/media';
import type { ProjectSlug } from '@/content/projects';

export function ProjectVideo({ slug, autoPlay }: { slug: ProjectSlug; autoPlay?: boolean }) {
  const t = useTranslations();
  const ref = useRef<HTMLVideoElement>(null);
  const video = videos[slug];

  useEffect(() => {
    if (!autoPlay || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Si el navegador no lo deja arrancar, quedan los controles.
    ref.current?.play().catch(() => undefined);
  }, [autoPlay]);

  if (!video) return null;
  return (
    <video
      ref={ref}
      src={video.src}
      poster={video.poster}
      aria-label={t('demo.video', { project: t(`projects.${slug}.name`) })}
      controls
      muted
      playsInline
      preload="none"
      className="mt-block w-full rounded-card"
    />
  );
}
