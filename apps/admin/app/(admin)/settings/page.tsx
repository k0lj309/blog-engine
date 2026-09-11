import { desc } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import SettingsForm from "./SettingsForm";

export default async function SettingsPage() {
  await requireUser();
  const media = getDb()
    .select({ filename: schema.media.filename, alt: schema.media.alt })
    .from(schema.media)
    .orderBy(desc(schema.media.id))
    .all();
  return (
    <main className="admin-main">
      <h1>Settings</h1>
      <SettingsForm settings={getSettings()} media={media} />
    </main>
  );
}
