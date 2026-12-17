"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

/**
 * Settings sub-navigation as URL-encoded tabs: section links point at the
 * settings base route with ?tab=<section> (e.g. /dashboard/settings?tab=profile),
 * while the direct routes (/dashboard/settings/profile) keep working and
 * still highlight correctly via the pathname fallback.
 */
function tabHref(href: string): string {
  const segments = href.split("/").filter(Boolean);
  const last = segments[segments.length - 1];
  if (last === "settings") return href; // overview tab = base route, no param
  const base = href.slice(0, href.length - last.length - 1);
  return `${base}?tab=${encodeURIComponent(last)}`;
}

function itemTab(href: string): string | null {
  const segments = href.split("/").filter(Boolean);
  const last = segments[segments.length - 1];
  return last === "settings" ? null : last;
}

export function SettingsSubnav({
  items,
}: {
  items: { label: string; href: string }[];
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");

  return (
    <nav
      aria-label="Settings sections"
      className="flex flex-wrap gap-1 overflow-x-auto rounded-2xl border border-[#0B4B5A]/25 bg-[#0B4B5A]/10 p-1.5 shadow-card backdrop-blur-sm"
    >
      {items.map((item) => {
        const active = tabParam
          ? tabParam === itemTab(item.href)
          : pathname === item.href;
        return (
          <Link
            key={item.href}
            href={tabHref(item.href)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors",
              active
                ? "bg-brand text-brand-foreground shadow-card"
                : "text-muted-foreground hover:bg-sand hover:text-foreground"
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export const CUSTOMER_SETTINGS_LINKS = [
  { label: "Overview", href: "/dashboard/settings" },
  { label: "Profile", href: "/dashboard/settings/profile" },
  { label: "Security", href: "/dashboard/settings/security" },
  { label: "Notifications", href: "/dashboard/settings/notifications" },
  { label: "Preferences", href: "/dashboard/settings/preferences" },
  { label: "Support", href: "/dashboard/settings/support" },
];

export const ADMIN_SETTINGS_LINKS = [
  { label: "Overview", href: "/admin/settings" },
  { label: "General", href: "/admin/settings/general" },
  { label: "Payments", href: "/admin/settings/payments" },
  { label: "Security", href: "/admin/settings/security" },
  { label: "Notifications", href: "/admin/settings/notifications" },
  { label: "Roles", href: "/admin/settings/roles" },
  { label: "Maintenance", href: "/admin/settings/maintenance" },
];
