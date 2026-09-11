import GithubSlugger from "github-slugger";

export type HeadingItem = { level: number; text: string; id: string };

/** Strips markdown syntax so heading text reads as plain prose. */
export function headingTextFromMarkdown(markdown: string): string {
  return markdown
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/[`*_~]/g, "")
    .trim();
}

/**
 * Extracts h2–h4 headings for the table of contents.
 *
 * IDs come from GithubSlugger — the same algorithm `rehype-slug` uses when it
 * stamps ids onto the rendered headings, including its `-1`, `-2` suffixes for
 * duplicate titles.
 *
 * The dedupe counter is shared state, so this must feed the slugger *every*
 * heading rehype-slug sees (h1–h6, ATX and setext) even though only h2–h4 end
 * up in the TOC. Skipping any of them desynchronises the suffixes and the TOC
 * starts linking to the wrong heading.
 */
export function extractHeadings(content: string): HeadingItem[] {
  const slugger = new GithubSlugger();
  const headings: HeadingItem[] = [];
  const lines = content.split("\n");
  let fence: string | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    const fenceMatch = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
      if (fence === null) fence = marker;
      else if (fence === marker) fence = null;
      continue;
    }
    if (fence !== null) continue;

    let level: number | null = null;
    let raw: string | null = null;

    const atx = line.match(/^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (atx) {
      level = atx[1].length;
      raw = atx[2];
    } else if (line.trim() && /^\s{0,3}(=+|-+)\s*$/.test(lines[i + 1] ?? "")) {
      // Setext heading: text underlined with = (h1) or - (h2).
      level = lines[i + 1].trim().startsWith("=") ? 1 : 2;
      raw = line;
      i++; // the underline is not content
    }

    if (level === null || raw === null) continue;

    const id = slugger.slug(headingTextFromMarkdown(raw));
    if (level >= 2 && level <= 4) {
      headings.push({ level, text: headingTextFromMarkdown(raw), id });
    }
  }

  return headings;
}
