import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export async function GET() {
  await requireUser();
  const body = JSON.stringify(getSettings(), null, 2);
  return new Response(body, {
    headers: {
      "content-type": "application/json",
      "content-disposition": "attachment; filename=\"profile.json\"",
    },
  });
}
