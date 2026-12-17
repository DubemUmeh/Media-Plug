import { SocialIcon } from "@/components/landing/social-icon";
import { PLATFORM_LABELS } from "@/lib/marketplace/format";
import type { PlatformId } from "@/lib/marketplace/types";
import { cn } from "@/lib/utils";

const PLATFORM_TINTS: Record<PlatformId, string> = {
  instagram: "bg-pink-500/10 text-pink-700",
  tiktok: "bg-stone-500/10 text-stone-800",
  youtube: "bg-red-500/10 text-red-700",
  x: "bg-slate-500/10 text-slate-800",
  facebook: "bg-blue-500/10 text-blue-700",
  snapchat: "bg-[#FEF3C7] text-[#B45309]",
  telegram: "bg-[#2196F3]/10 text-[#015C67]",
  threads: "bg-neutral-500/10 text-neutral-800",
};

export function PlatformBadge({
  platform,
  size = "sm",
  className,
}: {
  platform: PlatformId;
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-semibold",
        PLATFORM_TINTS[platform],
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs",
        className
      )}
    >
      <SocialIcon id={platform} size={size === "sm" ? 12 : 14} />
      <span>{PLATFORM_LABELS[platform]}</span>
    </span>
  );
}
