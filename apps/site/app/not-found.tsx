import Link from "next/link";
import Image from "next/image";
import NotFoundRedirect from "@/components/NotFoundRedirect";

export default function NotFound() {
  return (
    <div
      style={{
        maxWidth: "600px",
        margin: "0 auto",
        padding: "6rem 1.5rem",
        textAlign: "center",
      }}
    >
      <div
        style={{
          margin: "0 auto 2rem",
          maxWidth: "340px",
          borderRadius: "8px",
          overflow: "hidden",
          border: "1px solid var(--border-accent)",
        }}
      >
        <Image
          src="/images/posts/gifs/men-in-black-mib.gif"
          alt="MIB memory wipe"
          width={340}
          height={200}
          style={{ width: "100%", height: "auto", display: "block" }}
        />
      </div>

      <h1
        style={{
          fontSize: "clamp(2.5rem, 8vw, 4rem)",
          fontWeight: 800,
          color: "var(--orange)",
          lineHeight: 1,
          marginBottom: "0.5rem",
          fontFamily: "var(--font-geist-mono), monospace",
        }}
      >
        404
      </h1>
      <p style={{ color: "var(--text-dim)", marginBottom: "2.5rem", fontSize: "0.95rem" }}>
        Page not found.
      </p>

      <div style={{ display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap" }}>
        <Link
          href="/"
          style={{
            border: "1px solid var(--border-accent)",
            color: "var(--text-dim)",
            padding: "0.6rem 1.4rem",
            borderRadius: "4px",
            fontWeight: 600,
            fontSize: "0.875rem",
          }}
        >
          Home
        </Link>
        <Link
          href="/blog"
          style={{
            border: "1px solid var(--border-accent)",
            color: "var(--text-dim)",
            padding: "0.6rem 1.4rem",
            borderRadius: "4px",
            fontSize: "0.875rem",
          }}
        >
          Blog
        </Link>
      </div>

      <NotFoundRedirect />
    </div>
  );
}
