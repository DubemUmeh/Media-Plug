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
      return "bg-success/15 text-success-foreground dark:text-success";
    case "processing":
    case "in_escrow":
    case "in_review":
    case "reserved":
    case "low_stock":
    case "pending_transfer":
      return "bg-warning/25 text-warning-foreground";
    case "pending":
    case "pending_verification":
    case "awaiting_webhook":
    case "draft":
    case "open":
    case "invited":
      return "bg-brand-soft text-brand";
    case "cancelled":
    case "failed":
    case "suspended":
    case "frozen":
    case "sold_out":
    case "disputed":
    case "refunded":
    case "sold":
      return "bg-destructive/10 text-destructive";
    default:
      return "bg-muted text-muted-foreground";
  }
}

export function formatStatusLabel(status: string): string {
  return status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
