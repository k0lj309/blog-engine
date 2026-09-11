import { redirect } from "next/navigation";
import { getUser, hasUsers } from "@/lib/auth";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (!hasUsers()) redirect("/setup");
  if (await getUser()) redirect("/");
  return (
    <main className="narrow card">
      <h1 style={{ fontSize: "1.3rem", fontWeight: 700, marginBottom: "1.25rem" }}>Sign in</h1>
      <LoginForm />
    </main>
  );
}
