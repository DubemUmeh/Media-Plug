"use client";

import { useState } from "react";
import { Wrench } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { PageHeader } from "@/components/dashboard/page-header";
import { ADMIN_SETTINGS_LINKS, SettingsSubnav } from "@/components/dashboard/settings-nav";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function AdminMaintenanceSettingsPage() {
  const { settings, updateSettings } = useMarketplace();
  const [message, setMessage] = useState(settings.maintenance.message);
  const [windowText, setWindowText] = useState(settings.maintenance.scheduledWindow);

  const toggleMaintenance = () => {
    updateSettings({
      maintenance: {
        ...settings.maintenance,
        enabled: !settings.maintenance.enabled,
        message,
        scheduledWindow: windowText,
      },
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Settings · Maintenance"
        title="Platform Maintenance Controls"
        description="Toggle maintenance mode banners and configure scheduled maintenance windows."
      />
      <SettingsSubnav items={ADMIN_SETTINGS_LINKS} />

      <Card className="border border-sidebar-border">
        <CardHeader className="border-b border-sidebar-border">
          <div className="flex items-center justify-between">
            <CardTitle>Maintenance Mode</CardTitle>
            <StatusBadge status={settings.maintenance.enabled ? "disputed" : "active"} />
          </div>
          <CardDescription>
            When enabled, customers see a scheduled maintenance alert across the buyer portal.
          </CardDescription>
        </CardHeader>
        <CardContent className="max-w-xl space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="maint-msg">Customer Notice Message</Label>
            <Textarea
              id="maint-msg"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="maint-win">Scheduled Window</Label>
            <Input
              id="maint-win"
              value={windowText}
              onChange={(e) => setWindowText(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              onClick={() =>
                updateSettings({
                  maintenance: {
                    ...settings.maintenance,
                    message,
                    scheduledWindow: windowText,
                  },
                })
              }
            >
              Save Notice Text
            </Button>

            <AlertDialog>
              <AlertDialogTrigger
                render={
                  <Button variant={settings.maintenance.enabled ? "default" : "destructive"} />
                }
              >
                <Wrench className="size-3.5" />
                {settings.maintenance.enabled
                  ? "Disable Maintenance Mode"
                  : "Enable Maintenance Mode"}
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    {settings.maintenance.enabled
                      ? "Restore Normal Platform Status?"
                      : "Enable Maintenance Mode?"}
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    This immediately updates the live status banner shown on the customer dashboard.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={toggleMaintenance}>Confirm</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
