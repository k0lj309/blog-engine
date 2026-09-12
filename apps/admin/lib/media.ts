import "server-only";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp, { type Metadata } from "sharp";
import { paths } from "./paths";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
/** Decompression-bomb guard: refuse images above ~50 megapixels. */
const MAX_PIXELS = 50_000_000;

/**
 * The allowlist is checked against what sharp actually decodes, not the
 * client-supplied MIME type or extension, so an SVG or HTML file renamed to
 * .png is rejected.
 */
const formats = {
  png: { ext: "png", mime: "image/png" },
  jpeg: { ext: "jpg", mime: "image/jpeg" },
  webp: { ext: "webp", mime: "image/webp" },
  gif: { ext: "gif", mime: "image/gif" },
} as const;

type Format = keyof typeof formats;

export const MEDIA_NAME_RE = /^[a-f0-9]{24}\.(png|jpg|webp|gif)$/;

export const mimeForName = (name: string) =>
  Object.values(formats).find((f) => name.endsWith(`.${f.ext}`))?.mime ?? "application/octet-stream";

export type StoredMedia = { filename: string; mime: string; size: number; width: number; height: number };

export async function storeUpload(file: File): Promise<StoredMedia> {
  if (file.size === 0) throw new Error("Empty file.");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error(`File is larger than ${MAX_UPLOAD_BYTES / 1024 / 1024} MB.`);

  const input = Buffer.from(await file.arrayBuffer());
  let meta: Metadata;
  try {
    meta = await sharp(input, { limitInputPixels: MAX_PIXELS }).metadata();
  } catch {
    throw new Error("Not a supported image.");
  }
  const format = meta.format as Format | undefined;
  if (!format || !(format in formats)) throw new Error("Only PNG, JPEG, WebP and GIF are allowed.");

  // Re-encode from decoded pixels: drops EXIF/GPS and any payload smuggled
  // into chunks or trailing bytes. rotate() bakes in the EXIF orientation first.
  const pipeline = sharp(input, { limitInputPixels: MAX_PIXELS, animated: format === "gif" || format === "webp" }).rotate();
  const output = await {
    png: () => pipeline.png({ compressionLevel: 9 }),
    jpeg: () => pipeline.jpeg({ quality: 85, mozjpeg: true }),
    webp: () => pipeline.webp({ quality: 85 }),
    gif: () => pipeline.gif(),
  }[format]().toBuffer({ resolveWithObject: true });

  const { ext, mime } = formats[format];
  const filename = `${crypto.randomBytes(12).toString("hex")}.${ext}`;
  fs.mkdirSync(paths.media, { recursive: true });
  fs.writeFileSync(path.join(paths.media, filename), output.data, { flag: "wx" });

  return {
    filename,
    mime,
    size: output.info.size,
    width: output.info.width,
    // For animated output, output.info.height is every frame stacked — the
    // single-frame height is meta.pageHeight where sharp reports it, else
    // just meta.height (pageHeight is undefined for at least some GIFs).
    height: meta.pageHeight ?? meta.height ?? output.info.height,
  };
}

export function removeStored(filename: string): void {
  if (!MEDIA_NAME_RE.test(filename)) return;
  fs.rmSync(path.join(paths.media, filename), { force: true });
}
