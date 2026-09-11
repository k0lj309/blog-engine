import { desc } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { MAX_UPLOAD_BYTES } from "@/lib/media";
import { deleteMedia, updateAlt } from "./actions";
import UploadForm from "./UploadForm";
import CopyButton from "./CopyButton";

const kb = (bytes: number) => `${Math.round(bytes / 1024)} KB`;

export default async function MediaPage() {
  await requireUser();
  const items = getDb().select().from(schema.media).orderBy(desc(schema.media.id)).all();

  return (
    <main className="admin-main">
      <h1>Media</h1>
      <UploadForm maxMb={MAX_UPLOAD_BYTES / 1024 / 1024} />
      {items.length === 0 ? (
        <p className="muted">No images yet.</p>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "1rem" }}>
          {items.map((m) => (
            <div key={m.id} className="card" style={{ padding: "0.75rem" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/media/${m.filename}`} alt={m.alt} style={{ width: "100%", height: 140, objectFit: "cover", borderRadius: 4 }} />
              <p className="muted" style={{ margin: "0.4rem 0" }}>
                {m.width}×{m.height} · {kb(m.size)}
              </p>
              <form action={updateAlt.bind(null, m.id)} className="row" style={{ gap: "0.35rem", marginBottom: "0.5rem" }}>
                <input name="alt" defaultValue={m.alt} placeholder="Alt text" maxLength={300} aria-label="Alt text"
                  style={{ flex: 1, minWidth: 0, background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border-accent)", borderRadius: 4, padding: "0.25rem 0.4rem", fontSize: "0.8rem" }} />
                <button className="btn btn-sm">Save</button>
              </form>
              <div className="row" style={{ gap: "0.35rem" }}>
                <CopyButton text={`<PostImage src="/media/${m.filename}" alt="${m.alt.replace(/"/g, "&quot;")}" />`} />
                <form action={deleteMedia.bind(null, m.id)}>
                  <button className="btn btn-sm btn-danger">Delete</button>
                </form>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
