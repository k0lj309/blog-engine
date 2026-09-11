import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  // Static export has no image optimizer, so every <Image> is served as-is.
  images: { unoptimized: true },
  // packages/ui ships TypeScript source, not a compiled bundle.
  transpilePackages: ["@blog-engine/ui"],
  turbopack: {
    // Pin the root to the monorepo so Turbopack resolves hoisted node_modules
    // and packages/ui, instead of guessing from the nearest lockfile.
    root: path.join(__dirname, "../.."),
  },
};

export default nextConfig;
