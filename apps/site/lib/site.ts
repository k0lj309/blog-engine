import { readContentJson } from "./content";

export type Socials = {
  github?: string;
  mastodon?: string;
  linkedin?: string;
  x?: string;
  bluesky?: string;
  email?: string;
};

export type SiteSettings = {
  name: string;
  title: string;
  role: string;
  description: string;
  bio: string;
  blogDescription: string;
  keywords: string[];
  url: string;
  locale: string;
  avatar: string;
  accent: { light: string; dark: string };
  socials: Socials;
};

const defaults: SiteSettings = {
  name: "My Blog",
  title: "My Blog",
  role: "",
  description: "",
  bio: "",
  blogDescription: "",
  keywords: [],
  url: "http://localhost:3000",
  locale: "en_US",
  avatar: "",
  accent: { light: "#dc2626", dark: "#fb4934" },
  socials: {},
};

const fromFile = readContentJson<Partial<SiteSettings>>("site.json", {});

/**
 * Single source of truth for site-wide identity and URLs, loaded from
 * `site.json` in the content directory. NEXT_PUBLIC_SITE_URL, when set at
 * build time, overrides the URL (canonical URLs, OpenGraph and the sitemap).
 */
export const site: SiteSettings = {
  ...defaults,
  ...fromFile,
  accent: { ...defaults.accent, ...fromFile.accent },
  socials: { ...fromFile.socials },
  url: (process.env.NEXT_PUBLIC_SITE_URL || fromFile.url || defaults.url).replace(/\/$/, ""),
};

export function absoluteUrl(pathname: string): string {
  return `${site.url}${pathname.startsWith("/") ? pathname : `/${pathname}`}`;
}
