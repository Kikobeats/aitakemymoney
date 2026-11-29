import type { NextConfig } from "next";

import { SETUP_REWRITES } from "./lib/setup-pages.ts";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  serverExternalPackages: ["@takumi-rs/core"],
  outputFileTracingIncludes: {
    "/setup/**/preview.png": [
      "./assets/take-my-money.png",
      "./node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
    ],
  },
  rewrites: async () => ({ beforeFiles: SETUP_REWRITES, afterFiles: [], fallback: [] }),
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
