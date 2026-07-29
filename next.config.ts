/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable PWA-friendly headers
  async headers() {
    return [
      {
        source: '/manifest.json',
        headers: [{ key: 'Content-Type', value: 'application/manifest+json' }],
      },
    ];
  },
  // Static HTML export
  output: 'export',
  // Allow images from Firebase Storage
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com',
      },
    ],
  },
};

module.exports = nextConfig;
