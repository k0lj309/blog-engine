import { SiGithub, SiMastodon } from "react-icons/si";
import { site } from "@/lib/site";

const icons = [
  { key: "github", label: "GitHub", Icon: SiGithub },
  { key: "mastodon", label: "Mastodon", Icon: SiMastodon },
] as const;

/** One icon link per social profile configured in site settings. */
export default function SocialLinks({ size, color, gap }: { size: number; color: string; gap: string }) {
  const links = icons.filter(({ key }) => site.socials[key]);
  if (links.length === 0) return null;

  return (
    <div style={{ display: "flex", gap, justifyContent: "center", flexShrink: 0 }}>
      {links.map(({ key, label, Icon }) => (
        <a key={key} href={site.socials[key]} target="_blank" rel="noopener noreferrer" aria-label={label} style={{ color, display: "inline-flex" }}>
          <Icon size={size} />
        </a>
      ))}
    </div>
  );
}
