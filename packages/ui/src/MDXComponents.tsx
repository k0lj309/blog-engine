import Image from "next/image";
import {
  AlertTriangle,
  Info,
  CheckCircle,
  XCircle,
  Terminal,
  Flag,
  Shield,
  Target,
  Zap,
  BookOpen,
  Link as LinkIcon,
  Bug,
  Lock,
  Unlock,
  Eye,
  Search,
  Download,
  ExternalLink,
} from "lucide-react";
import CodeBlock from "./CodeBlock";

/**
 * MDX building blocks for blog posts. These are server components on purpose —
 * only `Pre` (re-exported from CodeBlock) needs client-side JS.
 */

// Callout-Boxen für Blog Posts
type CalloutType = "info" | "warning" | "success" | "danger" | "tip" | "flag";

/** Tinted background derived from the accent, so both themes stay in sync. */
const tint = (color: string, percent = 6) => `color-mix(in srgb, ${color} ${percent}%, transparent)`;

const calloutStyles: Record<CalloutType, { accent: string; icon: React.ReactNode }> = {
  info: { accent: "var(--cyan)", icon: <Info size={16} /> },
  warning: { accent: "var(--yellow)", icon: <AlertTriangle size={16} /> },
  success: { accent: "var(--green)", icon: <CheckCircle size={16} /> },
  danger: { accent: "var(--red)", icon: <XCircle size={16} /> },
  tip: { accent: "var(--orange)", icon: <Zap size={16} /> },
  flag: { accent: "var(--red)", icon: <Flag size={16} /> },
};

export function Callout({
  type = "info",
  title,
  children,
}: {
  type?: CalloutType;
  title?: string;
  children: React.ReactNode;
}) {
  const { accent, icon } = calloutStyles[type];
  return (
    <div
      style={{
        border: `1px solid ${tint(accent, 40)}`,
        borderLeft: `3px solid ${accent}`,
        background: tint(accent, type === "flag" ? 9 : 6),
        borderRadius: "6px",
        padding: "1rem 1.25rem",
        margin: "1.5rem 0",
      }}
    >
      {title && (
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: accent, marginBottom: "0.5rem", fontWeight: 700, fontSize: "0.85rem" }}>
          {icon}
          {title}
        </div>
      )}
      <div style={{ color: "var(--text-dim)", fontSize: "0.9rem" }}>{children}</div>
    </div>
  );
}

// Post-Bild mit Caption
/**
 * `width` (px, as a string — MDX props are strings only) caps the display
 * width, so small images and GIFs aren't upscaled into a blur.
 */
export function PostImage({ src, alt, caption, width }: { src: string; alt: string; caption?: string; width?: string }) {
  const maxWidth = width ? `${Number(width)}px` : "100%";
  return (
    <figure style={{ margin: "2rem 0" }}>
      <div style={{ position: "relative", width: "100%", maxWidth, margin: "0 auto", borderRadius: "6px", overflow: "hidden", border: "1px solid var(--border-accent)" }}>
        <Image
          src={src}
          alt={alt}
          width={900}
          height={500}
          style={{ width: "100%", height: "auto", display: "block" }}
        />
      </div>
      {caption && (
        <figcaption style={{ color: "var(--text-muted)", fontSize: "0.78rem", textAlign: "center", marginTop: "0.5rem" }}>
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

// Flag Box (für CTF Writeups)
export function FlagBox({ flag }: { flag: string }) {
  return (
    <div
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--red)",
        borderRadius: "6px",
        padding: "1rem 1.25rem",
        margin: "1.5rem 0",
        display: "flex",
        alignItems: "center",
        gap: "0.75rem",
      }}
    >
      <Flag size={18} style={{ color: "var(--red)", flexShrink: 0 }} />
      <div>
        <div style={{ color: "var(--text-muted)", fontSize: "0.7rem", letterSpacing: "0.1em", marginBottom: "0.2rem" }}>FLAG</div>
        <code style={{ color: "var(--orange)", fontSize: "0.9rem", letterSpacing: "0.05em" }}>{flag}</code>
      </div>
    </div>
  );
}

// MITRE ATT&CK Technique Badge
export function Technique({ id, name }: { id: string; name: string }) {
  return (
    <a
      href={`https://attack.mitre.org/techniques/${id.replace(".", "/")}/`}
      target="_blank"
      rel="noopener noreferrer"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.4rem",
        background: "var(--bg-card)",
        border: "1px solid var(--cyan)",
        color: "var(--cyan)",
        fontSize: "0.75rem",
        padding: "0.2rem 0.6rem",
        borderRadius: "3px",
        margin: "0 0.2rem",
        fontFamily: "var(--font-geist-mono), monospace",
        textDecoration: "none",
      }}
    >
      <Shield size={11} />
      {id} — {name}
    </a>
  );
}

