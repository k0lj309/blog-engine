"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sun, Moon, Menu, X } from "lucide-react";
import { useTheme } from "@blog-engine/ui/ThemeProvider";
import { useEffect, useRef, useState } from "react";

const links = [
  { href: "/", label: "home" },
  { href: "/blog", label: "blog" },
  { href: "/#projects", label: "projects" },
];

const btnStyle = {
  background: "none",
  border: "1px solid var(--border-accent)",
  borderRadius: "4px",
  color: "var(--text-dim)",
  cursor: "pointer",
  padding: "0.3rem 0.5rem",
  display: "flex",
  alignItems: "center",
};

export default function Navbar({ siteName }: { siteName: string }) {
  const pathname = usePathname();
  const { theme, toggle } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !menuOpen) return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href) && href !== "/";

  return (
    <nav className="navbar-bg" style={{ borderBottom: "1px solid var(--border)", backdropFilter: "blur(12px)", position: "sticky", top: 0, zIndex: 50 }}>
      <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "0 1.5rem", height: "56px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>

        {/* Logo */}
        <Link href="/" style={{ color: "var(--text)", fontWeight: 700, fontSize: "1rem", letterSpacing: "-0.01em", flexShrink: 0 }}>
          {siteName}<span style={{ color: "var(--orange)" }}>.</span>
        </Link>

        {/* Desktop links */}
        <div className="hidden md:flex" style={{ gap: "1.75rem", alignItems: "center" }}>
          <button type="button" onClick={toggle} style={btnStyle} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
            {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
          </button>
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              style={{
                fontSize: "0.875rem",
                color: isActive(href) ? "var(--orange)" : "var(--text-dim)",
                letterSpacing: "0.03em",
                transition: "color 0.15s",
                borderBottom: isActive(href) ? "1px solid var(--orange)" : "1px solid transparent",
                paddingBottom: "2px",
              }}
            >
              {label}
            </Link>
          ))}
        </div>

        {/* Mobile: theme + hamburger */}
        <div className="flex md:hidden" style={{ gap: "0.75rem", alignItems: "center" }}>
          <button type="button" onClick={toggle} style={btnStyle} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
            {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
          </button>
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            style={btnStyle}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
          >
            {menuOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </div>

      {/* Mobile dropdown */}
      {menuOpen && (
        <div id="mobile-navigation" style={{ borderTop: "1px solid var(--border)", padding: "1rem 1.5rem", display: "flex", flexDirection: "column", gap: "1.25rem" }}
             className="navbar-bg">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMenuOpen(false)}
              style={{
                fontSize: "0.9rem",
                color: isActive(href) ? "var(--orange)" : "var(--text-dim)",
                letterSpacing: "0.05em",
              }}
            >
              {label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}
