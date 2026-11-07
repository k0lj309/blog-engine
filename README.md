# blog-engine

[![CI](https://github.com/k0lj309/blog-engine/actions/workflows/ci.yml/badge.svg)](https://github.com/k0lj309/blog-engine/actions/workflows/ci.yml)

**Your blog. Your server. Your Markdown.**

A small, self-hosted blog engine: a fast static public site paired with a
proper CMS to write it in — Markdown/MDX with live preview, drag-and-drop
or paste-to-upload images, and a one-click publish that builds and
ships the whole site atomically. No SaaS, no vendor lock-in, no monthly bill
for your own words.

<p align="center">
  <img src="docs/screenshots/site-home.png" alt="The public blog homepage in dark mode, with demo content: avatar, bio, recent posts list, and a projects section" width="720">
</p>

## Why this exists

Most blogging options are a bad trade: static site generators are fast and
free but painful to write in (a terminal and a git push for a typo fix),
while hosted CMSes are pleasant to write in but hand your content — and your
uptime — to someone else's server and someone else's pricing page.

blog-engine picks both halves of that trade instead of one. The public site
is a plain static export — no database query, no server, no cold start on
the reader's end, just files nginx can serve all day on a $5 VPS. Writing,
meanwhile, happens in a real CMS with a code editor, live preview, and media
management, running privately behind your own SSH tunnel or VPN — never
exposed to the internet at all. Hit **Publish** and it rebuilds the static
site and swaps it in atomically, in place, with one-click rollback if a post
breaks something.

It's the engine behind [k0lj4n.com](https://k0lj4n.com) — built to write on,
not just to look at.

## What you get

- **Write in Markdown/MDX** with a CodeMirror editor, syntax highlighting,
  and a live-rendered preview pane side by side.
- **Paste-to-upload images** — copy an image, paste it straight into the
  post body. A placeholder appears immediately, the upload happens in the
  background, and it's swapped for the real image tag the moment it lands.
- **Custom MDX components** — callouts, code pipelines, flag boxes, MITRE
  ATT&CK technique tags, threat-level badges — built in and ready to drop
  into a post from the toolbar.
- **Projects page, tags, categories, dark/light theme** — the pieces an
  actual blog needs, not just a Markdown-to-HTML pipe.
- **Publish is one button.** It builds `apps/site`, versions the output, and
  atomically swaps the live symlink — the old build stays on disk for
  instant rollback if something's wrong.
- **Runs anywhere Docker does.** One `docker compose up`, and you're serving
  your own blog from your own box.

<p align="center">
  <img src="docs/screenshots/admin-editor.png" alt="The admin post editor: a Markdown post being written on the left with a live-rendered preview on the right, including an image just pasted into the body" width="720">
</p>

<p align="center"><em>Paste an image into the editor — it uploads itself and shows up in the preview, no dialogs.</em></p>

<p align="center">
  <img src="docs/screenshots/site-post.png" alt="A published blog post rendered on the public site, with author byline, tags, and a table of contents" width="720">
</p>

## How it's built

- **apps/site** — the public blog. A Next.js static export (`output: "export"`)
  built fresh on every publish; ships no server of its own.
- **apps/admin** — the CMS. Posts (Markdown/MDX + CodeMirror), media uploads,
  projects, site settings, and the publish flow that builds `apps/site` and
  swaps it live.
- **packages/ui** — MDX rendering, theme, and other bits shared by both apps.

## Local development

Requires Node.js 22+ and npm (Docker for deployment).

```bash
npm install
npm run dev        # apps/site  → http://localhost:3000
npm run dev:admin  # apps/admin → http://localhost:3001
```

`npm run dev` renders the demo content in `apps/site/content` (a sample
profile, projects, and one post). In production that folder isn't used:
publish exports your posts and settings from the admin's database instead.

`apps/admin` reads/writes `./data` by default (`DATA_DIR`, see
`apps/admin/lib/paths.ts`): `blog.db` (SQLite), `media/`, and the `content/`,
`builds/`, `current` written by publish. First run: open `/setup` — the admin
prints a one-time `SETUP_TOKEN` to the console if you haven't set one, needed
to create the first (and only) account.

## Deploying with Docker

```bash
cp .env.example .env   # optionally set SETUP_TOKEN
docker compose up -d --build
```

This starts two containers:

- **admin** — builds and runs `apps/admin`, bound to `127.0.0.1:3001` only
  (see [Trust model](#trust-model)). Persists everything under `./data`.
- **nginx** — serves `data/current`, the live static build, on port 80.
  It does not proxy to admin.

Check the admin logs for the setup token, then reach the admin UI via an SSH
tunnel (`ssh -L 3001:localhost:3001 user@host`) or your own VPN, open
`/setup`, create the account, write a post, and hit **Publish**. Publish
exports the DB to `data/content`, runs `next build` for `apps/site`, copies
the result into a new `data/builds/<timestamp>` directory, and atomically
swaps the `data/current` symlink to point at it — nginx picks up the new
build on the next request, no restart needed. The last 5 builds are kept for
one-click rollback from the Publish page.

For TLS, put a reverse proxy (Caddy, or nginx + certbot) in front of the
`nginx` container, or terminate TLS at your load balancer — this compose
file only serves plain HTTP.

### Environment variables

| Variable       | Default                | Meaning |
|----------------|-------------------------|---------|
| `DATA_DIR`     | `<repo>/data`            | Where the DB, media, and builds live. |
| `SITE_DIR`     | `<repo>/apps/site`       | Where publish looks for `apps/site` to build. |
| `SETUP_TOKEN`  | random, logged on boot   | One-time token required to create the first account. |
| `COOKIE_SECURE`| `true`                   | Set to `false` only for local dev over plain HTTP. |
| `TRUST_PROXY`  | `false`                  | Set `true` only if a proxy you control sits in front of admin and appends `X-Forwarded-For`; used for login rate-limit bucketing. Leave `false` behind the setup above, where admin isn't proxied. |

## Backups

Only two things under `data/` are irreplaceable — everything else
(`content/`, `builds/`, `current`) is regenerated by the next publish:

- `data/blog.db` (+ `-wal`/`-shm` while the container is running)
- `data/media/`

SQLite is in WAL mode, so don't just `cp` the `.db` file while admin is
running — take a consistent snapshot instead:

```bash
docker compose exec admin sh -c \
  "sqlite3 /app/data/blog.db '.backup /app/data/backup.db'"
```

then back up `data/backup.db` and `data/media/` together (e.g. rclone, restic,
a nightly tarball to off-box storage).

## Trust model

- **Admin is not meant to be public.** It's bound to `127.0.0.1:3001` and
  nginx never proxies to it. Reach it over SSH tunnel or your own VPN, or
  put it behind a reverse proxy with its own authentication if you need
  browser access without a tunnel — don't just publish port 3001.
- **MDX is code, not content.** Post bodies are compiled as MDX/JSX and
  executed as part of `apps/site`'s build. An admin account is equivalent to
  push access to the site's build — only give one to someone you'd trust
  with that.
- **Auth**: argon2id password hashing, `httpOnly`/`sameSite=strict` session
  cookies, and rate-limited login attempts (per-IP and global) — see
  `apps/admin/lib/auth.ts`.
- **Uploads**: images are decoded and re-encoded with sharp before being
  stored, which drops EXIF/GPS and anything smuggled into chunks or trailing
  bytes rather than trusting the original bytes. Files are named randomly,
  served only to authenticated requests, and returned with a locked-down CSP
  (`default-src 'none'; sandbox`) — see `apps/admin/lib/media.ts`.
- **Publish**: the site build runs as a child process with a minimal
  environment (no admin secrets, cookies, or DB credentials leak into it) —
  see `apps/admin/lib/publish.ts`.

## Other commands

```bash
npm run build   # build apps/site then apps/admin
npm run lint    # eslint, all workspaces
```

## License

[MIT](LICENSE)
