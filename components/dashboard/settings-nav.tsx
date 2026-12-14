"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function SettingsSubnav({
  items,
}: {
  items: { label: string; href: string }[];
}) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-wrap gap-1 border border-sidebar-border bg-card p-1.5">
      {items.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "px-3.5 py-2 text-xs font-semibold tracking-wider uppercase transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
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
