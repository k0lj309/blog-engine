"use server";

import { redirect } from "next/navigation";
import { checkCredentials, clientIp, createSession, destroySession, isRateLimited, recordFailedLogin } from "@/lib/auth";

export type FormState = { error?: string };

export async function login(_prev: FormState, form: FormData): Promise<FormState> {
  const ip = await clientIp();
  if (isRateLimited(ip)) return { error: "Too many failed attempts. Try again in 15 minutes." };

  const user = await checkCredentials(String(form.get("username") ?? ""), String(form.get("password") ?? ""));
  if (!user) {
    recordFailedLogin(ip);
    return { error: "Invalid username or password." };
  }

  await createSession(user.id);
  redirect("/");
}

export async function logout(): Promise<void> {
  await destroySession();
  redirect("/login");
}
