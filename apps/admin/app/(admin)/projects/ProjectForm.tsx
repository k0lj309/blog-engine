"use client";

import { useActionState } from "react";
import type { Project } from "@/lib/db/schema";
import type { ProjectState } from "./actions";
import { useFormSubmit } from "@/components/useFormSubmit";

type Action = (prev: ProjectState, form: FormData) => Promise<ProjectState>;

export default function ProjectForm({ project, action, submitLabel, children }: {
  project?: Project;
  action: Action;
  submitLabel: string;
  children?: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState<ProjectState, FormData>(action, {});
  const onSubmit = useFormSubmit(formAction);
  return (
    <form onSubmit={onSubmit} className="card" style={{ marginBottom: "0.75rem" }}>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <div className="row">
        <label className="field"><span>Name</span><input name="name" defaultValue={project?.name} required maxLength={100} /></label>
        <label className="field"><span>GitHub</span><input name="github" type="url" defaultValue={project?.github ?? ""} /></label>
      </div>
      <label className="field"><span>Description</span><textarea name="desc" defaultValue={project?.desc} maxLength={1000} /></label>
      <div className="row">
        <label className="field"><span>Tags (comma-separated)</span><input name="tags" defaultValue={project?.tags.join(", ")} /></label>
        <label className="field" style={{ flex: "0 0 auto" }}>
          <span>Status</span>
          <select name="status" defaultValue={project?.status ?? "WIP"}>
            <option value="WIP">WIP</option>
            <option value="Live">Live</option>
          </select>
        </label>
        <label className="row" style={{ gap: "0.35rem", fontSize: "0.85rem", flex: "0 0 auto" }}>
          <input type="checkbox" name="private" defaultChecked={project?.private} /> Private
        </label>
      </div>
      <div className="row">
        <button className="btn btn-primary btn-sm" disabled={pending}>{submitLabel}</button>
        {!state.error && state.saved && <span className="notice" style={{ margin: 0 }}>Saved</span>}
        {children}
      </div>
    </form>
  );
}
