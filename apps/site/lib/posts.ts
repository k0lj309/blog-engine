import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { contentDir } from "./content";

const postsDir = path.join(contentDir, "posts");

const WORDS_PER_MINUTE = 200;

export type PostMeta = {
  slug: string;
  title: string;
  date: string;
  description: string;
  tags: string[];
  category: string;
  readingTime: number;
};

export type Post = PostMeta & {
  content: string;
};

function calculateReadingTime(content: string): number {
  const stripped = content
    .replace(/```[\s\S]*?```/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/[#*_`>\-]/g, " ");
  const words = stripped.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

/**
 * YAML parses an unquoted `date: 2026-02-12` into a Date, and `String(date)`
 * would silently yield "Thu Feb 12 2026 01:00:00 GMT+0100" — which breaks the
 * date formatter's guard, the sitemap's lastmod and the sort order. Normalise
 * both spellings to YYYY-MM-DD.
 */
function toDateString(value: unknown): string {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "" : value.toISOString().slice(0, 10);
  }
  return typeof value === "string" ? value.trim() : "";
}

function toTags(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === "string") return value.split(",").map((t) => t.trim()).filter(Boolean);
  return [];
}

/** Parses one post file. The only place frontmatter is mapped onto our types. */
function parsePost(filename: string): Post {
  const slug = filename.replace(/\.mdx?$/, "");
  const raw = fs.readFileSync(path.join(postsDir, filename), "utf8");
  const { data, content } = matter(raw);

  return {
    slug,
    title: String(data.title ?? slug),
    date: toDateString(data.date),
    description: String(data.description ?? ""),
    tags: toTags(data.tags),
    category: String(data.category ?? "misc"),
    readingTime: calculateReadingTime(content),
    content,
  };
}

function isPostFile(filename: string): boolean {
  return /\.mdx?$/.test(filename) && !filename.startsWith("_");
}

/**
 * All posts, newest first. Memoised in production only: every page hits this
 * at build time and the content directory cannot change during a static
 * export. In `next dev` the module outlives edits, so a cache there would keep
 * serving posts as they were when the server started.
 */
let cache: Post[] | null = null;
const useCache = process.env.NODE_ENV === "production";

function loadPosts(): Post[] {
  if (cache && useCache) return cache;
  if (!fs.existsSync(postsDir)) return (cache = []);

  cache = fs
    .readdirSync(postsDir)
    .filter(isPostFile)
    .map(parsePost)
    .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));

  return cache;
}

export function getAllPosts(): PostMeta[] {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  return loadPosts().map(({ content, ...meta }) => meta);
}

export function getPostBySlug(slug: string): Post | null {
  return loadPosts().find((p) => p.slug === slug) ?? null;
}
