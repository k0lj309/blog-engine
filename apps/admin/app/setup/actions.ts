"use server";

import { redirect } from "next/navigation";
import { getDb, schema } from "@/lib/db";
import { clientIp, createSession, hashPassword, hasUsers, isRateLimited, MIN_PASSWORD_LENGTH, recordFailedLogin, setupToken, tokensMatch } from "@/lib/auth";

export type FormState = { error?: string };

export async function createAdmin(_prev: FormState, form: FormData): Promise<FormState> {
  if (hasUsers()) redirect("/login");

  const ip = await clientIp();
  if (isRateLimited(ip)) return { error: "Too many failed attempts. Try again in 15 minutes." };
  if (!tokensMatch(String(form.get("token") ?? ""), setupToken())) {
    recordFailedLogin(ip);
    return { error: "Wrong setup token. It is printed in the admin server log." };
  }

  const username = String(form.get("username") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(username)) return { error: "Username: 3–32 letters, digits, . _ or -." };
  if (password.length < MIN_PASSWORD_LENGTH) return { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.` };
  if (password !== form.get("confirm")) return { error: "Passwords do not match." };

  const passwordHash = await hashPassword(password);
  const db = getDb();
  // Re-check inside the transaction so two concurrent submits cannot both win.
  const userId = db.transaction((tx) => {
    const existing = tx.select({ id: schema.users.id }).from(schema.users).limit(1).get();
    if (existing) return null;
    return tx.insert(schema.users).values({ username, passwordHash }).returning({ id: schema.users.id }).get().id;
  });
  if (userId === null) redirect("/login");

  await createSession(userId);
  redirect("/");
}
