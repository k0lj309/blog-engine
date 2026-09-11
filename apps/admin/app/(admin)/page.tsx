import Link from "next/link";
import { count, desc, eq, sum } from "drizzle-orm";
import { FileText, PenLine, Image as ImageIcon, FolderKanban, UploadCloud } from "lucide-react";
import { getDb, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { recentBuilds, currentBuildDir } from "@/lib/publish";
import { createPost } from "./posts/actions";

export const dynamic = "force-dynamic";

const mb = (bytes: string | number | null) => `${(Number(bytes ?? 0) / 1024 / 1024).toFixed(1)} MB`;
const time = (ms: number | null) => (ms ? new Date(ms).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "—");

export default async function Dashboard() {
  const user = await requireUser();
  const db = getDb();

  const [{ n: published }] = db.select({ n: count() }).from(schema.posts).where(eq(schema.posts.status, "published")).all();
  const [{ n: drafts }] = db.select({ n: count() }).from(schema.posts).where(eq(schema.posts.status, "draft")).all();
  const [{ n: mediaCount, size: mediaSize }] = db.select({ n: count(), size: sum(schema.media.size) }).from(schema.media).all();
  const [{ n: projectCount }] = db.select({ n: count() }).from(schema.projects).all();

  const recent = db
    .select({ id: schema.posts.id, title: schema.posts.title, slug: schema.posts.slug, status: schema.posts.status, date: schema.posts.date })
    .from(schema.posts)
    .orderBy(desc(schema.posts.updatedAt))
    .limit(5)
    .all();

  const lastBuild = recentBuilds(1)[0] ?? null;
  const isLive = lastBuild && lastBuild.dir === currentBuildDir();

  return (
    <main className="admin-main">
      <div className="row" style={{ justifyContent: "space-between", marginBottom: "1.25rem" }}>
        <h1 style={{ margin: 0 }}>Welcome back, {user.username}</h1>
        <div className="row">
          <Link href="/media" className="btn btn-sm">
            <ImageIcon size={14} />
            Media
          </Link>
          <Link href="/publish" className="btn btn-sm">
            <UploadCloud size={14} />
            Publish
          </Link>
          <form action={createPost}>
            <button className="btn btn-primary">New post</button>
          </form>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <FileText className="stat-icon" size={20} />
          <span className="stat-value">{published}</span>
          <span className="stat-label">Published</span>
        </div>
        <div className="stat-card">
          <PenLine className="stat-icon" size={20} />
          <span className="stat-value">{drafts}</span>
          <span className="stat-label">Drafts</span>
        </div>
        <div className="stat-card">
          <ImageIcon className="stat-icon" size={20} />
          <span className="stat-value">{mediaCount}</span>
          <span className="stat-label">Media ({mb(mediaSize)})</span>
        </div>
        <div className="stat-card">
          <FolderKanban className="stat-icon" size={20} />
          <span className="stat-value">{projectCount}</span>
          <span className="stat-label">Projects</span>
        </div>
      </div>

      <div className="card" style={{ marginBottom: "2rem" }}>
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div>
            <div style={{ fontWeight: 600, marginBottom: "0.25rem" }}>
              {lastBuild ? (
                <>
                  Last publish <span className={`badge badge-${lastBuild.status}`}>{lastBuild.status}</span>
                  {isLive && <span className="badge badge-published" style={{ marginLeft: "0.4rem" }}>live</span>}
                </>
              ) : (
                "Never published"
              )}
            </div>
            <span className="muted">
              {lastBuild ? time(lastBuild.finishedAt ?? lastBuild.startedAt) : "Hit Publish once you have a post ready to go live."}
            </span>
          </div>
          <Link href="/publish" className="btn btn-sm">Go to Publish</Link>
        </div>
      </div>

      <h2 style={{ marginTop: 0 }}>Recently edited</h2>
      {recent.length === 0 ? (
        <p className="muted">No posts yet — hit &ldquo;New post&rdquo; to write the first one.</p>
      ) : (
        <table className="table">
          <thead>
            <tr><th>Title</th><th>Date</th><th>Status</th></tr>
          </thead>
          <tbody>
            {recent.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link href={`/posts/${p.id}`} style={{ color: "var(--text)", fontWeight: 500 }}>{p.title}</Link>
                  <div className="muted">/blog/{p.slug}</div>
                </td>
                <td className="muted">{p.date || "—"}</td>
                <td><span className={`badge badge-${p.status}`}>{p.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
