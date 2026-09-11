/**
 * One-off import of the bundled sample content (apps/site/content) into the
 * admin's database — the DB is the source of truth once the admin exists,
 * but the initial posts/settings/projects were only ever written as files.
 *
 * Usage: DATA_DIR=<path to data dir> npx tsx scripts/import-content.ts
 *
 * Safe to re-run: posts/projects are upserted by slug/name, existing test
 * content (anything not present in the source files) is left untouched
 * unless --prune is passed, which deletes posts/projects not in this import.
 */
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import matter from "gray-matter";
import { eq } from "drizzle-orm";
import * as schema from "../lib/db/schema";
import { paths } from "../lib/paths";
import type { SiteSettings } from "../lib/settings";

// lib/db/index.ts (and lib/settings.ts, which imports it) pull in the
// `server-only` guard, which only resolves inside Next's bundler — so this
// script opens its own plain connection instead of importing getDb().
const sqlite = new Database(paths.db);
sqlite.pragma("journal_mode = WAL");
const db = drizzle(sqlite, { schema });

function saveSettings(values: Partial<SiteSettings>) {
  for (const [key, value] of Object.entries(values)) {
    db.insert(schema.settings)
      .values({ key, value })
      .onConflictDoUpdate({ target: schema.settings.key, set: { value } })
      .run();
  }
}

const prune = process.argv.includes("--prune");
const siteContentDir = path.resolve(__dirname, "../../site/content");
const postsDir = path.join(siteContentDir, "posts");

function toTags(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === "string") return value.split(",").map((t) => t.trim()).filter(Boolean);
  return [];
}

function toDateString(value: unknown): string {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? "" : value.toISOString().slice(0, 10);
  return typeof value === "string" ? value.trim() : "";
}

function importPosts() {
  const files = fs.readdirSync(postsDir).filter((f) => /\.mdx?$/.test(f) && !f.startsWith("_"));
  const slugs = new Set<string>();

  for (const filename of files) {
    const slug = filename.replace(/\.mdx?$/, "");
    slugs.add(slug);
    const raw = fs.readFileSync(path.join(postsDir, filename), "utf8");
    const { data, content } = matter(raw);

    const values = {
      slug,
      title: String(data.title ?? slug),
      date: toDateString(data.date),
      description: String(data.description ?? ""),
      tags: toTags(data.tags),
      category: String(data.category ?? "misc"),
      body: content.trim(),
      status: "published" as const,
      updatedAt: Date.now(),
    };

    const existing = db.select({ id: schema.posts.id }).from(schema.posts).where(eq(schema.posts.slug, slug)).get();
    if (existing) {
      db.update(schema.posts).set(values).where(eq(schema.posts.id, existing.id)).run();
      console.log(`updated post: ${slug}`);
    } else {
      db.insert(schema.posts).values(values).run();
      console.log(`inserted post: ${slug}`);
    }
  }

  if (prune) {
    const all = db.select({ id: schema.posts.id, slug: schema.posts.slug }).from(schema.posts).all();
    for (const p of all) {
      if (!slugs.has(p.slug)) {
        db.delete(schema.posts).where(eq(schema.posts.id, p.id)).run();
        console.log(`pruned post: ${p.slug}`);
      }
    }
  }
}

function importSettings() {
  const file = path.join(siteContentDir, "site.json");
  if (!fs.existsSync(file)) return;
  const data = JSON.parse(fs.readFileSync(file, "utf8")) as Partial<SiteSettings>;
  saveSettings(data);
  console.log("settings imported");
}

function importProjects() {
  const file = path.join(siteContentDir, "projects.json");
  if (!fs.existsSync(file)) return;
  const items = JSON.parse(fs.readFileSync(file, "utf8")) as {
    name: string;
    desc?: string;
    tags?: string[];
    status?: "Live" | "WIP";
    private?: boolean;
    github?: string;
  }[];

  const names = new Set(items.map((p) => p.name));

  items.forEach((item, position) => {
    const values = {
      name: item.name,
      desc: item.desc ?? "",
      tags: item.tags ?? [],
      status: item.status ?? ("WIP" as const),
      private: item.private ?? false,
      github: item.github ?? null,
      position,
    };
    const existing = db.select({ id: schema.projects.id }).from(schema.projects).where(eq(schema.projects.name, item.name)).get();
    if (existing) {
      db.update(schema.projects).set(values).where(eq(schema.projects.id, existing.id)).run();
      console.log(`updated project: ${item.name}`);
    } else {
      db.insert(schema.projects).values(values).run();
      console.log(`inserted project: ${item.name}`);
    }
  });

  if (prune) {
    const all = db.select({ id: schema.projects.id, name: schema.projects.name }).from(schema.projects).all();
    for (const p of all) {
      if (!names.has(p.name)) {
        db.delete(schema.projects).where(eq(schema.projects.id, p.id)).run();
        console.log(`pruned project: ${p.name}`);
      }
    }
  }
}

importSettings();
importProjects();
importPosts();
console.log("done" + (prune ? " (pruned anything not in the source files)" : ""));
