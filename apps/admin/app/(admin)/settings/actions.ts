"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { parseImportedSettings, saveSettings } from "@/lib/settings";
import { MEDIA_NAME_RE } from "@/lib/media";
import { email, list, str, url } from "@/lib/validate";

export type SettingsState = { error?: string; saved?: number };
const MAX_IMPORT_BYTES = 100_000;

const HEX_RE = /^#[0-9a-f]{6}$/i;

export async function updateSettings(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  await requireUser();

  const siteUrl = url(str(form, "url", 300));
  const github = url(str(form, "github", 300));
  const mastodon = url(str(form, "mastodon", 300));
  const linkedin = url(str(form, "linkedin", 300));
  const x = url(str(form, "x", 300));
  const bluesky = url(str(form, "bluesky", 300));
  const contactEmail = email(str(form, "email", 300));
  if (!siteUrl) return { error: "Site URL must be a full http(s) URL." };
  if (github === null || mastodon === null || linkedin === null || x === null || bluesky === null) {
    return { error: "Social links must be http(s) URLs." };
  }
  if (contactEmail === null) return { error: "Email must be a valid address." };

  const light = str(form, "accentLight", 7);
  const dark = str(form, "accentDark", 7);
  if (!HEX_RE.test(light) || !HEX_RE.test(dark)) return { error: "Accent colours must be #rrggbb." };

  const locale = str(form, "locale", 10);
  if (!/^[a-z]{2}(_[A-Z]{2})?$/.test(locale)) return { error: "Locale must look like en_US." };

  const avatar = str(form, "avatar", 100);
  if (avatar && !MEDIA_NAME_RE.test(avatar)) return { error: "Pick the avatar from uploaded media." };

  const name = str(form, "name", 80);
  if (!name) return { error: "Name is required." };

  saveSettings({
    name,
    title: str(form, "title", 150) || name,
    role: str(form, "role", 150),
    description: str(form, "description", 500),
    bio: str(form, "bio", 2000),
    blogDescription: str(form, "blogDescription", 300),
    keywords: list(form, "keywords"),
    url: siteUrl.replace(/\/$/, ""),
    locale,
    avatar: avatar ? `/media/${avatar}` : "",
    accent: { light, dark },
    socials: {
      ...(github && { github }),
      ...(mastodon && { mastodon }),
      ...(linkedin && { linkedin }),
      ...(x && { x }),
      ...(bluesky && { bluesky }),
      ...(contactEmail && { email: contactEmail }),
    },
  });
  revalidatePath("/settings");
  return { saved: Date.now() };
}

export async function importSettings(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  await requireUser();

  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a profile.json file to import." };
  if (file.size > MAX_IMPORT_BYTES) return { error: "That file is too large to be a profile export." };

  let data: unknown;
  try {
    data = JSON.parse(await file.text());
  } catch {
    return { error: "That file isn't valid JSON." };
  }

  const result = parseImportedSettings(data);
  if ("error" in result) return { error: result.error };

  saveSettings(result.settings);
  revalidatePath("/settings");
  return { saved: Date.now() };
}
