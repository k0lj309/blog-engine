"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { publish } from "./actions";

type BuildState = { id: number; status: string; log: string };

const POLL_MS = 1000;

export default function BuildLog({ latest, running }: { latest: BuildState | null; running: boolean }) {
  const router = useRouter();
  const [build, setBuild] = useState<BuildState | null>(latest);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const logRef = useRef<HTMLPreElement>(null);
  const active = build?.status === "running";

  useEffect(() => {
    if (!active || !build) return;
    const timer = setInterval(async () => {
      const res = await fetch(`/api/builds/${build.id}`, { cache: "no-store" });
      if (!res.ok) return;
      const next: BuildState = await res.json();
      setBuild(next);
      if (next.status !== "running") router.refresh();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [active, build, router]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [build?.log]);

  return (
    <>
      <div className="row" style={{ marginBottom: "1rem" }}>
        <button
          className="btn btn-primary"
          disabled={starting || active || running}
          onClick={async () => {
            setStarting(true);
            setError(null);
            const result = await publish();
            setStarting(false);
            if (result.error) setError(result.error);
            if (result.buildId) setBuild({ id: result.buildId, status: "running", log: "" });
          }}
        >
          {active ? "Publishing…" : "Publish now"}
        </button>
        {error && <span className="error" style={{ margin: 0 }}>{error}</span>}
        {build && <span className={`badge badge-${build.status}`}>build #{build.id}: {build.status}</span>}
      </div>
      {build && <pre ref={logRef} className="log">{build.log || "Starting…"}</pre>}
    </>
  );
}
