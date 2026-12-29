import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: false,
  partialPrefetching: false,
  experimental: {
    serverActions: {
      allowedOrigins: [
        "localhost:3000",
        "hub.ddev.codes",
        "*.vercel.app",
        "*.app.github.dev",
        "obscure-journey-g9p4vqpq95p2wrjg-3000.app.github.dev",
      ],
    },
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