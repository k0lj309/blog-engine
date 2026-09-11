"use client";

import { useActionState } from "react";
import { login, type FormState } from "./actions";

export default function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(login, {});
  return (
    <form action={action}>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <label className="field">
        <span>Username</span>
        <input name="username" autoComplete="username" required autoFocus />
      </label>
      <label className="field">
        <span>Password</span>
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      <button className="btn btn-primary" disabled={pending}>Sign in</button>
    </form>
  );
}
