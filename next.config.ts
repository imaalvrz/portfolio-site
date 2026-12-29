import createMDX from '@next/mdx';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { assertDeployable, env } from './src/config/env';
import { securityHeaders } from './src/config/security-headers';

// Solo en el deploy de producción: el CI y las vistas previas compilan sin variables.
if (process.env.VERCEL_ENV === 'production') assertDeployable(env);

const nextConfig: NextConfig = {
  pageExtensions: ['ts', 'tsx', 'mdx'],
  poweredByHeader: false,
  headers: () =>
    Promise.resolve([
      { source: '/(.*)', headers: securityHeaders(env, process.env.NODE_ENV === 'development') },
    ]),
};

export default createNextIntlPlugin()(createMDX()(nextConfig));
