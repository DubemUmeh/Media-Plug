"use client";

import Link from "next/link";
import type { ComponentType } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Bell,
  CreditCard,
  Globe,
  Lock,
  Shield,
  Wrench,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { ADMIN_SETTINGS_LINKS, SettingsSubnav } from "@/components/dashboard/settings-nav";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import GeneralPage from "./general/page";
import PaymentsPage from "./payments/page";
import SecurityPage from "./security/page";
import NotificationsSettingsPage from "./notifications/page";
import RolesPage from "./roles/page";
import MaintenancePage from "./maintenance/page";

/** ?tab=… now renders the matching admin settings subpage on this base route
 *  (the direct /admin/settings/<tab> routes keep working too). */
const TAB_PAGES: Record<string, ComponentType> = {
  general: GeneralPage,
  payments: PaymentsPage,
  security: SecurityPage,
  notifications: NotificationsSettingsPage,
  roles: RolesPage,
  maintenance: MaintenancePage,
};

/** CruiseTech background tones per card — some tinted, some left main. */
const CARD_TONES = [
  { card: "border-[#0B4B5A]/25 bg-[#0B4B5A]/10", chip: "bg-[#0B4B5A]/15 text-[#0B4B5A]" },
  { card: "bg-[#E6FFEC]/70 dark:bg-[#4CAF50]/15", chip: "bg-[#4CAF50]/20 text-[#128C7E]" },
  { card: "border-[#FDE68A] bg-[#FFFBEB] dark:bg-[#FDE68A]/15", chip: "bg-[#FEF3C7] text-[#B45309]" },
  { card: "", chip: "bg-brand-soft text-brand" },
  { card: "border-[#FA5A15]/25 bg-[#FA5A15]/10", chip: "bg-[#FA5A15]/15 text-[#FA5A15]" },
  { card: "border-[#FF6B00]/25 bg-[#FF6B00]/10", chip: "bg-[#FF6B00]/15 text-[#FF6B00]" },
];

const CARDS = [
  {
    title: "General Configuration",
    description: "Platform name, contact details, escrow window, and currency settings.",
    href: "/admin/settings?tab=general",
    icon: Globe,
  },
  {
    title: "Payment Settings",
    description: "Enable/disable Bachs_HQ and Flutterwave, deposit limits, and public IDs.",
    href: "/admin/settings?tab=payments",
    icon: CreditCard,
  },
  {
    title: "Admin Security",
    description: "Manage administrator password rotation and active console sessions.",
    href: "/admin/settings?tab=security",
    icon: Lock,
  },
  {
    title: "Platform Notifications",
    description: "Configure email alerts for disputes, failed webhooks, and deliveries.",
    href: "/admin/settings?tab=notifications",
    icon: Bell,
  },
  {
    title: "Roles & Staff",
    description: "Manage administrative roles, staff accounts, and granular permissions.",
    href: "/admin/settings?tab=roles",
    icon: Shield,
  },
  {
    title: "Maintenance Mode",
    description: "Control scheduled maintenance status and customer portal banners.",
    href: "/admin/settings?tab=maintenance",
    icon: Wrench,
  },
];

export default function AdminSettingsOverviewPage() {
  const tab = useSearchParams().get("tab");
  const TabPage = tab ? TAB_PAGES[tab] : undefined;
  if (TabPage) return <TabPage />;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="System Administration"
        title="Platform Settings"
        description="Configure MediaPlugs marketplace parameters, payment providers, staff permissions, and maintenance mode."
      />
      <SettingsSubnav items={ADMIN_SETTINGS_LINKS} />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {CARDS.map((c, i) => (
          <Card
            key={c.href}
            size="sm"
            className={`transition duration-200 hover:-translate-y-1 hover:shadow-card ${CARD_TONES[i].card}`}
          >
            <CardHeader>
              <div className={`mb-2 flex size-9 items-center justify-center rounded-xl ${CARD_TONES[i].chip}`}>
                <c.icon className="size-4" />
              </div>
              <CardTitle className="text-base">{c.title}</CardTitle>
              <CardDescription>{c.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" size="sm" render={<Link href={c.href} />}>
                Configure
                <ArrowRight className="size-3.5" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
