import type { NextConfig } from 'next';

const isGitHubPages = process.env.GITHUB_PAGES === 'true';
const basePath = isGitHubPages ? '/damas-pwa' : '';

const nextConfig: NextConfig = {
  output: 'export',
  basePath,
  assetPrefix: isGitHubPages ? '/damas-pwa/' : undefined,
  images: {
    unoptimized: true,
  },
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
};

export default nextConfig;
