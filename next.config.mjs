/** @type {import('next').NextConfig} */
const nextConfig = { experimental: { serverComponentsExternalPackages: ["@libsql/client", "libsql"] }, poweredByHeader: false };
export default nextConfig;