// Threat Level Badge
const threatColors = {
  critical: "var(--red)",
  high: "var(--yellow)",
  medium: "var(--cyan)",
  low: "var(--text-dim)",
} as const;

export function ThreatLevel({ level }: { level: keyof typeof threatColors }) {
  const color = threatColors[level];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.3rem",
        border: `1px solid ${color}`,
        color,
        fontSize: "0.75rem",
        padding: "0.15rem 0.5rem",
        borderRadius: "3px",
        fontWeight: 700,
        letterSpacing: "0.08em",
      }}
    >
      <Target size={11} />
      {level.toUpperCase()}
    </span>
  );
}

// Terminal / Command Block
export function Cmd({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        background: "var(--code-bg)",
        border: "1px solid var(--border-accent)",
        borderRadius: "6px",
        overflow: "hidden",
        margin: "1.5rem 0",
      }}
    >
      <div
        style={{
          background: "var(--bg-card)",
          padding: "0.4rem 0.75rem",
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          borderBottom: "1px solid var(--border)",
        }}
      >
        <Terminal size={12} style={{ color: "var(--orange)" }} />
        <span style={{ color: "var(--text-muted)", fontSize: "0.7rem", letterSpacing: "0.08em" }}>terminal</span>
      </div>
      <div style={{ padding: "1rem 1.25rem", fontFamily: "var(--font-geist-mono), monospace", fontSize: "0.875rem", color: "var(--code-text)", overflowX: "auto" }}>
        {children}
      </div>
    </div>
  );
}

// Code Block mit Copy Button (client component)
export const Pre = CodeBlock;

/**
 * A pipeline drawn as numbered stations on a vertical rail, for "how data
 * flows" sections. Numbering is a CSS counter (see globals.css), so posts only
 * pass strings — no JS expressions in MDX:
 *
 *   <Pipeline>
 *     <Step title="Splitter" tool="regex">Breaks one sentence into commands.</Step>
 *   </Pipeline>
 *
 * `variant="parallel"` draws unnumbered, dashed stations for things that run
 * alongside the main flow rather than in sequence.
 */
export function Pipeline({
  label,
  variant = "sequence",
  children,
}: {
  label?: string;
  variant?: "sequence" | "parallel";
  children: React.ReactNode;
}) {
  return (
    <div className="pipeline-wrap">
      {label && <p className="pipeline-label">{label}</p>}
      <ol className={`pipeline pipeline-${variant}`}>{children}</ol>
    </div>
  );
}

export function Step({ title, tool, children }: { title: string; tool?: string; children?: React.ReactNode }) {
  return (
    <li className="pipeline-step">
      <div className="pipeline-head">
        <span className="pipeline-title">{title}</span>
        {tool && <span className="pipeline-tool">{tool}</span>}
      </div>
      {children && <div className="pipeline-body">{children}</div>}
    </li>
  );
}

/**
 * Headings with anchor links. The `id` is stamped on by `rehype-slug` during
 * MDX compilation, which keeps it in sync with the table of contents.
 */
function heading(Tag: "h2" | "h3" | "h4") {
  const Heading = ({ id, children }: { id?: string; children: React.ReactNode }) => (
    <Tag id={id} style={{ scrollMarginTop: "5rem" }}>
      <a href={id ? `#${id}` : undefined} className="heading-anchor">
        {children}
        <span className="heading-hash" aria-hidden="true"> #</span>
      </a>
    </Tag>
  );
  Heading.displayName = Tag.toUpperCase();
  return Heading;
}

export const H2 = heading("h2");
export const H3 = heading("h3");
export const H4 = heading("h4");

// Alle Icons als Named Exports (für direkte Nutzung in MDX)
export { AlertTriangle, Info, CheckCircle, XCircle, Terminal, Flag, Shield, Target, Zap, BookOpen, LinkIcon, Bug, Lock, Unlock, Eye, Search, Download, ExternalLink };
