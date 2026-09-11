import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Native modules must stay out of the bundle and load from node_modules.
  serverExternalPackages: ["better-sqlite3", "@node-rs/argon2", "sharp"],
  transpilePackages: ["@blog-engine/ui"],
  poweredByHeader: false,
  // next/image's optimizer fetches the source server-side, without the
  // browser's session cookie — so it 401s against /media/[name] and every
  // PostImage in the post editor's live preview shows broken. apps/site
  // already sets this for the same underlying reason (static export has no
  // image optimizer either); admin's /media route is already auth-gated and
  // the images are already re-encoded on upload, so there's nothing to gain
  // from optimizing them again here.
  images: { unoptimized: true },
  experimental: {
    // Media uploads go through server actions.
    serverActions: { bodySizeLimit: "10mb" },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
  turbopack: {
    root: path.join(__dirname, "../.."),
  },
};

export default nextConfig;
