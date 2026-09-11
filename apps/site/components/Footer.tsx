import { site } from "@/lib/site";

export default function Footer() {
  return (
    <footer
      style={{
        borderTop: "1px solid var(--border)",
        padding: "2rem 1.5rem",
        textAlign: "center",
        color: "var(--text-muted)",
        fontSize: "0.8rem",
      }}
    >
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
        <p>
          <span style={{ color: "var(--text-dim)" }}>{site.name}</span>
          <span style={{ color: "var(--orange)" }}>.</span>{site.role && ` — ${site.role}`}
        </p>
      </div>
    </footer>
  );
}
