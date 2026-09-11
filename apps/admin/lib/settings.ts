import "server-only";
import { asc, inArray } from "drizzle-orm";
import { getDb, schema } from "./db";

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

export function getProjects() {
  return getDb().select().from(schema.projects).orderBy(asc(schema.projects.position), asc(schema.projects.id)).all();
}
