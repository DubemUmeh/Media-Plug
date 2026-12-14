"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatDateTime } from "@/lib/marketplace/format";
import type { StaffMember } from "@/lib/marketplace/types";
import { PageHeader } from "@/components/dashboard/page-header";
import { ADMIN_SETTINGS_LINKS, SettingsSubnav } from "@/components/dashboard/settings-nav";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export default function AdminRolesSettingsPage() {
  const { staff, addStaffMember } = useMarketplace();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<StaffMember["role"]>("Operations Manager");

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    addStaffMember({
      name: name.trim(),
      email: email.trim(),
      role,
      permissions:
        role === "Super Admin"
          ? ["All Permissions"]
          : role === "Finance & Compliance"
            ? ["Wallets", "Transactions", "Payments", "Reports"]
            : ["Products", "Inventory", "Orders", "Customers"],
      status: "invited",
    });
    setName("");
    setEmail("");
    setOpen(false);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Settings · Access Control"
        title="Administrative Roles & Staff"
        description="Manage internal MediaPlugs administrators, role scopes, and permissions."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger render={<Button />}>
              <UserPlus className="size-3.5" />
              Invite Staff
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Invite Administrator</DialogTitle>
              </DialogHeader>
              <form id="invite-staff-form" onSubmit={handleInvite} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="st-name">Full Name</Label>
                  <Input
                    id="st-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="st-email">Work Email</Label>
                  <Input
                    id="st-email"
                    type="email"
                    placeholder="name@MediaPlugs.io"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Role</Label>
                  <Select
                    value={role}
                    onValueChange={(v) => setRole((v as StaffMember["role"]) ?? "Operations Manager")}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Super Admin">Super Admin</SelectItem>
                      <SelectItem value="Operations Manager">Operations Manager</SelectItem>
                      <SelectItem value="Finance & Compliance">Finance & Compliance</SelectItem>
                      <SelectItem value="Support Agent">Support Agent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </form>
              <DialogFooter>
                <Button type="submit" form="invite-staff-form">
                  Send Staff Invite
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />
      <SettingsSubnav items={ADMIN_SETTINGS_LINKS} />

      <Card className="border border-sidebar-border">
        <CardHeader className="border-b border-sidebar-border">
          <CardTitle>Staff Directory ({staff.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Staff Member</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Permissions</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last Active</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {staff.map((m) => (
                <TableRow key={m.id}>
                  <TableCell>
                    <p className="font-medium">{m.name}</p>
                    <p className="text-xs text-muted-foreground">{m.email}</p>
                  </TableCell>
                  <TableCell className="text-xs font-semibold">{m.role}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {m.permissions.join(" · ")}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={m.status} />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDateTime(m.lastActive)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
