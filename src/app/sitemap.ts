import type { MetadataRoute } from 'next';
import { languageUrls, pagePaths } from '@/seo/pages';

export default function sitemap(): MetadataRoute.Sitemap {
  return pagePaths.flatMap((path) => {
    const languages = languageUrls(path);
    return Object.values(languages).map((url) => ({ url, alternates: { languages } }));
  });
}
