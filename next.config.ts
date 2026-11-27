import type { NextConfig } from "next";

const isStaticExport = process.env.MATU_STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  ...(isStaticExport
    ? {
        output: "export" as const,
        trailingSlash: false,
        distDir: ".next-sites",
      }
    : {}),
  turbopack: {
    resolveAlias: {
      fs: { browser: "./src/lib/sandbox/empty-shim.ts" },
      path: { browser: "./src/lib/sandbox/empty-shim.ts" },
      crypto: { browser: "./src/lib/sandbox/empty-shim.ts" },
    },
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve = config.resolve ?? {};
      config.resolve.fallback = {
        ...(config.resolve.fallback ?? {}),
        fs: false,
        path: false,
        crypto: false,
      };
    }
    return config;
  },
};

export default nextConfig;