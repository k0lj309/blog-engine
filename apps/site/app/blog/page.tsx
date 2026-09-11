import type { Metadata } from "next";
import { getAllPosts } from "@/lib/posts";
import BlogSearch from "@/components/BlogSearch";
import { absoluteUrl, site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Blog",
  description: site.blogDescription || site.description,
  alternates: { canonical: absoluteUrl("/blog/") },
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default function BlogPage() {
  const posts = getAllPosts();
  const categories = new Set(posts.map((p) => p.category));
  const tags = new Set(posts.flatMap((p) => p.tags));

  return (
    <div style={{ maxWidth: "780px", margin: "0 auto", padding: "3.5rem 1.5rem" }}>
      <div style={{ marginBottom: "2.5rem" }}>
        <h1 style={{ fontSize: "1.85rem", fontWeight: 700, color: "var(--text)", marginBottom: "0.4rem", letterSpacing: "-0.01em" }}>
          Blog<span style={{ color: "var(--orange)" }}>.</span>
        </h1>
        {site.blogDescription && (
          <p style={{ color: "var(--text-dim)", fontSize: "0.95rem", marginBottom: "0.85rem" }}>
            {site.blogDescription}
          </p>
        )}
        <div style={{ color: "var(--text-muted)", fontSize: "0.75rem", fontFamily: "var(--font-geist-mono), monospace", letterSpacing: "0.02em" }}>
          {plural(posts.length, "post", "posts")} · {plural(categories.size, "category", "categories")} · {plural(tags.size, "tag", "tags")}
        </div>
      </div>

      <BlogSearch posts={posts} />
    </div>
  );
}
