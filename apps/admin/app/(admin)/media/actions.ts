"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { removeStored, storeUpload } from "@/lib/media";
import { str } from "@/lib/validate";

export type UploadState = { error?: string; uploaded?: number };

export async function uploadMedia(_prev: UploadState, form: FormData): Promise<UploadState> {
  await requireUser();
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return { error: "Choose at least one image." };

  const errors: string[] = [];
  let uploaded = 0;
  for (const file of files) {
    try {
      const stored = await storeUpload(file);
      getDb().insert(schema.media).values({ ...stored, alt: str(form, "alt", 300) }).run();
      uploaded++;
    } catch (err) {
      errors.push(`${file.name}: ${err instanceof Error ? err.message : "upload failed"}`);
    }
  }
  revalidatePath("/media");
  return { uploaded, error: errors.length ? errors.join(" ") : undefined };
}

export type PastedImage = { filename: string } | { error: string };

/** Used by the post editor's paste-to-upload; a single file, no alt text yet. */
export async function uploadPastedImage(file: File): Promise<PastedImage> {
  await requireUser();
  try {
    const stored = await storeUpload(file);
    getDb().insert(schema.media).values({ ...stored, alt: "" }).run();
    revalidatePath("/media");
    return { filename: stored.filename };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "upload failed" };
  }
}

export async function updateAlt(id: number, form: FormData): Promise<void> {
  await requireUser();
  getDb().update(schema.media).set({ alt: str(form, "alt", 300) }).where(eq(schema.media.id, id)).run();
  revalidatePath("/media");
}

export async function deleteMedia(id: number): Promise<void> {
  await requireUser();
  const row = getDb().delete(schema.media).where(eq(schema.media.id, id)).returning().get();
  if (row) removeStored(row.filename);
  revalidatePath("/media");
}
