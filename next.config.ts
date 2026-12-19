import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: process.cwd(),
  serverExternalPackages: ["mysql2"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
