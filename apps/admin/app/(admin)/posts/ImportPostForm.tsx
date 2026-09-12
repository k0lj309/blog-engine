"use client";

import { useActionState } from "react";
import { importPost, type ImportState } from "./actions";

export default function ImportPostForm() {
  const [state, action, pending] = useActionState<ImportState, FormData>(importPost, {});

  return (
    <form action={action} className="card" style={{ marginBottom: "1.5rem" }}>
      <h2 style={{ margin: "0 0 0.15rem" }}>Import a post</h2>
      <p className="muted" style={{ margin: "0 0 1rem" }}>Bring in a post already written elsewhere, with its images. Lands as a draft for review.</p>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <div className="row" style={{ alignItems: "flex-end" }}>
        <label className="field">
          <span>Post file (.md/.mdx)</span>
          <input name="markdown" type="file" accept=".md,.mdx,text/markdown" required />
        </label>
        <label className="field">
          <span>Images it references (optional)</span>
          <input name="images" type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif" />
        </label>
        <button className="btn btn-primary" disabled={pending} style={{ marginBottom: "0.9rem" }}>
          {pending ? "Importing…" : "Import post"}
        </button>
      </div>
    </form>
  );
}
