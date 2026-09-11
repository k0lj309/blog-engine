/** Field parsing shared by all admin forms. Every value from FormData is untrusted. */

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function str(form: FormData, key: string, max = 1000): string {
  return String(form.get(key) ?? "").trim().slice(0, max);
}

export function list(form: FormData, key: string): string[] {
  return str(form, key, 2000)
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 30);
}

/** http(s) URL or empty; anything else (javascript:, data:) is rejected. */
export function url(value: string): string | null {
  if (!value) return "";
  try {
    const u = new URL(value);
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : null;
  } catch {
    return null;
  }
}

/** A plausible email address or empty; not exhaustive RFC 5322, just a sanity check. */
export function email(value: string): string | null {
  if (!value) return "";
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? value : null;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
