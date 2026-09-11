# apps/admin's publish step spawns `next build` for apps/site as a child
# process (see apps/admin/lib/publish.ts), so this image needs the whole
# workspace installed, not just apps/admin — apps/site is built on demand
# on every publish, never at image build time.
FROM node:22-bookworm-slim AS base
WORKDIR /app

# better-sqlite3 and @node-rs/argon2 fall back to a source build when no
# prebuilt binary matches the platform, so keep the toolchain around. sqlite3
# is the CLI used for consistent hot backups of data/blog.db (see README).
# fontconfig + liberation (metric-compatible with the Helvetica/Arial stack
# generate-og.mjs asks for) so sharp/librsvg can actually render OG-image text
# instead of silently emitting empty glyphs.
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ sqlite3 fontconfig fonts-liberation \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
COPY apps/admin/package.json apps/admin/package.json
COPY apps/site/package.json apps/site/package.json
COPY packages/ui/package.json packages/ui/package.json
RUN npm ci

COPY . .
RUN npm run build -w apps/admin

ENV NODE_ENV=production
EXPOSE 3001
CMD ["npm", "run", "start", "-w", "apps/admin"]
