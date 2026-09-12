"use client";

import { useActionState } from "react";
import type { SiteSettings } from "@/lib/settings";
import { useFormSubmit } from "@/components/useFormSubmit";
import { importSettings, updateSettings, type SettingsState } from "./actions";

function Field({ label, name, value, ...rest }: { label: string; name: string; value: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="field">
      <span>{label}</span>
      <input name={name} defaultValue={value} {...rest} />
    </label>
  );
}

export default function SettingsForm({ settings, media }: { settings: SiteSettings; media: { filename: string; alt: string }[] }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(updateSettings, {});
  const onSubmit = useFormSubmit(action);
  const avatar = settings.avatar.replace(/^\/media\//, "");

  const [importState, importAction, importPending] = useActionState<SettingsState, FormData>(importSettings, {});
  const onImportSubmit = useFormSubmit(importAction);

  return (
    <>
    <div className="card" style={{ maxWidth: 760, marginBottom: "1.75rem" }}>
      <h2 style={{ margin: "0 0 0.15rem" }}>Backup &amp; transfer</h2>
      <p className="muted" style={{ margin: "0 0 1rem" }}>Move this profile to another install, or keep a copy before making changes.</p>
      {importState.error && <p className="error" role="alert">{importState.error}</p>}
      {!importState.error && importState.saved && <p className="notice">Profile imported. Publish to apply the changes to the live site.</p>}
      <div className="row" style={{ alignItems: "flex-end" }}>
        <div className="field" style={{ marginBottom: 0 }}>
          <span>Export</span>
          <a className="btn" href="/settings/export" download="profile.json">Download profile.json</a>
        </div>
        <form onSubmit={onImportSubmit} className="row" style={{ flex: "2 1 320px", alignItems: "flex-end", marginBottom: 0 }}>
          <label className="field" style={{ flex: 1, marginBottom: 0 }}>
            <span>Import</span>
            <input type="file" name="file" accept="application/json" required />
          </label>
          <button className="btn" disabled={importPending}>{importPending ? "Importing…" : "Import profile.json"}</button>
        </form>
      </div>
    </div>

    <form onSubmit={onSubmit} style={{ maxWidth: 760 }}>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      {!state.error && state.saved && <p className="notice">Saved. Publish to apply the changes to the live site.</p>}

      <h2>Identity</h2>
      <div className="row">
        <Field label="Name" name="name" value={settings.name} required maxLength={80} />
        <Field label="Role" name="role" value={settings.role} maxLength={150} />
      </div>
      <Field label="Site title (browser tab, share cards)" name="title" value={settings.title} maxLength={150} />
      <Field label="Meta description" name="description" value={settings.description} maxLength={500} />
      <label className="field">
        <span>Bio (home page)</span>
        <textarea name="bio" defaultValue={settings.bio} maxLength={2000} />
      </label>
      <Field label="Blog page subtitle" name="blogDescription" value={settings.blogDescription} maxLength={300} />
      <Field label="Keywords (comma-separated; the first three appear on the share card)" name="keywords" value={settings.keywords.join(", ")} />
      <label className="field">
        <span>Avatar</span>
        <select name="avatar" defaultValue={media.some((m) => m.filename === avatar) ? avatar : ""}>
          <option value="">None</option>
          {media.map((m) => (
            <option key={m.filename} value={m.filename}>{m.alt || m.filename}</option>
          ))}
        </select>
      </label>

      <h2>Site</h2>
      <div className="row">
        <Field label="Public URL" name="url" value={settings.url} type="url" required />
        <Field label="Locale" name="locale" value={settings.locale} required pattern="[a-z]{2}(_[A-Z]{2})?" />
      </div>
      <div className="row">
        <Field label="Accent colour (light)" name="accentLight" value={settings.accent.light} type="color" />
        <Field label="Accent colour (dark)" name="accentDark" value={settings.accent.dark} type="color" />
      </div>

      <h2>Social links</h2>
      <div className="row">
        <Field label="GitHub" name="github" value={settings.socials.github ?? ""} type="url" />
        <Field label="Mastodon" name="mastodon" value={settings.socials.mastodon ?? ""} type="url" />
      </div>
      <div className="row">
        <Field label="LinkedIn" name="linkedin" value={settings.socials.linkedin ?? ""} type="url" />
        <Field label="X / Twitter" name="x" value={settings.socials.x ?? ""} type="url" />
      </div>
      <div className="row">
        <Field label="Bluesky" name="bluesky" value={settings.socials.bluesky ?? ""} type="url" />
        <Field label="Contact email" name="email" value={settings.socials.email ?? ""} type="email" />
      </div>

      <button className="btn btn-primary" disabled={pending}>{pending ? "Saving…" : "Save settings"}</button>
    </form>
    </>
  );
}
