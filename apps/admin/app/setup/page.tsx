import { redirect } from "next/navigation";
import { hasUsers, MIN_PASSWORD_LENGTH, setupToken } from "@/lib/auth";
import SetupForm from "./SetupForm";

export const dynamic = "force-dynamic";

export default function SetupPage() {
  if (hasUsers()) redirect("/login");
  setupToken(); // make sure the token is generated and logged
  return (
    <main className="narrow card">
      <h1 style={{ fontSize: "1.3rem", fontWeight: 700, marginBottom: "0.5rem" }}>Set up your blog</h1>
      <p className="muted" style={{ marginBottom: "1.25rem" }}>
        Create the admin account. The setup token is in the admin server log (or the SETUP_TOKEN variable).
      </p>
      <SetupForm minLength={MIN_PASSWORD_LENGTH} />
    </main>
  );
}
