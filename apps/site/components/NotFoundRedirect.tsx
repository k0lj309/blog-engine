"use client";

import { useEffect, useState } from "react";

/**
 * One play-through of the neuralyzer GIF (68 frames, measured from the file's
 * frame delays). The GIF loops forever, so this is what "when it finishes"
 * means — keep the two in sync if the GIF is ever swapped out.
 */
const GIF_DURATION_MS = 5460;

export default function NotFoundRedirect() {
  const [secondsLeft, setSecondsLeft] = useState(Math.round(GIF_DURATION_MS / 1000));

  useEffect(() => {
    const tick = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    // A full navigation, not router.replace(): the web server hands this page
    // out for arbitrary unknown URLs, so the client router has no matching
    // route state to navigate from. replace() also keeps the dead URL out of
    // the back-button history.
    const redirect = setTimeout(() => window.location.replace("/"), GIF_DURATION_MS);

    return () => {
      clearInterval(tick);
      clearTimeout(redirect);
    };
  }, []);

  return (
    <p
      aria-live="polite"
      style={{
        marginTop: "2rem",
        color: "var(--text-muted)",
        fontFamily: "var(--font-geist-mono), monospace",
        fontSize: "0.75rem",
        letterSpacing: "0.04em",
      }}
    >
      memory wipe in {secondsLeft}s
    </p>
  );
}
