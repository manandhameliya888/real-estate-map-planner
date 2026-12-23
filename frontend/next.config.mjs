/** @type {import('next').NextConfig} */
const nextConfig = {
  // Lets a second copy (e.g. a test server) build without touching the dev server's .next folder
  distDir: process.env.NEXT_DIST_DIR || '.next',
  webpack: (config) => {
    config.externals = [...(config.externals || []), { canvas: 'canvas' }];
    return config;
  },
  reactStrictMode: true,
};

export default nextConfig;
