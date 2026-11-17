/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    serverComponentsExternalPackages: ["mongoose", "bcrypt"],
  },
  // Disable webpack pack-file compression to prevent dev cache race condition
  // (ENOENT errors on *.pack.gz files during hot reload)
  webpack: (config, { dev }) => {
    if (dev) {
      config.cache = {
        ...config.cache,
        compression: false,
      };
    }
    return config;
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
};

export default nextConfig;
