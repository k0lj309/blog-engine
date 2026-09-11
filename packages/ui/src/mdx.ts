import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import rehypePrettyCode, { type Options as PrettyCodeOptions } from "rehype-pretty-code";
import { Callout, PostImage, FlagBox, Technique, ThreatLevel, Cmd, Pipeline, Step, Pre, H2, H3, H4 } from "./MDXComponents";

/**
 * The single MDX configuration shared by the public site and the admin
 * preview, so a preview renders exactly like the published post.
 */
export const mdxComponents = {
  Callout,
  PostImage,
  FlagBox,
  Technique,
  ThreatLevel,
  Cmd,
  Pipeline,
  Step,
  pre: Pre,
  h2: H2,
  h3: H3,
  h4: H4,
};

/**
 * Syntax highlighting runs at build time (Shiki), so it ships no client JS.
 * Both themes are emitted as CSS variables and swapped by `data-theme` in
 * globals.css; the block background stays `--code-bg` from the design system.
 */
const prettyCodeOptions: PrettyCodeOptions = {
  theme: { light: "github-light", dark: "gruvbox-dark-hard" },
  keepBackground: false,
  defaultLang: "plaintext",
};

export const mdxOptions = {
  mdxOptions: {
    remarkPlugins: [remarkGfm],
    // Stamps ids on headings using the same slugger the TOC uses.
    rehypePlugins: [
      rehypeSlug,
      [rehypePrettyCode, prettyCodeOptions] as [typeof rehypePrettyCode, PrettyCodeOptions],
    ],
  },
};
