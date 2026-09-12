import "server-only";
import { eq } from "drizzle-orm";
import { getDb, schema } from "./db";

/** Shared with posts/actions.ts — kept out of that "use server" file since
 * Next requires every export of a "use server" module to be an async action. */
export function uniqueSlug(base: string): string {
  const db = getDb();
  let slug = base || "untitled";
  for (let i = 2; db.select({ id: schema.posts.id }).from(schema.posts).where(eq(schema.posts.slug, slug)).get(); i++) {
    slug = `${base || "untitled"}-${i}`;
  }
  return slug;
}

/** Frontmatter coercion shared with scripts/import-content.ts. */
export function toTags(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === "string") return value.split(",").map((t) => t.trim()).filter(Boolean);
  return [];
}

export function toDateString(value: unknown): string {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? "" : value.toISOString().slice(0, 10);
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Points every image reference whose filename matches an uploaded image at
 * its new /media/<hash> path — covers Markdown `![alt](name.png)`,
 * `<img src="name.png">`, and the `<PostImage src="name.png" />` component.
 * Refs are matched by basename only, so `./images/name.png` and `name.png`
 * both resolve against a flat upload list.
 */
export function rewriteImageRefs(body: string, uploads: { original: string; filename: string }[]): string {
  let out = body;
  for (const { original, filename } of uploads) {
    const escaped = original.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // Not a scheme (http://, //cdn/...) followed by an optional relative path.
    const notExternal = "(?!\\w*:?//)";
    const pathPrefix = "(?:[^\\s()\"']*/)?";
    out = out.replace(new RegExp(`\\(${notExternal}${pathPrefix}${escaped}\\)`, "g"), `(/media/${filename})`);
    out = out.replace(new RegExp(`(src=["'])${notExternal}${pathPrefix}${escaped}(["'])`, "g"), `$1/media/${filename}$2`);
  }
  return out;
}
