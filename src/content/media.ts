import type { ProjectSlug } from './projects';

interface Video {
  // Rutas dentro de `public/`.
  src: string;
  poster: string;
}

// El video de 45 s de cada proyecto. Sin video, no se muestra nada en su lugar.
export const videos: Partial<Record<ProjectSlug, Video>> = {};
