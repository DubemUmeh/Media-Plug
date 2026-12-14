"use client";

import Link from "next/link";
import { ArrowRight, Bell, HelpCircle, Lock, Sliders, User } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { CUSTOMER_SETTINGS_LINKS, SettingsSubnav } from "@/components/dashboard/settings-nav";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const SECTIONS = [
  {
    title: "Profile Information",
    description: "Update your full name, email address, and verified contact phone number.",
    href: "/dashboard/settings/profile",
    icon: User,
  },
  {
    title: "Security & Sessions",
    description: "Change your password, verify active sessions, and manage sign-out controls.",
    href: "/dashboard/settings/security",
    icon: Lock,
  },
  {
    title: "Notification Preferences",
    description: "Control email alerts for orders, wallet payments, and credential deliveries.",
    href: "/dashboard/settings/notifications",
    icon: Bell,
  },
  {
    title: "Account Preferences",
    description: "Configure default marketplace filters and dashboard display preferences.",
    href: "/dashboard/settings/preferences",
    icon: Sliders,
  },
  {
    title: "Help & Support",
    description: "Contact MediaPlugs escrow support and submit new help requests.",
    href: "/dashboard/settings/support",
    icon: HelpCircle,
  },
];

export default function CustomerSettingsOverviewPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Customer Settings"
        title="Account & Security Settings"
        description="Manage your MediaPlugs buyer profile, security credentials, alerts, and support requests."
      />
      <SettingsSubnav items={CUSTOMER_SETTINGS_LINKS} />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {SECTIONS.map((sec) => (
          <Card key={sec.href} size="sm" className="border border-sidebar-border">
            <CardHeader>
              <div className="mb-2 flex size-9 items-center justify-center border border-sidebar-border bg-secondary">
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
