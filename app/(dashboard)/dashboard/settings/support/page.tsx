"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Mail, Phone, Send } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatDateTime } from "@/lib/marketplace/format";
import { PageHeader } from "@/components/dashboard/page-header";
import { CUSTOMER_SETTINGS_LINKS, SettingsSubnav } from "@/components/dashboard/settings-nav";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function CustomerSupportSettingsPage() {
  const { settings, supportTickets, createSupportTicket } = useMarketplace();
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("Order & Escrow");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    const tid = toast.loading("Sending support request...");
    createSupportTicket({ subject, category, message });
    toast.success("Support request sent", { id: tid });
    setSubject("");
    setMessage("");
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Settings · Support"
        title="Help & Customer Support"
        description="Reach MediaPlugs Escrow Operations or submit a new support ticket."
      />
      <SettingsSubnav items={CUSTOMER_SETTINGS_LINKS} />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border border-border/70 lg:col-span-2">
          <CardHeader>
            <CardTitle>Submit a Support Request</CardTitle>
            <CardDescription>
              Average escrow response time: under 2 hours
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {submitted ? (
                <Alert className="border-[#4CAF50]/40 bg-[#E6FFEC]/70">
                  <CheckCircle2 className="size-4 text-[#128C7E]" />
                  <AlertDescription>
                    Support request created and routed to MediaPlugs Ops.
                  </AlertDescription>
                </Alert>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="tkt-subject">Subject</Label>
                  <Input
                    id="tkt-subject"
                    placeholder="e.g., OGE verification for KM-ORD-9003"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Category</Label>
                  <Select value={category} onValueChange={(v) => setCategory(v ?? "Order & Escrow")}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Order & Escrow">Order & Escrow</SelectItem>
                      <SelectItem value="Account Delivery">Account Delivery</SelectItem>
                      <SelectItem value="Wallet & Deposit">Wallet & Deposit</SelectItem>
                      <SelectItem value="Security & Access">Security & Access</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tkt-msg">Message</Label>
                <Textarea
                  id="tkt-msg"
                  rows={4}
                  placeholder="Include your order reference or payment reference if applicable..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                />
              </div>

              <Button type="submit">
                <Send className="size-3.5" />
                Submit Request
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          <Card className="border border-border/70">
            <CardHeader>
              <CardTitle>Direct Support Channels</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex items-center gap-2">
                <Mail className="size-4 text-muted-foreground" />
                <span>{settings.general.supportEmail}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="size-4 text-muted-foreground" />
                <span>{settings.general.supportPhone}</span>
              </div>
              <p className="text-muted-foreground">
                Escrow replacement window: {settings.general.escrowWindowHours} hours from credential
                delivery.
              </p>
            </CardContent>
          </Card>

          <Card className="border border-border/70">
            <CardHeader>
              <CardTitle>Recent Tickets ({supportTickets.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {supportTickets.map((t) => (
                <div key={t.id} className="space-y-1 rounded-xl border border-border/70 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">{t.subject}</span>
                    <StatusBadge status={t.status} />
                  </div>
                  <p className="text-muted-foreground">
                    {t.category} · {formatDateTime(t.createdAt)}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
