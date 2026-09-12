import "server-only";
import { asc, inArray } from "drizzle-orm";
import { getDb, schema } from "./db";
import { MEDIA_NAME_RE } from "./media";

/**
 * Mirrors SiteSettings in apps/site/lib/site.ts — site.json is the contract
 * between the two apps, so keep both in step.
 */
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
  socials: { github?: string; mastodon?: string; linkedin?: string; x?: string; bluesky?: string; email?: string };
};

export const defaultSettings: SiteSettings = {
  name: "My Blog",
  title: "My Blog",
  role: "",
  description: "",
  bio: "",
  blogDescription: "",
  keywords: [],
  url: "http://localhost:8080",
  locale: "en_US",
  avatar: "",
  accent: { light: "#dc2626", dark: "#fb4934" },
  socials: {},
};

const keys = Object.keys(defaultSettings) as (keyof SiteSettings)[];

export function getSettings(): SiteSettings {
  const rows = getDb().select().from(schema.settings).where(inArray(schema.settings.key, keys)).all();
  const stored = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return { ...defaultSettings, ...stored } as SiteSettings;
}

export function saveSettings(values: Partial<SiteSettings>): void {
  const db = getDb();
  db.transaction((tx) => {
    for (const [key, value] of Object.entries(values)) {
      if (!keys.includes(key as keyof SiteSettings)) continue;
      tx.insert(schema.settings)
        .values({ key, value })
        .onConflictDoUpdate({ target: schema.settings.key, set: { value } })
        .run();
    }
  });
}

const HEX_RE = /^#[0-9a-f]{6}$/i;
const SOCIAL_URL_KEYS = ["github", "mastodon", "linkedin", "x", "bluesky"] as const;

function isHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Validates a profile export (see the export route) before saving it —
 * the same rules the settings form enforces field-by-field, applied to the
 * whole JSON blob at once since an import replaces everything together.
 */
export function parseImportedSettings(data: unknown): { error: string } | { settings: SiteSettings } {
  if (typeof data !== "object" || data === null) return { error: "Not a valid settings file." };
  const d = data as Record<string, unknown>;

  const name = typeof d.name === "string" ? d.name.trim().slice(0, 80) : "";
  if (!name) return { error: "Name is required." };

  const url = typeof d.url === "string" ? d.url.trim().replace(/\/$/, "") : "";
  if (!isHttpUrl(url)) return { error: "Site URL must be a full http(s) URL." };

  const locale = typeof d.locale === "string" ? d.locale.trim() : "";
  if (!/^[a-z]{2}(_[A-Z]{2})?$/.test(locale)) return { error: "Locale must look like en_US." };

  const accent = (d.accent && typeof d.accent === "object" ? d.accent : {}) as { light?: unknown; dark?: unknown };
  const light = typeof accent.light === "string" ? accent.light : "";
  const dark = typeof accent.dark === "string" ? accent.dark : "";
  if (!HEX_RE.test(light) || !HEX_RE.test(dark)) return { error: "Accent colours must be #rrggbb." };

  const avatar = typeof d.avatar === "string" ? d.avatar : "";
  if (avatar && !MEDIA_NAME_RE.test(avatar.replace(/^\/media\//, ""))) {
    return { error: "Avatar must be a /media/... path from an export, or blank." };
  }

  const rawSocials = (d.socials && typeof d.socials === "object" ? d.socials : {}) as Record<string, unknown>;
  const socials: SiteSettings["socials"] = {};
  for (const key of SOCIAL_URL_KEYS) {
    const value = rawSocials[key];
    if (typeof value !== "string" || !value) continue;
    if (!isHttpUrl(value)) return { error: `Social link "${key}" must be an http(s) URL.` };
    socials[key] = value;
  }
  const contactEmail = rawSocials.email;
  if (typeof contactEmail === "string" && contactEmail) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) return { error: "Contact email must be a valid address." };
    socials.email = contactEmail;
  }

  const keywords = Array.isArray(d.keywords)
    ? d.keywords.filter((k): k is string => typeof k === "string").slice(0, 30)
    : [];

  const str = (key: string, max: number) => (typeof d[key] === "string" ? (d[key] as string).trim().slice(0, max) : "");

  return {
    settings: {
      name,
      title: str("title", 150) || name,
      role: str("role", 150),
      description: str("description", 500),
      bio: str("bio", 2000),
      blogDescription: str("blogDescription", 300),
      keywords,
      url,
      locale,
      avatar,
      accent: { light, dark },
      socials,
    },
  };
}

export function getProjects() {
  return getDb().select().from(schema.projects).orderBy(asc(schema.projects.position), asc(schema.projects.id)).all();
}
