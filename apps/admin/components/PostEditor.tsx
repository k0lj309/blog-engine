"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import type { Post } from "@/lib/db/schema";
import { deletePost, renderPreview, savePost, type PreviewResult, type SaveState } from "@/app/(admin)/posts/actions";
import { uploadPastedImage } from "@/app/(admin)/media/actions";
import { useFormSubmit } from "./useFormSubmit";
import MarkdownEditor, { type MarkdownEditorHandle } from "./MarkdownEditor";

const snippets: { label: string; text: string }[] = [
  { label: "H2", text: "\n## $SEL\n" },
  { label: "Bold", text: "**$SEL**" },
  { label: "Link", text: "[$SEL](https://)" },
  { label: "Code", text: "\n```bash\n$SEL\n```\n" },
  { label: "Callout", text: '\n<Callout type="info" title="Note">\n$SEL\n</Callout>\n' },
  { label: "FlagBox", text: '\n<FlagBox flag="flag{$SEL}" />\n' },
  { label: "Technique", text: '<Technique id="T1059" name="$SEL" />' },
  { label: "ThreatLevel", text: '<ThreatLevel level="high" />' },
  { label: "Cmd", text: "<Cmd>$SEL</Cmd>" },
  {
    label: "Pipeline",
    text: '\n<Pipeline label="Flow">\n  <Step title="First" tool="tool">$SEL</Step>\n  <Step title="Second">What happens next.</Step>\n</Pipeline>\n',
  },
];

const PREVIEW_DEBOUNCE_MS = 500;

export default function PostEditor({ post, media }: { post: Post; media: { filename: string; alt: string }[] }) {
  const [body, setBody] = useState(post.body);
  // Last local edit; the post is dirty while that is newer than the last save.
  const [editedAt, setEditedAt] = useState(0);
  const [preview, setPreview] = useState<PreviewResult>({});
  const [, startPreview] = useTransition();
  const [showMedia, setShowMedia] = useState(false);
  const editor = useRef<MarkdownEditorHandle>(null);
  const [state, action, saving] = useActionState<SaveState, FormData>(savePost.bind(null, post.id), {});
  const onSubmit = useFormSubmit(action);
  const dirty = editedAt > (state.saved ?? 0);

  useEffect(() => {
    const timer = setTimeout(() => {
      startPreview(async () => setPreview(await renderPreview(body)));
    }, PREVIEW_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [body]);

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  return (
    <form onSubmit={onSubmit} onChange={() => setEditedAt(Date.now())}>
      <input type="hidden" name="body" value={body} />
      <div className="row" style={{ justifyContent: "space-between", marginBottom: "1rem" }}>
        <h1 style={{ margin: 0 }}>Edit post</h1>
        <div className="row">
          {state.error && <span className="error" role="alert" style={{ margin: 0 }}>{state.error}</span>}
          {!state.error && state.saved && !dirty && <span className="notice" style={{ margin: 0 }}>Saved</span>}
          {dirty && <span className="muted">Unsaved changes</span>}
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving…" : "Save"}</button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              if (confirm(`Delete "${post.title}"? This cannot be undone.`)) deletePost(post.id);
            }}
          >
            Delete
          </button>
        </div>
      </div>

      <div className="row">
        <label className="field" style={{ flex: 3 }}>
          <span>Title</span>
          <input name="title" defaultValue={post.title} required maxLength={300} />
        </label>
        <label className="field" style={{ flex: 2 }}>
          <span>Slug</span>
          <input name="slug" defaultValue={post.slug} pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={80} />
        </label>
      </div>
      <div className="row">
        <label className="field">
          <span>Date</span>
          <input name="date" type="date" defaultValue={post.date} />
        </label>
        <label className="field">
          <span>Category</span>
          <input name="category" defaultValue={post.category} maxLength={60} />
        </label>
        <label className="field" style={{ flex: 2 }}>
          <span>Tags (comma-separated)</span>
          <input name="tags" defaultValue={post.tags.join(", ")} />
        </label>
        <label className="field">
          <span>Status</span>
          <select name="status" defaultValue={post.status}>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
        </label>
      </div>
      <label className="field">
        <span>Description</span>
        <input name="description" defaultValue={post.description} maxLength={500} />
      </label>

      <div className="row" style={{ gap: "0.35rem", marginBottom: "0.6rem" }}>
        {snippets.map((s) => (
          <button key={s.label} type="button" className="btn btn-sm" onClick={() => editor.current?.insert(s.text)}>
            {s.label}
          </button>
        ))}
        <button type="button" className="btn btn-sm" onClick={() => setShowMedia((v) => !v)} aria-expanded={showMedia}>
          Image…
        </button>
      </div>

      {showMedia && (
        <div className="card" style={{ marginBottom: "0.75rem", display: "flex", gap: "0.5rem", flexWrap: "wrap", maxHeight: "220px", overflow: "auto" }}>
          {media.length === 0 && <span className="muted">No media yet. Upload images under Media.</span>}
          {media.map((m) => (
            <button
              key={m.filename}
              type="button"
              title={m.alt || m.filename}
              onClick={() => {
                editor.current?.insert(`\n<PostImage src="/media/${m.filename}" alt="${(m.alt || "").replace(/"/g, "&quot;")}" />\n`);
                setShowMedia(false);
              }}
              style={{ padding: 0, border: "1px solid var(--border)", borderRadius: "4px", background: "none", cursor: "pointer" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/media/${m.filename}`} alt={m.alt} style={{ width: 96, height: 72, objectFit: "cover", display: "block" }} />
            </button>
          ))}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: "1rem", height: "calc(100vh - 160px)", minHeight: "480px" }}>
        <MarkdownEditor
          ref={editor}
          initial={post.body}
          onChange={(v) => {
            setBody(v);
            setEditedAt(Date.now());
          }}
          onImageUpload={uploadPastedImage}
        />
        <div style={{ overflow: "auto", border: "1px solid var(--border)", borderRadius: "6px", padding: "1.5rem" }}>
          {preview.error ? (
            <pre className="error" style={{ whiteSpace: "pre-wrap" }}>{preview.error}</pre>
          ) : (
            <article className="prose">{preview.content}</article>
          )}
        </div>
      </div>
    </form>
  );
}
