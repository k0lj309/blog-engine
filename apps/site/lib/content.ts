import fs from "fs";
import path from "path";

/**
 * Root of everything the site renders. Defaults to the bundled sample content;
 * the admin's publish step points it at its own export via CONTENT_DIR.
 */
export const contentDir = path.resolve(process.env.CONTENT_DIR || path.join(process.cwd(), "content"));

export function readContentJson<T>(filename: string, fallback: T): T {
  const file = path.join(contentDir, filename);
  if (!fs.existsSync(file)) return fallback;
  return JSON.parse(fs.readFileSync(file, "utf8")) as T;
}
