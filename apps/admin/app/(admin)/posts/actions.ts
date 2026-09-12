"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, ne } from "drizzle-orm";
import { compileMDX } from "next-mdx-remote/rsc";
import { mdxComponents, mdxOptions } from "@blog-engine/ui/mdx";
import matter from "gray-matter";
import { requireUser } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { storeUpload } from "@/lib/media";
import { rewriteImageRefs, toDateString, toTags, uniqueSlug } from "@/lib/postImport";
import { DATE_RE, SLUG_RE, list, slugify, str } from "@/lib/validate";

export type SaveState = { error?: string; saved?: number };

const MAX_BODY = 500_000;

export async function createPost(): Promise<void> {
  await requireUser();
  const today = new Date().toISOString().slice(0, 10);
  const { id } = getDb()
    .insert(schema.posts)
    .values({ slug: uniqueSlug("untitled"), title: "Untitled", date: today })
    .returning({ id: schema.posts.id })
    .get();
  redirect(`/posts/${id}`);
}

export async function savePost(id: number, _prev: SaveState, form: FormData): Promise<SaveState> {
  await requireUser();

  const title = str(form, "title", 300) || "Untitled";
  const slug = str(form, "slug", 80) || slugify(title);
  const date = str(form, "date", 10);
  const status = str(form, "status") === "published" ? "published" : "draft";
  const body = String(form.get("body") ?? "");

  if (!SLUG_RE.test(slug)) return { error: "Slug may only contain a–z, 0–9 and single hyphens." };
  if (date && !DATE_RE.test(date)) return { error: "Date must be YYYY-MM-DD." };
  if (body.length > MAX_BODY) return { error: "Post body is too long." };

  const db = getDb();
  const taken = db
    .select({ id: schema.posts.id })
    .from(schema.posts)
    .where(and(eq(schema.posts.slug, slug), ne(schema.posts.id, id)))
    .get();
  if (taken) return { error: `Slug "${slug}" is already used by another post.` };

  const updated = db
    .update(schema.posts)
    .set({
      title,
      slug,
      date,
      status,
      body,
      description: str(form, "description", 500),
      category: str(form, "category", 60) || "misc",
      tags: list(form, "tags"),
      updatedAt: Date.now(),
    })
    .where(eq(schema.posts.id, id))
    .run();
  if (updated.changes === 0) return { error: "Post not found." };

  revalidatePath("/posts");
  return { saved: Date.now() };
}

export type ImportState = { error?: string; warning?: string };

/**
 * Uploads a finished .md/.mdx file (with frontmatter) plus any images it
 * references, rewrites those references to the new /media/ paths, and lands
 * the result as a draft for review — same trust level as a manual paste,
 * since MDX bodies are compiled as code at publish time.
 */
export async function importPost(_prev: ImportState, form: FormData): Promise<ImportState> {
  await requireUser();

  const file = form.get("markdown");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a .md or .mdx file to import." };
  if (file.size > MAX_BODY) return { error: "That file is too large to be a post." };

  const raw = await file.text();
  let data: Record<string, unknown>;
  let content: string;
  try {
    ({ data, content } = matter(raw));
  } catch {
    return { error: "Couldn't parse that file's frontmatter." };
  }

  const images = form.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  const uploads: { original: string; filename: string }[] = [];
  const failed: string[] = [];
  for (const image of images) {
    try {
      const stored = await storeUpload(image);
      getDb().insert(schema.media).values({ ...stored, alt: "" }).run();
      uploads.push({ original: image.name, filename: stored.filename });
    } catch (err) {
      failed.push(`${image.name}: ${err instanceof Error ? err.message : "upload failed"}`);
    }
  }

  const title = String(data.title ?? file.name.replace(/\.mdx?$/, "")).slice(0, 300);
  const requestedSlug = typeof data.slug === "string" ? data.slug : slugify(title);
  const slug = uniqueSlug(SLUG_RE.test(requestedSlug) ? requestedSlug : slugify(title));
  const body = rewriteImageRefs(content.trim(), uploads);

  const { id } = getDb()
    .insert(schema.posts)
    .values({
      slug,
      title: title || "Untitled",
      date: toDateString(data.date),
      description: String(data.description ?? "").slice(0, 500),
      tags: toTags(data.tags).slice(0, 30),
      category: String(data.category ?? "misc").slice(0, 60),
      body,
      status: "draft",
    })
    .returning({ id: schema.posts.id })
    .get();

  revalidatePath("/posts");
  redirect(`/posts/${id}${failed.length ? `?importWarning=${encodeURIComponent(failed.join(" "))}` : ""}`);
}

export async function deletePost(id: number): Promise<void> {
  await requireUser();
  getDb().delete(schema.posts).where(eq(schema.posts.id, id)).run();
  revalidatePath("/posts");
  redirect("/posts");
}

export type PreviewResult = { content?: React.ReactNode; error?: string };

/**
 * Renders MDX with exactly the options and components the public site uses.
 * Returned as an RSC payload, so client components (code copy buttons) work.
 */
export async function renderPreview(body: string): Promise<PreviewResult> {
  await requireUser();
  if (body.length > MAX_BODY) return { error: "Post body is too long." };
  try {
    const { content } = await compileMDX({ source: body, components: mdxComponents, options: mdxOptions });
    return { content };
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
}
