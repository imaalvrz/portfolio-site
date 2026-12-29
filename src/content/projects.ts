import { env } from '@/config/env';

export const projectSlugs = ['guia', 'despacho'] as const;
export type ProjectSlug = (typeof projectSlugs)[number];

// Despacho no tiene página hasta que su demo está publicada.
export const publishedSlugs: readonly ProjectSlug[] = projectSlugs.filter(
  (slug) => slug !== 'despacho' || env.despachoUrl !== undefined,
);

export function isPublished(value: string): value is ProjectSlug {
  return (publishedSlugs as readonly string[]).includes(value);
}
