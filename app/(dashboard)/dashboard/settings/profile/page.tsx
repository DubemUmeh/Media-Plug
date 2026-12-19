"use client";

import { toast } from "sonner";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { PageHeader } from "@/components/dashboard/page-header";
import { CUSTOMER_SETTINGS_LINKS, SettingsSubnav } from "@/components/dashboard/settings-nav";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { VerificationCard } from "@/components/dashboard/verification-card";
import { VerifyAccountCard } from "@/components/dashboard/verify-account-card";
import { authClient } from "@/lib/auth/auth-client";

export default function CustomerProfileSettingsPage() {
  const { activeCustomer, updateCustomerProfile } = useMarketplace();
  const { data: session, isPending } = authClient.useSession();
  const [name, setName] = useState(activeCustomer.name);
  const [email, setEmail] = useState(activeCustomer.email);
  const [phone, setPhone] = useState(activeCustomer.phone);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateCustomerProfile({ name, email, phone });
    toast.success("Changes saved", { id: toast.loading("Saving changes...") }); setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  // EMAIL unverified: this tab shows ONLY the verify-account interface.
  // (Identity/KYC verification below is a separate concern.)
  if (isPending) return <div className="h-40 animate-pulse rounded-2xl bg-muted" />;
  if (session?.user && session.user.emailVerified === false) {
    return (
      <div className="flex flex-col gap-6">
        <VerifyAccountCard />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Settings · Profile"
        title="Profile Information"
        description="Keep your buyer contact information accurate for escrow notifications and OGE transfers."
      />
      <SettingsSubnav items={CUSTOMER_SETTINGS_LINKS} />

      <Card className="border border-border/70">
        <CardHeader>
          <CardTitle>Personal Details</CardTitle>
          <CardDescription>Customer ID: {activeCustomer.id}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="max-w-xl space-y-4">
            {saved ? (
              <Alert className="border-[#4CAF50]/40 bg-[#E6FFEC]/70">
                <CheckCircle2 className="size-4 text-[#128C7E]" />
                <AlertDescription>Profile information updated successfully.</AlertDescription>
              </Alert>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="cust-name">Full Name</Label>
              <Input
                id="cust-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cust-email">Email Address</Label>
              <Input
                id="cust-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cust-phone">Phone Number</Label>
              <Input
                id="cust-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>

            <Button type="submit">Save Profile Changes</Button>
          </form>
        </CardContent>
      </Card>

      <VerificationCard />
    </div>
  );
}
