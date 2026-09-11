import { getUser } from "@/lib/auth";
import { getBuild } from "@/lib/publish";

/** Build status + log, polled by the publish page while a build runs. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getUser())) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const build = getBuild(Number((await params).id));
  if (!build) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(
    { id: build.id, status: build.status, log: build.log, dir: build.dir },
    { headers: { "Cache-Control": "no-store" } },
  );
}
