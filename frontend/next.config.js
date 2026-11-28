/** @type {import('next').NextConfig} */
const apiUrl = (process.env.API_URL || process.env.NEXT_PUBLIC_API || "http://127.0.0.1:8080").replace(/\/$/, "");

const nextConfig = {
  reactStrictMode: true,
  env: {
    API_URL: apiUrl,
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${apiUrl}/:path*` }];
  },
};

module.exports = nextConfig;
