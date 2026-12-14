"use client";

import Link from "next/link";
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

const CARDS = [
  {
    title: "General Configuration",
    description: "Platform name, contact details, escrow window, and currency settings.",
    href: "/admin/settings/general",
    icon: Globe,
  },
  {
    title: "Payment Settings",
    description: "Enable/disable Bachs_HQ and Flutterwave, deposit limits, and public IDs.",
    href: "/admin/settings/payments",
    icon: CreditCard,
  },
  {
    title: "Admin Security",
    description: "Manage administrator password rotation and active console sessions.",
    href: "/admin/settings/security",
    icon: Lock,
  },
  {
    title: "Platform Notifications",
    description: "Configure email alerts for disputes, failed webhooks, and deliveries.",
    href: "/admin/settings/notifications",
    icon: Bell,
  },
  {
    title: "Roles & Staff",
    description: "Manage administrative roles, staff accounts, and granular permissions.",
    href: "/admin/settings/roles",
    icon: Shield,
  },
  {
    title: "Maintenance Mode",
    description: "Control scheduled maintenance status and customer portal banners.",
    href: "/admin/settings/maintenance",
    icon: Wrench,
  },
];

export default function AdminSettingsOverviewPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="System Administration"
        title="Platform Settings"
        description="Configure MediaPlugs marketplace parameters, payment providers, staff permissions, and maintenance mode."
      />
      <SettingsSubnav items={ADMIN_SETTINGS_LINKS} />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {CARDS.map((c) => (
          <Card key={c.href} size="sm" className="border border-sidebar-border">
            <CardHeader>
              <div className="mb-2 flex size-9 items-center justify-center border border-sidebar-border bg-secondary">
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
