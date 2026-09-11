/**
 * Renders the social share card from site.json in the content directory
 * (CONTENT_DIR, default ./content) to OG_OUT (default public/og.png). The
 * admin's publish step writes it straight into each build; by hand:
 *   npm run og
 *
 * A committed static asset rather than a Next metadata route: static hosts
 * derive the Content-Type from the file extension, and Next writes metadata
 * routes without one — social scrapers reject those.
 */
import sharp from "sharp";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";

const contentDir = path.resolve(process.env.CONTENT_DIR || "content");
const siteFile = path.join(contentDir, "site.json");
const site = existsSync(siteFile) ? JSON.parse(readFileSync(siteFile, "utf8")) : {};

const escapeXml = (value) =>
  String(value).replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c]);

const NAME = escapeXml(site.name || "My Blog");
const ROLE = escapeXml(site.role || "");
const TAGS = (site.keywords || []).slice(0, 3).map(escapeXml);
// Only a plain hex colour may reach the SVG attribute.
const ACCENT = /^#[0-9a-f]{3,8}$/i.test(site.accent?.light ?? "") ? site.accent.light : "#dc2626";

const tagWidth = (label) => Math.round(label.length * 11 + 40);

let x = 108;
const tags = TAGS.map((label) => {
  const width = tagWidth(label);
  const rect = `<rect x="${x}" y="390" width="${width}" height="40" rx="6" fill="none" stroke="#3f3f46"/>
  <text x="${x + width / 2}" y="416" font-size="18" fill="#a1a1aa" text-anchor="middle">${label}</text>`;
  x += width + 16;
  return rect;
}).join("\n  ");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs>
    <style>text { font-family: Helvetica, Arial, sans-serif; }</style>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(220,38,38,0.05)" stroke-width="1"/>
    </pattern>
  </defs>

  <rect width="1200" height="630" fill="#18181b"/>
  <rect width="1200" height="630" fill="url(#grid)"/>

  <rect x="80" y="150" width="4" height="180" rx="2" fill="${ACCENT}" opacity="0.5"/>

  <text x="108" y="270" font-size="88" font-weight="800" fill="#fafafa">${NAME}<tspan fill="${ACCENT}">.</tspan></text>
  <text x="108" y="330" font-size="30" fill="#a1a1aa">${ROLE}</text>

  ${tags}
</svg>`;

const out = process.env.OG_OUT || "public/og.png";
mkdirSync(path.dirname(out), { recursive: true });
await sharp(Buffer.from(svg)).png().toFile(out);
console.log(`✓ ${out} generated (1200×630)`);
