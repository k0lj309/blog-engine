import matter from "gray-matter";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";

/** Reverse of "Import post" — hands back the same shape it accepts. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return new Response("Not found", { status: 404 });

  const post = getDb().select().from(schema.posts).where(eq(schema.posts.id, id)).get();
  if (!post) return new Response("Not found", { status: 404 });

  const file = matter.stringify(post.body, {
    title: post.title,
    slug: post.slug,
    date: post.date,
    description: post.description,
    category: post.category,
    tags: post.tags,
  });

  return new Response(file, {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      "content-disposition": `attachment; filename="${post.slug}.mdx"`,
    },
  });
}
