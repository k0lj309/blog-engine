import path from "node:path";

/**
 * Everything the admin persists lives under DATA_DIR (default: <repo>/data):
 *   blog.db     SQLite database
 *   media/      uploaded, re-encoded images
 *   content/    export written on publish, read by apps/site
 *   builds/     one static export per publish
 *   current ->  symlink to the live build, served by nginx
 */
export const dataDir = path.resolve(process.env.DATA_DIR || path.join(process.cwd(), "../../data"));

export const paths = {
  db: path.join(dataDir, "blog.db"),
  media: path.join(dataDir, "media"),
  content: path.join(dataDir, "content"),
  builds: path.join(dataDir, "builds"),
  current: path.join(dataDir, "current"),
  /** The public site's source, built on publish. */
  site: path.resolve(process.env.SITE_DIR || path.join(process.cwd(), "../site")),
};
