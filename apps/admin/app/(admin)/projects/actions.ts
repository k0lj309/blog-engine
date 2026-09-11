"use server";

import { revalidatePath } from "next/cache";
import { eq, max } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { getProjects } from "@/lib/settings";
import { list, str, url } from "@/lib/validate";

export type ProjectState = { error?: string; saved?: number };

function parse(form: FormData) {
  const name = str(form, "name", 100);
  const github = url(str(form, "github", 300));
  if (!name) return { error: "Name is required." } as const;
  if (github === null) return { error: "GitHub link must be an http(s) URL." } as const;
  return {
    values: {
      name,
      desc: str(form, "desc", 1000),
      tags: list(form, "tags"),
      status: str(form, "status") === "Live" ? ("Live" as const) : ("WIP" as const),
      private: form.get("private") === "on",
      github: github || null,
    },
  };
}

export async function addProject(_prev: ProjectState, form: FormData): Promise<ProjectState> {
  await requireUser();
  const parsed = parse(form);
  if ("error" in parsed) return { error: parsed.error };
  const db = getDb();
  const [{ top }] = db.select({ top: max(schema.projects.position) }).from(schema.projects).all();
  db.insert(schema.projects).values({ ...parsed.values, position: (top ?? -1) + 1 }).run();
  revalidatePath("/projects");
  return { saved: Date.now() };
}

export async function updateProject(id: number, _prev: ProjectState, form: FormData): Promise<ProjectState> {
  await requireUser();
  const parsed = parse(form);
  if ("error" in parsed) return { error: parsed.error };
  getDb().update(schema.projects).set(parsed.values).where(eq(schema.projects.id, id)).run();
  revalidatePath("/projects");
  return { saved: Date.now() };
}

export async function deleteProject(id: number): Promise<void> {
  await requireUser();
  getDb().delete(schema.projects).where(eq(schema.projects.id, id)).run();
  revalidatePath("/projects");
}

/** Swaps a project with its neighbour and renumbers positions 0..n. */
export async function moveProject(id: number, direction: -1 | 1): Promise<void> {
  await requireUser();
  const ordered = getProjects();
  const i = ordered.findIndex((p) => p.id === id);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= ordered.length) return;
  [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
  const db = getDb();
  db.transaction((tx) => {
    ordered.forEach((p, position) => tx.update(schema.projects).set({ position }).where(eq(schema.projects.id, p.id)).run());
  });
  revalidatePath("/projects");
}
