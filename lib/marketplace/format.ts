import type { PlatformId } from "./types";

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(iso: string): string {
  if (!iso || iso === "Pending") return "Pending";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(d);
}

export function formatDateTime(iso: string): string {
  if (!iso || iso === "Pending") return "Pending";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export const PLATFORM_LABELS: Record<PlatformId, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  x: "X (Twitter)",
  facebook: "Facebook",
  snapchat: "Snapchat",
  telegram: "Telegram",
  threads: "Threads",
};

export function getStatusTone(status: string): string {
  switch (status) {
    case "completed":
    case "delivered":
    case "successful":
    case "verified":
    case "active":
    case "published":
    case "available":
    case "paid":
    case "resolved":
      return "border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 px-2 py-0.5";
    case "processing":
    case "in_escrow":
    case "in_review":
    case "reserved":
    case "low_stock":
    case "pending_transfer":
      return "border border-amber-500/30 bg-amber-500/10 text-amber-800 px-2 py-0.5";
    case "pending":
    case "pending_verification":
    case "awaiting_webhook":
    case "draft":
    case "open":
    case "invited":
      return "border border-sky-500/30 bg-sky-500/10 text-sky-800 px-2 py-0.5";
    case "cancelled":
    case "failed":
    case "suspended":
    case "frozen":
    case "sold_out":
    case "disputed":
    case "refunded":
    case "sold":
      return "border border-rose-500/30 bg-rose-500/10 text-rose-700 px-2 py-0.5";
    default:
      return "border border-border bg-muted text-foreground px-2 py-0.5";
  }
}

export function formatStatusLabel(status: string): string {
  return status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
