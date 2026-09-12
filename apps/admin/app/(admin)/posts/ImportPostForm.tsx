"use client";

import { useActionState } from "react";
import { importPost, type ImportState } from "./actions";

export default function ImportPostForm() {
  const [state, action, pending] = useActionState<ImportState, FormData>(importPost, {});

  return (
    <form action={action} className="row" style={{ alignItems: "flex-end", gap: "0.5rem" }}>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <label className="field">
        <span>Post file (.md/.mdx)</span>
        <input name="markdown" type="file" accept=".md,.mdx,text/markdown" required />
      </label>
      <label className="field">
        <span>Images it references (optional)</span>
        <input name="images" type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif" />
      </label>
      <button className="btn" disabled={pending}>{pending ? "Importing…" : "Import post"}</button>
    </form>
  );
}
