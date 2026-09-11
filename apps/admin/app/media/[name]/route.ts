import fs from "node:fs/promises";
import path from "node:path";
import { getUser } from "@/lib/auth";
import { MEDIA_NAME_RE, mimeForName } from "@/lib/media";
import { paths } from "@/lib/paths";

/** Serves uploads to the admin UI (editor preview, media grid). Not public. */
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  if (!(await getUser())) return new Response("Unauthorized", { status: 401 });
  const { name } = await params;
  if (!MEDIA_NAME_RE.test(name)) return new Response("Not found", { status: 404 });

  try {
    const data = await fs.readFile(path.join(paths.media, name));
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": mimeForName(name),
        "Cache-Control": "private, max-age=3600",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
