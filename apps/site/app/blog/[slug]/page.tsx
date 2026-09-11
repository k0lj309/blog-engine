import { getPostBySlug, getAllPosts } from "@/lib/posts";
import { MDXRemote } from "next-mdx-remote/rsc";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { mdxComponents, mdxOptions } from "@blog-engine/ui/mdx";
import PostByline from "@/components/PostByline";
import TableOfContents from "@/components/TableOfContents";
import { extractHeadings } from "@blog-engine/ui/headings";
import { formatPostDate } from "@blog-engine/ui/dates";
import { absoluteUrl, site } from "@/lib/site";

type Props = {
  params: Promise<{ slug: string }>;
};

/**
 * Only the slugs from generateStaticParams() exist. Note this does not change
 * `next dev`, which still answers an unknown slug with a 500 under
 * `output: export`; in production there is no server, so unknown URLs are the
 * web server's job and it serves the exported `404.html`.
 */
export const dynamicParams = false;

/**
 * `output: export` refuses an empty list here, which a fresh blog with no
 * posts yet would hit. The placeholder renders notFound() and the publish
 * step drops its directory from the export.
 */
const EMPTY_BLOG_PLACEHOLDER = "__empty";

export async function generateStaticParams() {
  const slugs = getAllPosts().map((p) => ({ slug: p.slug }));
  return slugs.length > 0 ? slugs : [{ slug: EMPTY_BLOG_PLACEHOLDER }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return { title: "Not Found" };

  const url = absoluteUrl(`/blog/${post.slug}/`);
  return {
    title: post.title,
    description: post.description,
    keywords: post.tags,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.description,
      url,
      publishedTime: post.date || undefined,
      tags: post.tags,
      siteName: site.name,
      images: [{ url: "/og.png", width: 1200, height: 630, alt: site.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
      images: ["/og.png"],
    },
  };
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) notFound();

  const headings = extractHeadings(post.content);

  return (
    <div style={{ maxWidth: "780px", margin: "0 auto", padding: "3rem 1.5rem" }}>
      {/* Back link */}
      <div style={{ marginBottom: "2rem", fontSize: "0.85rem" }}>
        <Link href="/blog" style={{ color: "var(--text-muted)" }}>
          ← All posts
        </Link>
      </div>

      <PostByline />

      {/* Header */}
      <header style={{ marginBottom: "2.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.85rem", fontSize: "0.78rem", color: "var(--text-muted)" }}>
          <span style={{ fontFamily: "var(--font-geist-mono)", letterSpacing: "0.03em" }}>
            [{post.category}]
          </span>
          <span>·</span>
          <time dateTime={post.date || undefined}>{formatPostDate(post.date)}</time>
          <span>·</span>
          <span style={{ fontFamily: "var(--font-geist-mono)" }}>{post.readingTime} min read</span>
        </div>
        <h1
          style={{
            fontSize: "clamp(1.75rem, 4vw, 2.4rem)",
            fontWeight: 800,
            color: "var(--text)",
            lineHeight: 1.2,
            marginBottom: "1rem",
          }}
        >
          {post.title}
        </h1>
        {post.description && (
          <p style={{ color: "var(--text)", fontSize: "1rem", lineHeight: 1.7 }}>
            {post.description}
          </p>
        )}
        {post.tags.length > 0 && (
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginTop: "1.25rem" }}>
            {post.tags.map((tag) => (
              <span key={tag} className="tag-pill">#{tag}</span>
            ))}
          </div>
        )}
      </header>

      <hr style={{ border: "none", borderTop: "1px solid var(--border)", marginBottom: "2.5rem" }} />

      <TableOfContents headings={headings} />

      {/* Content */}
      <article className="prose">
        <MDXRemote source={post.content} components={mdxComponents} options={mdxOptions} />
      </article>

      {/* Back */}
      <div style={{ marginTop: "4rem", paddingTop: "2rem", borderTop: "1px solid var(--border)" }}>
        <Link
          href="/blog"
          style={{
            color: "var(--text-dim)",
            fontSize: "0.875rem",
            display: "inline-flex",
            alignItems: "center",
            gap: "0.4rem",
          }}
        >
          ← back to blog
        </Link>
      </div>
    </div>
  );
}
