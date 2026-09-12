import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import PostEditor from "@/components/PostEditor";
import Image from "next/image";
import CodeBlock from "@blog-engine/ui/CodeBlock";

/**
 * The preview is rendered by a server action and may contain client
 * components (CodeBlock, and next/image via PostImage). Client components only
 * get a manifest entry when the route itself references them, so keep this
 * list in step with the client components used by packages/ui/src/mdx.ts.
 */
export const previewClientComponents = [CodeBlock, Image];

export default async function EditPostPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ importWarning?: string }>;
}) {
  await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();

  const db = getDb();
  const post = db.select().from(schema.posts).where(eq(schema.posts.id, id)).get();
  if (!post) notFound();
  const media = db
    .select({ filename: schema.media.filename, alt: schema.media.alt })
    .from(schema.media)
    .orderBy(desc(schema.media.id))
    .all();
  const { importWarning } = await searchParams;

  return (
    <main className="admin-main" style={{ maxWidth: "none" }}>
      {importWarning && (
        <p className="error" role="alert">
          Imported, but some images failed to upload: {importWarning}
        </p>
      )}
      <PostEditor post={post} media={media} />
    </main>
  );
}
