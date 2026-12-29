import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

export default createMiddleware(routing);

export const config = {
  // Todo menos los archivos internos y los que llevan punto (imágenes, videos, PDF).
  matcher: '/((?!_next|_vercel|.*\\..*).*)',
};
