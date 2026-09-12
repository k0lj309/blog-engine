/**
 * Renders app/icon.svg from site.json in the content directory (CONTENT_DIR,
 * default ./content), so the favicon always matches whatever name/accent is
 * configured. The admin's publish step runs this before `next build`, since
 * (unlike og.png) Next.js's icon convention is read during the build itself.
 *   npm run icon
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const contentDir = path.resolve(process.env.CONTENT_DIR || "content");
const siteFile = path.join(contentDir, "site.json");
const site = existsSync(siteFile) ? JSON.parse(readFileSync(siteFile, "utf8")) : {};

const escapeXml = (value) =>
  String(value).replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c]);

const rawLetter = (site.name || "M").trim().charAt(0) || "M";
const LETTER = escapeXml(rawLetter.toUpperCase());
// Only a plain hex colour may reach the SVG attribute.
const ACCENT = /^#[0-9a-f]{3,8}$/i.test(site.accent?.light ?? "") ? site.accent.light : "#dc2626";

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="7" fill="#18181b"/>
  <text x="16" y="22" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="18" font-weight="700" fill="#fafafa" text-anchor="middle">${LETTER}</text>
  <circle cx="23" cy="22" r="2.2" fill="${ACCENT}"/>
</svg>
`;

const out = process.env.ICON_OUT || "app/icon.svg";
mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, svg);
console.log(`✓ ${out} generated (favicon letter: ${LETTER})`);
