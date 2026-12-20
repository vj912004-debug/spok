import type { NextConfig } from 'next';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const appDir = path.dirname(fileURLToPath(import.meta.url));
const monorepoRoot = path.join(appDir, '../..');
const apiOrigin = process.env.API_PROXY_ORIGIN || 'http://127.0.0.1:4000';

const nextConfig: NextConfig = {
  // Turbopack root for monorepo resolution (used by `npm run dev:turbo` only).
  turbopack: {
    root: monorepoRoot,
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  // Same-origin /api → Nest so login works on both localhost and 127.0.0.1.
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${apiOrigin}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
