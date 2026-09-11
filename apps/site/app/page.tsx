import Link from "next/link";
import Image from "next/image";
import { getAllPosts } from "@/lib/posts";
import { formatPostDate } from "@blog-engine/ui/dates";
import { projects } from "@/lib/projects";
import { site } from "@/lib/site";
import SocialLinks from "@/components/SocialLinks";

const RECENT_POST_COUNT = 5;

export default function HomePage() {
  const recentPosts = getAllPosts().slice(0, RECENT_POST_COUNT);

  return (
    <div style={{ maxWidth: "780px", margin: "0 auto", padding: "0 1.5rem" }}>

      {/* INTRO */}
      <section style={{ padding: "4rem 0 3rem" }}>
        <div style={{ display: "flex", gap: "1.75rem", alignItems: "flex-start", flexWrap: "wrap" }}>
          {/* Avatar + socials */}
          <div style={{ flexShrink: 0 }}>
            {site.avatar && (
              <div
                style={{
                  width: "96px",
                  height: "96px",
                  borderRadius: "50%",
                  overflow: "hidden",
                  border: "2px solid var(--border-accent)",
                  background: "var(--bg-hover)",
                  marginBottom: "0.85rem",
                }}
              >
                <Image
                  src={site.avatar}
                  alt={site.name}
                  width={192}
                  height={192}
                  priority
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    objectPosition: "center 55%",
                    transform: "scale(1.15)",
                    display: "block",
                  }}
                />
              </div>
            )}
            <SocialLinks size={18} color="var(--text-dim)" gap="0.85rem" />
          </div>

          {/* Greeting + bio */}
          <div style={{ flex: 1, minWidth: "260px" }}>
            <h1 style={{ fontSize: "1.65rem", fontWeight: 700, marginBottom: "0.75rem", letterSpacing: "-0.01em" }}>
              Hi, I&apos;m {site.name}<span style={{ color: "var(--orange)" }}>.</span>
            </h1>
            {site.bio && (
              <p style={{ color: "var(--text-dim)", fontSize: "1rem", lineHeight: 1.7, maxWidth: "60ch" }}>
                {site.bio}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* RECENT POSTS */}
      <section style={{ marginBottom: "4rem" }}>
        <div className="section-header" style={{ marginBottom: "0.5rem" }}>
          <h2>Recent posts</h2>
          <Link href="/blog">all posts →</Link>
        </div>

        {recentPosts.length === 0 ? (
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", padding: "1rem 0" }}>
            No posts yet.
          </p>
        ) : (
          <div className="post-list">
            {recentPosts.map((post) => (
              <Link key={post.slug} href={`/blog/${post.slug}`} className="post-row">
                <time className="post-row-date" dateTime={post.date || undefined}>
                  {formatPostDate(post.date)}
                </time>
                <span className="post-row-title">
                  <span className="post-row-cat">[{post.category}]</span>
                  {post.title}
                </span>
                <span className="post-row-arrow" aria-hidden="true">→</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* PROJECTS */}
      {projects.length > 0 && (
      <section id="projects" style={{ marginBottom: "4rem" }}>
        <div className="section-header" style={{ marginBottom: "1.25rem" }}>
          <h2>Projects</h2>
          {site.socials.github && (
            <a href={site.socials.github} target="_blank" rel="noopener noreferrer">github →</a>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
          {projects.map((p) => (
            <article key={p.name}>
              <div style={{ display: "flex", alignItems: "baseline", gap: "0.6rem", marginBottom: "0.4rem", flexWrap: "wrap" }}>
                <h3 style={{ fontSize: "1.02rem", fontWeight: 600, color: "var(--text)", fontFamily: "var(--font-geist-mono)" }}>
                  {p.name}
                </h3>
                <span
                  className="status-pill"
                  style={{ "--status-color": p.status === "Live" ? "var(--green)" : "var(--yellow)" } as React.CSSProperties}
                >
                  {p.status.toUpperCase()}
                </span>
                {p.private && (
                  <span className="status-pill" style={{ "--status-color": "var(--orange)" } as React.CSSProperties}>
                    PRIVATE
                  </span>
                )}
              </div>
              <p style={{ color: "var(--text-dim)", fontSize: "0.95rem", lineHeight: 1.65, marginBottom: "0.55rem" }}>
                {p.desc}
              </p>
              <div style={{ display: "flex", gap: "1rem", alignItems: "center", flexWrap: "wrap", fontSize: "0.8rem" }}>
                <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                  {p.tags.map((t) => (
                    <span key={t} className="tag-pill">{t}</span>
                  ))}
                </div>
                {p.github && (
                  <a
                    href={p.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${p.name} on GitHub`}
                    style={{
                      color: "var(--text)",
                      textDecoration: "underline",
                      textUnderlineOffset: "3px",
                      fontFamily: "var(--font-geist-mono)",
                    }}
                  >
                    github ↗
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
      )}

    </div>
  );
}
