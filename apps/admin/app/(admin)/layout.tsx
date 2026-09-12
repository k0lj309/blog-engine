import { requireUser } from "@/lib/auth";
import { logout } from "../login/actions";
import AdminNav from "@/components/AdminNav";
import ThemeToggle from "@/components/ThemeToggle";
import { LogOut } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="admin-shell">
      <nav className="admin-nav" aria-label="Admin">
        <span className="brand">blog-engine<span style={{ color: "var(--orange)" }}>.</span></span>
        <AdminNav />
        <ThemeToggle />
        <form action={logout} style={{ marginTop: "auto" }}>
          <button type="submit">
            <LogOut size={16} strokeWidth={2} />
            Sign out ({user.username})
          </button>
        </form>
      </nav>
      {children}
    </div>
  );
}
