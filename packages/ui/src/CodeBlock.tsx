"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

/**
 * Code block with a copy button. The only interactive piece of the MDX
 * component set, so it is the only one that ships to the client.
 */
export default function CodeBlock({ children, ...preProps }: React.ComponentProps<"pre">) {
  const [copied, setCopied] = useState(false);
  const preRef = useRef<HTMLPreElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timeoutRef.current), []);

  const handleCopy = async () => {
    const text = preRef.current?.querySelector("code")?.innerText ?? preRef.current?.innerText ?? "";
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return; // no clipboard access (insecure context / denied) — leave the label alone
    }
    setCopied(true);
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ position: "relative" }}>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? "Code copied" : "Copy code to clipboard"}
        style={{
          position: "absolute",
          top: "0.5rem",
          right: "0.5rem",
          background: "var(--bg)",
          border: "1px solid var(--border-accent)",
          borderRadius: "4px",
          color: copied ? "var(--orange)" : "var(--text-muted)",
          fontSize: "0.7rem",
          padding: "0.2rem 0.5rem",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          gap: "0.3rem",
          transition: "color 0.15s ease",
          fontFamily: "var(--font-geist-mono), monospace",
          letterSpacing: "0.05em",
          zIndex: 1,
        }}
      >
        {copied ? <Check size={11} /> : <Copy size={11} />}
        {copied ? "copied" : "copy"}
      </button>
      {/* preProps carry rehype-pretty-code's data-language and theme variables. */}
      <pre ref={preRef} {...preProps}>{children}</pre>
    </div>
  );
}
