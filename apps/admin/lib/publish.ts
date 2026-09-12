import "server-only";
import { spawn } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import matter from "gray-matter";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "./db";
import { paths } from "./paths";
import { getProjects, getSettings } from "./settings";
import { SLUG_RE } from "./validate";

const KEEP_BUILDS = 5;
const BUILD_TIMEOUT_MS = 10 * 60 * 1000;
const LOG_FLUSH_MS = 1000;
const MAX_LOG_CHARS = 200_000;

export const BUILD_DIR_RE = /^\d{8}-\d{6}-\d{3}$/;

/**
 * fs.cpSync's recursive copy uses a fast-path syscall (copy_file_range on
 * Linux) that some bind-mount filesystems reject with EACCES instead of the
 * ENOSYS/EXDEV Node falls back on — notably Docker Desktop's virtiofs on
 * macOS. Per-file copyFileSync doesn't take that fast path, so walk the tree
 * ourselves instead of trusting cpSync's directory handling.
 */
function copyDirSync(src: string, dest: string) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDirSync(from, to);
    else if (entry.isSymbolicLink()) fs.symlinkSync(fs.readlinkSync(from), to);
    else fs.copyFileSync(from, to);
  }
}

/**
 * A process restart kills any build in flight, but its row would still say
 * "running" and hold the lock forever. Nothing can be running when this
 * process has not started it, so fail those rows once per process.
 */
const globalForBuilds = globalThis as unknown as { __buildsRecovered?: boolean };

function recoverStaleBuilds() {
  if (globalForBuilds.__buildsRecovered) return;
  globalForBuilds.__buildsRecovered = true;
  getDb()
    .update(schema.builds)
    .set({ status: "failed", finishedAt: Date.now(), log: "Interrupted: the admin server restarted during this build." })
    .where(eq(schema.builds.status, "running"))
    .run();
}

class BuildLog {
  private text = "";
  private timer: NodeJS.Timeout | null = null;
  constructor(private buildId: number) {}

  write(chunk: string) {
    this.text += chunk;
    if (this.text.length > MAX_LOG_CHARS) this.text = "…(truncated)\n" + this.text.slice(-MAX_LOG_CHARS);
    this.timer ??= setTimeout(() => this.flush(), LOG_FLUSH_MS);
  }

  line(message: string) {
    this.write(`[${new Date().toISOString().slice(11, 19)}] ${message}\n`);
  }

  flush() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    getDb().update(schema.builds).set({ log: this.text }).where(eq(schema.builds.id, this.buildId)).run();
  }
}

/** UTC timestamp directory name that sorts chronologically. */
function buildDirName(date = new Date()): string {
  const iso = date.toISOString(); // 2026-09-11T14:03:22.123Z
  return `${iso.slice(0, 10).replace(/-/g, "")}-${iso.slice(11, 19).replace(/:/g, "")}-${iso.slice(20, 23)}`;
}

/** Writes the DB as the file tree apps/site reads, then swaps it in whole. */
function exportContent(log: BuildLog): number {
  const db = getDb();
  const staging = `${paths.content}.staging`;
  fs.rmSync(staging, { recursive: true, force: true });
  fs.mkdirSync(path.join(staging, "posts"), { recursive: true });

  const posts = db.select().from(schema.posts).where(eq(schema.posts.status, "published")).all();
  for (const post of posts) {
    if (!SLUG_RE.test(post.slug)) throw new Error(`Refusing to export post with invalid slug: ${post.slug}`);
    const frontmatter = {
      title: post.title,
      date: post.date,
      description: post.description,
      category: post.category,
      tags: post.tags,
    };
    fs.writeFileSync(path.join(staging, "posts", `${post.slug}.mdx`), matter.stringify(post.body, frontmatter));
  }

  fs.writeFileSync(path.join(staging, "site.json"), JSON.stringify(getSettings(), null, 2));
  const projects = getProjects().map((p) => ({
    name: p.name,
    desc: p.desc,
    tags: p.tags,
    status: p.status,
    ...(p.private && { private: true }),
    ...(p.github && { github: p.github }),
  }));
  fs.writeFileSync(path.join(staging, "projects.json"), JSON.stringify(projects, null, 2));

  fs.rmSync(paths.content, { recursive: true, force: true });
  fs.renameSync(staging, paths.content);
  log.line(`Exported ${posts.length} published post(s), settings and ${projects.length} project(s).`);
  return posts.length;
}

/**
 * The child gets a minimal environment: nothing from the admin's own
 * (SETUP_TOKEN, cookies config) leaks into the build of user-supplied MDX.
 */
function run(command: string, args: string[], cwd: string, env: Record<string, string>, log: BuildLog): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      env: { NODE_ENV: "production", PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "/tmp", NEXT_TELEMETRY_DISABLED: "1", ...env },
      stdio: ["ignore", "pipe", "pipe"],
    });
    const timeout = setTimeout(() => {
      log.line(`Timed out after ${BUILD_TIMEOUT_MS / 60000} minutes.`);
      child.kill("SIGKILL");
    }, BUILD_TIMEOUT_MS);
    // Strip ANSI colour codes; the log is shown as plain text.
    const onData = (data: Buffer) => log.write(data.toString("utf8").replace(/\x1b\[[0-9;]*m/g, ""));
    child.stdout.on("data", onData);
    child.stderr.on("data", onData);
    child.on("error", (err) => {
      clearTimeout(timeout);
      reject(err);
    });
    child.on("close", (code) => {
      clearTimeout(timeout);
      if (code === 0) resolve();
      else reject(new Error(`${path.basename(args[0] ?? command)} exited with code ${code}`));
    });
  });
}

