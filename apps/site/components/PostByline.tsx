import Link from "next/link";
import Image from "next/image";
import { site } from "@/lib/site";
import SocialLinks from "./SocialLinks";

export default function PostByline() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "2rem" }}>
      {site.avatar && (
        <div
          style={{
            width: "40px",
            height: "40px",
            borderRadius: "50%",
            overflow: "hidden",
            flexShrink: 0,
            background: "var(--bg-hover)",
            border: "1px solid var(--border)",
          }}
        >
          <Image
            src={site.avatar}
            alt=""
            width={40}
            height={40}
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
        </div>
      )}
      <div style={{ flex: 1, minWidth: 0, fontSize: "0.85rem" }}>
        <Link href="/" style={{ color: "var(--text)", fontWeight: 600 }}>{site.name}</Link>
        {site.role && <span style={{ color: "var(--text-muted)" }}> · {site.role}</span>}
      </div>
      <SocialLinks size={16} color="var(--text-muted)" gap="0.75rem" />
    </div>
  );
}
