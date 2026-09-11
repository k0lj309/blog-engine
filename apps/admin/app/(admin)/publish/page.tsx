import fs from "node:fs";
import path from "node:path";
import { requireUser } from "@/lib/auth";
import { paths } from "@/lib/paths";
import { currentBuildDir, getBuild, recentBuilds } from "@/lib/publish";
import { rollback } from "./actions";
import BuildLog from "./BuildLog";

const time = (ms: number | null) => (ms ? new Date(ms).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "medium" }) : "—");
const duration = (a: number, b: number | null) => (b ? `${Math.round((b - a) / 1000)}s` : "");

export default async function PublishPage() {
  await requireUser();
  const builds = recentBuilds();
  const current = currentBuildDir();
  const latest = builds[0] ? getBuild(builds[0].id)! : null;
  const exists = (dir: string | null) => !!dir && fs.existsSync(path.join(paths.builds, dir));

  return (
    <main className="admin-main">
      <h1>Publish</h1>
      <p className="muted" style={{ marginBottom: "1rem" }}>
        Exports published posts, settings and projects, builds the static site and switches the live version atomically.
        Live build: <code>{current ?? "none yet"}</code>
      </p>
      <BuildLog
        latest={latest && { id: latest.id, status: latest.status, log: latest.log }}
        running={builds.some((b) => b.status === "running")}
      />

      <h2>History</h2>
      <table className="table">
        <thead>
          <tr><th>#</th><th>Started</th><th>Duration</th><th>Status</th><th>Build</th><th></th></tr>
        </thead>
        <tbody>
          {builds.map((b) => (
            <tr key={b.id}>
              <td>{b.id}</td>
              <td className="muted">{time(b.startedAt)}</td>
              <td className="muted">{duration(b.startedAt, b.finishedAt)}</td>
              <td><span className={`badge badge-${b.status}`}>{b.status}</span></td>
              <td className="muted"><code>{b.dir ?? "—"}</code>{b.dir && b.dir === current && " (live)"}</td>
              <td>
                {b.dir && b.dir !== current && exists(b.dir) && (
                  <form action={rollback.bind(null, b.dir)}>
                    <button className="btn btn-sm">Roll back to this</button>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
