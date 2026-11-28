import type { NextConfig } from "next";

const repoName = '/ruwordnet-visualizer';

const nextConfig: NextConfig = {
  output: 'export',
  basePath: repoName,
  env: {
    NEXT_PUBLIC_BASE_PATH: repoName,
  },
  images: {
    unoptimized: true,
  },
  experimental: {
    agentFeedback: false,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;