/** Points `current` at a build atomically: a new symlink renamed over the old. */
function swapCurrent(dirName: string) {
  const tmp = `${paths.current}.${process.pid}.tmp`;
  fs.rmSync(tmp, { force: true });
  // Relative target, so the link also resolves inside the nginx container.
  fs.symlinkSync(path.join("builds", dirName), tmp);
  fs.renameSync(tmp, paths.current);
}

export function currentBuildDir(): string | null {
  try {
    return path.basename(fs.readlinkSync(paths.current));
  } catch {
    return null;
  }
}

export function listBuildDirs(): string[] {
  if (!fs.existsSync(paths.builds)) return [];
  return fs
    .readdirSync(paths.builds)
    .filter((d) => BUILD_DIR_RE.test(d))
    .sort()
    .reverse();
}

function pruneBuilds(log: BuildLog) {
  const current = currentBuildDir();
  for (const dir of listBuildDirs().slice(KEEP_BUILDS)) {
    if (dir === current) continue;
    fs.rmSync(path.join(paths.builds, dir), { recursive: true, force: true });
    log.line(`Removed old build ${dir}.`);
  }
}

async function runPublish(buildId: number, log: BuildLog) {
  const dirName = buildDirName();
  const target = path.join(paths.builds, dirName);
  try {
    log.line("Exporting content…");
    const postCount = exportContent(log);

    const settings = getSettings();
    const env = {
      NODE_ENV: "production",
      CONTENT_DIR: paths.content,
      NEXT_PUBLIC_SITE_URL: settings.url,
    };
    log.line("Generating favicon…");
    await run(process.execPath, ["scripts/generate-icon.mjs"], paths.site, env, log);

    log.line(`Building site for ${settings.url}…`);
    const nextBin = createRequire(path.join(paths.site, "package.json")).resolve("next/dist/bin/next");
    await run(process.execPath, [nextBin, "build"], paths.site, env, log);

    log.line("Copying output…");
    fs.mkdirSync(paths.builds, { recursive: true });
    copyDirSync(path.join(paths.site, "out"), target);
    // Placeholder page apps/site renders when there are no posts yet.
    if (postCount === 0) fs.rmSync(path.join(target, "blog", "__empty"), { recursive: true, force: true });
    if (fs.existsSync(paths.media)) copyDirSync(paths.media, path.join(target, "media"));

    log.line("Rendering share card…");
    await run(process.execPath, ["scripts/generate-og.mjs"], paths.site, { ...env, OG_OUT: path.join(target, "og.png") }, log);

    swapCurrent(dirName);
    log.line(`Live: ${dirName}`);
    pruneBuilds(log);
    finish(buildId, log, "success", dirName);
  } catch (err) {
    log.line(`FAILED: ${err instanceof Error ? err.message : String(err)}`);
    // Best-effort: a stray build row stuck on "running" is worse than a
    // leftover partial directory, so a cleanup failure must not stop finish().
    try {
      fs.rmSync(target, { recursive: true, force: true });
    } catch (cleanupErr) {
      log.line(`Could not remove partial build directory: ${cleanupErr instanceof Error ? cleanupErr.message : String(cleanupErr)}`);
    }
    finish(buildId, log, "failed", null);
  }
}

function finish(buildId: number, log: BuildLog, status: "success" | "failed", dir: string | null) {
  log.flush();
  getDb().update(schema.builds).set({ status, dir, finishedAt: Date.now() }).where(eq(schema.builds.id, buildId)).run();
}

/** Starts a publish in the background. Returns null when one is already running. */
export function startPublish(): number | null {
  recoverStaleBuilds();
  let buildId: number;
  try {
    buildId = getDb().insert(schema.builds).values({ status: "running", startedAt: Date.now() }).returning({ id: schema.builds.id }).get().id;
  } catch (err) {
    // builds_one_running: the unique index is the lock.
    if (String(err).includes("UNIQUE")) return null;
    throw err;
  }
  const log = new BuildLog(buildId);
  void runPublish(buildId, log);
  return buildId;
}

export function rollbackTo(dirName: string): boolean {
  if (!BUILD_DIR_RE.test(dirName) || !fs.existsSync(path.join(paths.builds, dirName, "index.html"))) return false;
  swapCurrent(dirName);
  return true;
}

export function recentBuilds(limit = 15) {
  recoverStaleBuilds();
  return getDb()
    .select({
      id: schema.builds.id,
      status: schema.builds.status,
      dir: schema.builds.dir,
      startedAt: schema.builds.startedAt,
      finishedAt: schema.builds.finishedAt,
    })
    .from(schema.builds)
    .orderBy(desc(schema.builds.id))
    .limit(limit)
    .all();
}

export function getBuild(id: number) {
  return getDb().select().from(schema.builds).where(eq(schema.builds.id, id)).get();
}
