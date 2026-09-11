"use client";

import { useActionState } from "react";
import { createAdmin, type FormState } from "./actions";

export default function SetupForm({ minLength }: { minLength: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createAdmin, {});
  return (
    <form action={action}>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <label className="field">
        <span>Setup token</span>
        <input name="token" autoComplete="off" required autoFocus />
      </label>
      <label className="field">
        <span>Username</span>
        <input name="username" autoComplete="username" required pattern="[a-zA-Z0-9_.\-]{3,32}" />
      </label>
      <label className="field">
        <span>Password (min. {minLength} characters)</span>
        <input name="password" type="password" autoComplete="new-password" required minLength={minLength} />
      </label>
      <label className="field">
        <span>Confirm password</span>
        <input name="confirm" type="password" autoComplete="new-password" required minLength={minLength} />
      </label>
      <button className="btn btn-primary" disabled={pending}>Create admin account</button>
    </form>
  );
}
