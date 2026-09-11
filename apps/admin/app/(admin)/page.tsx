import { count } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  await requireUser();
  const [{ n }] = getDb().select({ n: count() }).from(schema.posts).all();
  return (
    <main className="admin-main">
      <h1>Dashboard</h1>
      <p className="muted">{n} posts</p>
    </main>
  );
}
