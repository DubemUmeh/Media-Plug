"use client";

import Link from "next/link";
import type { ComponentType } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Bell, HelpCircle, Lock, Sliders, User } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { CUSTOMER_SETTINGS_LINKS, SettingsSubnav } from "@/components/dashboard/settings-nav";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import ProfilePage from "./profile/page";
import SecurityPage from "./security/page";
import NotificationsSettingsPage from "./notifications/page";
import PreferencesPage from "./preferences/page";
import SupportPage from "./support/page";

/** ?tab=… now renders the matching settings subpage on this base route
 *  (the direct /dashboard/settings/<tab> routes keep working too). */
const TAB_PAGES: Record<string, ComponentType> = {
  profile: ProfilePage,
  security: SecurityPage,
  notifications: NotificationsSettingsPage,
  preferences: PreferencesPage,
  support: SupportPage,
};

/** CruiseTech background tones per card — some tinted, some left main. */
const CARD_TONES = [
  { card: "border-[#0B4B5A]/25 bg-[#0B4B5A]/10", chip: "bg-[#0B4B5A]/15 text-[#0B4B5A]" },
  { card: "border-[#FDE68A] bg-[#FFFBEB] dark:bg-[#FDE68A]/15", chip: "bg-[#FEF3C7] text-[#B45309]" },
  { card: "bg-[#E6FFEC]/70 dark:bg-[#4CAF50]/15", chip: "bg-[#4CAF50]/20 text-[#128C7E]" },
  { card: "", chip: "bg-brand-soft text-brand" },
  { card: "border-[#FF6B00]/25 bg-[#FF6B00]/10", chip: "bg-[#FF6B00]/15 text-[#FF6B00]" },
];

const SECTIONS = [
  {
    title: "Profile Information",
    description: "Update your full name, email address, and verified contact phone number.",
    href: "/dashboard/settings?tab=profile",
    icon: User,
  },
  {
    title: "Security & Sessions",
    description: "Change your password, verify active sessions, and manage sign-out controls.",
    href: "/dashboard/settings?tab=security",
    icon: Lock,
  },
  {
    title: "Notification Preferences",
    description: "Control email alerts for orders, wallet payments, and credential deliveries.",
    href: "/dashboard/settings?tab=notifications",
    icon: Bell,
  },
  {
    title: "Account Preferences",
    description: "Configure default marketplace filters and dashboard display preferences.",
    href: "/dashboard/settings?tab=preferences",
    icon: Sliders,
  },
  {
    title: "Help & Support",
    description: "Contact MediaPlugs escrow support and submit new help requests.",
    href: "/dashboard/settings?tab=support",
    icon: HelpCircle,
  },
];

export default function CustomerSettingsOverviewPage() {
  const tab = useSearchParams().get("tab");
  const TabPage = tab ? TAB_PAGES[tab] : undefined;
  if (TabPage) return <TabPage />;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Customer Settings"
        title="Account & Security Settings"
        description="Manage your MediaPlugs buyer profile, security credentials, alerts, and support requests."
      />
      <SettingsSubnav items={CUSTOMER_SETTINGS_LINKS} />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {SECTIONS.map((sec, i) => (
          <Card
            key={sec.href}
            size="sm"
            className={`transition duration-200 hover:-translate-y-1 hover:shadow-card ${CARD_TONES[i].card}`}
          >
            <CardHeader>
              <div className={`mb-2 flex size-9 items-center justify-center rounded-xl ${CARD_TONES[i].chip}`}>
                <sec.icon className="size-4" />
              </div>
              <CardTitle className="text-base">{sec.title}</CardTitle>
              <CardDescription>{sec.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" size="sm" render={<Link href={sec.href} />}>
                Manage
                <ArrowRight className="size-3.5" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
