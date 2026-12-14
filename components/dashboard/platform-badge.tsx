import { SocialIcon } from "@/components/landing/social-icon";
import { PLATFORM_LABELS } from "@/lib/marketplace/format";
import type { PlatformId } from "@/lib/marketplace/types";
import { cn } from "@/lib/utils";

const PLATFORM_TINTS: Record<PlatformId, string> = {
  instagram: "border-pink-200 bg-pink-50 text-pink-800",
  tiktok: "border-stone-300 bg-stone-100 text-stone-900",
  youtube: "border-red-200 bg-red-50 text-red-700",
  x: "border-slate-300 bg-slate-100 text-slate-900",
  facebook: "border-blue-200 bg-blue-50 text-blue-800",
  snapchat: "border-amber-200 bg-amber-50 text-amber-800",
  telegram: "border-sky-200 bg-sky-50 text-sky-800",
  threads: "border-neutral-300 bg-neutral-100 text-neutral-900",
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
        "inline-flex items-center gap-1.5 border font-semibold",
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
