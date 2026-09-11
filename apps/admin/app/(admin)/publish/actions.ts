"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { rollbackTo, startPublish } from "@/lib/publish";

export type PublishState = { error?: string; buildId?: number };

export async function publish(): Promise<PublishState> {
  await requireUser();
  const buildId = startPublish();
  revalidatePath("/publish");
  return buildId === null ? { error: "A build is already running." } : { buildId };
}

export async function rollback(dir: string): Promise<void> {
  await requireUser();
  rollbackTo(dir);
  revalidatePath("/publish");
}
