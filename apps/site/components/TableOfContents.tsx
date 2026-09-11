import type { HeadingItem } from "@blog-engine/ui/headings";

export default function TableOfContents({ headings }: { headings: HeadingItem[] }) {
  if (headings.length < 2) return null;

  return (
    <nav
      aria-label="Table of contents"
      style={{
        borderLeft: "2px solid var(--border)",
        padding: "0.25rem 0 0.25rem 1rem",
        marginBottom: "2.5rem",
        fontSize: "0.85rem",
      }}
    >
      <div style={{ color: "var(--text-muted)", letterSpacing: "0.1em", marginBottom: "0.6rem", fontSize: "0.7rem", textTransform: "uppercase", fontWeight: 600 }}>
        Contents
      </div>
      <ol style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "0.3rem" }}>
        {headings.map((h) => (
          <li key={h.id} style={{ paddingLeft: `${(h.level - 2) * 0.9}rem` }}>
            <a href={`#${h.id}`} style={{ color: h.level === 2 ? "var(--text-dim)" : "var(--text-muted)" }}>
              {h.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
