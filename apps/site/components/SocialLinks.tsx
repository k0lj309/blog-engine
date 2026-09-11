import { SiGithub, SiMastodon, SiBluesky, SiX } from "react-icons/si";
import { FaLinkedin } from "react-icons/fa6";
import { Mail } from "lucide-react";
import { site } from "@/lib/site";

const icons = [
  { key: "github", label: "GitHub", Icon: SiGithub, href: (v: string) => v },
  { key: "mastodon", label: "Mastodon", Icon: SiMastodon, href: (v: string) => v },
  { key: "linkedin", label: "LinkedIn", Icon: FaLinkedin, href: (v: string) => v },
  { key: "x", label: "X", Icon: SiX, href: (v: string) => v },
  { key: "bluesky", label: "Bluesky", Icon: SiBluesky, href: (v: string) => v },
  { key: "email", label: "Email", Icon: Mail, href: (v: string) => `mailto:${v}` },
] as const;

/** One icon link per social profile configured in site settings. */
export default function SocialLinks({ size, color, gap }: { size: number; color: string; gap: string }) {
  const links = icons.filter(({ key }) => site.socials[key]);
  if (links.length === 0) return null;

  return (
    <div style={{ display: "flex", gap, justifyContent: "center", flexShrink: 0 }}>
      {links.map(({ key, label, Icon, href }) => (
        <a key={key} href={href(site.socials[key]!)} target="_blank" rel="noopener noreferrer" aria-label={label} style={{ color, display: "inline-flex" }}>
          <Icon size={size} />
        </a>
      ))}
    </div>
  );
}
