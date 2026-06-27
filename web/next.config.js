/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Allows the production Docker image to ship a minimal standalone server.
  output: "standalone",
  async redirects() {
    return [
      { source: "/", destination: "/fr", permanent: false },
    ];
  },
};

module.exports = nextConfig;
