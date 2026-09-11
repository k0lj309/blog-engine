"use client";

import { useActionState, useEffect, useRef } from "react";
import { uploadMedia, type UploadState } from "./actions";

export default function UploadForm({ maxMb }: { maxMb: number }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<UploadState, FormData>(uploadMedia, {});

  useEffect(() => {
    if (state.uploaded) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="card" style={{ marginBottom: "1.5rem" }}>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      {!!state.uploaded && <p className="notice">{state.uploaded} image(s) uploaded.</p>}
      <div className="row" style={{ alignItems: "flex-end" }}>
        <label className="field">
          <span>Images (PNG, JPEG, WebP, GIF · max {maxMb} MB each)</span>
          <input name="files" type="file" multiple required accept="image/png,image/jpeg,image/webp,image/gif" />
        </label>
        <label className="field">
          <span>Alt text</span>
          <input name="alt" maxLength={300} />
        </label>
        <button className="btn btn-primary" disabled={pending} style={{ marginBottom: "0.9rem" }}>
          {pending ? "Uploading…" : "Upload"}
        </button>
      </div>
    </form>
  );
}
