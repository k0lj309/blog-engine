import Link from "next/link";
import { desc } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { createPost } from "./actions";
import ImportPostForm from "./ImportPostForm";

export default async function PostsPage() {
  await requireUser();
  const posts = getDb()
    .select({
      id: schema.posts.id,
      title: schema.posts.title,
      slug: schema.posts.slug,
      date: schema.posts.date,
      status: schema.posts.status,
      category: schema.posts.category,
    })
    .from(schema.posts)
    .orderBy(desc(schema.posts.date), desc(schema.posts.id))
    .all();

  return (
    <main className="admin-main">
      <div className="row" style={{ justifyContent: "space-between", marginBottom: "1rem" }}>
        <h1 style={{ margin: 0 }}>Posts</h1>
        <form action={createPost}>
          <button className="btn btn-primary">New post</button>
        </form>
      </div>
      <ImportPostForm />
      {posts.length === 0 ? (
        <p className="muted">No posts yet.</p>
      ) : (
        <table className="table">
          <thead>
            <tr><th>Title</th><th>Category</th><th>Date</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {posts.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link href={`/posts/${p.id}`} style={{ color: "var(--text)", fontWeight: 500 }}>{p.title}</Link>
                  <div className="muted">/blog/{p.slug}</div>
                </td>
                <td className="muted">{p.category}</td>
                <td className="muted">{p.date || "—"}</td>
                <td><span className={`badge badge-${p.status}`}>{p.status}</span></td>
                <td>
                  <a className="btn btn-sm" href={`/posts/${p.id}/export`} download={`${p.slug}.mdx`}>Export</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
