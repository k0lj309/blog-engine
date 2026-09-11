import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { logout } from "../login/actions";

export const dynamic = "force-dynamic";

const nav = [
  { href: "/", label: "Dashboard" },
  { href: "/posts", label: "Posts" },
  { href: "/media", label: "Media" },
  { href: "/settings", label: "Settings" },
  { href: "/projects", label: "Projects" },
  { href: "/publish", label: "Publish" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="admin-shell">
      <nav className="admin-nav" aria-label="Admin">
        <span className="brand">blog-engine<span style={{ color: "var(--orange)" }}>.</span></span>
        {nav.map((item) => (
          <Link key={item.href} href={item.href}>{item.label}</Link>
        ))}
        <form action={logout} style={{ marginTop: "auto" }}>
          <button type="submit">Sign out ({user.username})</button>
        </form>
      </nav>
      {children}
    </div>
  );
}
