"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { PostMeta } from "@/lib/posts";
import { formatPostDate } from "@blog-engine/ui/dates";

export default function BlogSearch({ posts }: { posts: PostMeta[] }) {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditing = target?.matches("input, textarea, select, [contenteditable='true']");

      if (event.key === "/" && !isEditing) {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (event.key === "Escape" && document.activeElement === searchRef.current) {
        setQuery("");
        searchRef.current?.blur();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const categories = Array.from(new Set(posts.map((p) => p.category))).sort();

  const filtered = posts.filter((p) => {
    if (activeCategory && p.category !== activeCategory) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      p.title.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  const grouped = filtered.reduce<Record<string, PostMeta[]>>((acc, post) => {
    const year = post.date ? post.date.slice(0, 4) : "undated";
    if (!acc[year]) acc[year] = [];
    acc[year].push(post);
    return acc;
  }, {});

  const years = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  const pillBase = {
    fontSize: "0.72rem",
    fontFamily: "var(--font-geist-mono), monospace",
    letterSpacing: "0.04em",
    padding: "0.25rem 0.7rem",
    borderRadius: "4px",
    cursor: "pointer",
    background: "var(--bg-card)",
    transition: "color 0.15s, border-color 0.15s",
  };

  return (
    <>
      {/* Category pills */}
      <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", marginBottom: "1rem" }}>
        <button
          type="button"
          onClick={() => setActiveCategory(null)}
          aria-pressed={activeCategory === null}
          style={{
            ...pillBase,
            border: `1px solid ${activeCategory === null ? "var(--orange)" : "var(--border-accent)"}`,
            color: activeCategory === null ? "var(--orange)" : "var(--text-dim)",
          }}
        >
          all
        </button>
        {categories.map((cat) => (
          <button
            type="button"
            key={cat}
            onClick={() => setActiveCategory(cat === activeCategory ? null : cat)}
            aria-pressed={activeCategory === cat}
            style={{
              ...pillBase,
              border: `1px solid ${activeCategory === cat ? "var(--orange)" : "var(--border-accent)"}`,
              color: activeCategory === cat ? "var(--orange)" : "var(--text-dim)",
            }}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Search input */}
      <div style={{ marginBottom: "2.5rem", position: "relative" }}>
        <span aria-hidden="true" style={{ position: "absolute", left: "0.85rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", fontSize: "0.85rem", pointerEvents: "none" }}>
          /
        </span>
        <input
          ref={searchRef}
          type="text"
          aria-label="Search blog posts"
          placeholder="search posts..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{
            width: "100%",
            background: "var(--bg-card)",
            border: "1px solid var(--border-accent)",
            borderRadius: "6px",
            padding: "0.65rem 2.5rem 0.65rem 2rem",
            color: "var(--text)",
            fontSize: "0.875rem",
            fontFamily: "monospace",
          }}
          onFocus={(e) => (e.target.style.borderColor = "var(--text-dim)")}
          onBlur={(e) => (e.target.style.borderColor = "var(--border-accent)")}
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            style={{ position: "absolute", right: "0.75rem", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "1rem", padding: 0 }}
          >
            ×
          </button>
        )}
      </div>

      {/* Results */}
      <div aria-live="polite" className="sr-only">
        {filtered.length} post{filtered.length === 1 ? "" : "s"} found
      </div>

      {filtered.length === 0 ? (
        <div style={{ color: "var(--text-muted)", fontSize: "0.875rem", padding: "3rem 0", textAlign: "center" }}>
          <span style={{ color: "var(--text-dim)" }}>No results</span>
          {query && (
            <>
              <span style={{ color: "var(--text-dim)" }}> for </span>
              <span style={{ color: "var(--text)", fontFamily: "var(--font-geist-mono), monospace" }}>&quot;{query}&quot;</span>
            </>
          )}
        </div>
      ) : (
        <div>
          {(query || activeCategory) && (
            <p style={{ color: "var(--text-muted)", fontSize: "0.75rem", marginBottom: "1.5rem" }}>
              {filtered.length} result{filtered.length !== 1 ? "s" : ""}
              {activeCategory && (
                <>
                  {" "}in <span style={{ color: "var(--text-dim)", fontFamily: "var(--font-geist-mono), monospace" }}>[{activeCategory}]</span>
                </>
              )}
            </p>
          )}
          {years.map((year) => (
            <div key={year} style={{ marginBottom: "3rem" }}>
              <h2
                style={{
                  color: "var(--text-muted)",
                  fontSize: "0.75rem",
                  letterSpacing: "0.15em",
                  marginBottom: "1rem",
                  borderBottom: "1px solid var(--border)",
                  paddingBottom: "0.5rem",
                }}
              >
                {year}
              </h2>
              <div style={{ display: "flex", flexDirection: "column" }}>
                {grouped[year].map((post) => (
                  <Link key={post.slug} href={`/blog/${post.slug}`} className="blog-post-row">
                    <time dateTime={post.date || undefined} className="post-date" style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>
                      {post.date ? formatPostDate(post.date, { day: "2-digit", month: "short", year: undefined }) : "—"}
                    </time>
                    <div>
                      <span style={{ color: "var(--text)", fontSize: "0.925rem", fontWeight: 500 }}>{post.title}</span>
                      {post.description && (
                        <p style={{ color: "var(--text-dim)", fontSize: "0.82rem", lineHeight: 1.55, marginTop: "0.35rem", marginBottom: 0 }}>
                          {post.description}
                        </p>
                      )}
                      <div style={{ display: "flex", gap: "0.4rem", marginTop: "0.4rem", flexWrap: "wrap", alignItems: "center" }}>
                        <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", letterSpacing: "0.06em", fontFamily: "var(--font-geist-mono), monospace" }}>
                          [{post.category}]
                        </span>
                        {post.tags.slice(0, 3).map((tag) => (
                          <span key={tag} style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
                            #{tag}
                          </span>
                        ))}
                        <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontFamily: "var(--font-geist-mono), monospace" }}>
                          · {post.readingTime} min
                        </span>
                      </div>
                    </div>
                    <span className="post-arrow" style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>→</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
