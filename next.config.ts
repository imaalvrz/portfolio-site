import createMDX from '@next/mdx';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { env } from './src/config/env';
import { securityHeaders } from './src/config/security-headers';

const nextConfig: NextConfig = {
  pageExtensions: ['ts', 'tsx', 'mdx'],
  poweredByHeader: false,
  headers: () =>
    Promise.resolve([
      { source: '/(.*)', headers: securityHeaders(env, process.env.NODE_ENV === 'development') },
    ]),
};

export default createNextIntlPlugin()(createMDX()(nextConfig));
