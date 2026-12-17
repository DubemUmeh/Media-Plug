"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { adminAuthClient } from "@/lib/auth/admin-auth-client";
import { formatDateTime } from "@/lib/marketplace/format";
import type { StaffMember } from "@/lib/marketplace/types";
import type { Role } from "@/lib/db/types";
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

type DbRole = Extract<Role, "admin" | "super_admin">;

const roleLabel = (dbRole: DbRole) => (dbRole === "super_admin" ? "Super Admin" : "Admin");
const permissionsFor = (dbRole: DbRole) =>
  dbRole === "super_admin"
    ? ["All Permissions", "Wallet Adjustments", "Role Management", "Maintenance"]
    : ["Products", "Inventory", "Orders", "Customers"];

export default function AdminRolesSettingsPage() {
  const { staff: mockStaff, isBackendMode, addStaffMember, updateStaffMember } =
    useMarketplace();
  const qc = useQueryClient();
  // "Self" must be resolved from the ADMIN-domain session — this page lives
  // in the admin area, where the relevant identity is the administrator's.
  const { data: session } = adminAuthClient.useSession();
  const ownEmail = (session?.user?.email ?? "").toLowerCase();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<DbRole>("admin");

  const staffQuery = useQuery({
    queryKey: ["admin-staff"],
    queryFn: () => apiFetch<StaffMember[]>("/api/admin/staff"),
    enabled: isBackendMode,
  });
  const staff: (StaffMember & { dbRole: DbRole })[] = (
    isBackendMode && staffQuery.data ? staffQuery.data : mockStaff
  ).map((m) => ({
    ...m,
    dbRole: (m.role === "Super Admin" ? "super_admin" : "admin") as DbRole,
  }));

  const invalidateStaff = () =>
    void qc.invalidateQueries({ queryKey: ["admin-staff"] });

  const handleRoleChange = async (member: StaffMember, dbRole: DbRole) => {
    const tid = toast.loading("Updating role...");
    try {
      if (isBackendMode) {
        await apiFetch(`/api/admin/staff/${member.id}`, {
          method: "PATCH",
          body: JSON.stringify({ role: dbRole }),
        });
        await invalidateStaff();
      } else {
        updateStaffMember(member.id, {
          role: roleLabel(dbRole) as StaffMember["role"],
          permissions: permissionsFor(dbRole),
        });
      }
      toast.success(`${member.name} is now ${roleLabel(dbRole)}`, { id: tid });
    } catch (e) {
      toast.error(e instanceof ApiClientError ? e.message : "Could not update role.", { id: tid });
    }
  };

  const handleRemoveAccess = async (member: StaffMember) => {
    const tid = toast.loading("Removing admin access...");
    try {
      if (isBackendMode) {
        await apiFetch(`/api/admin/staff/${member.id}`, {
          method: "PATCH",
          body: JSON.stringify({ disabled: true }),
        });
        await invalidateStaff();
      } else {
        updateStaffMember(member.id, { status: "cancelled" });
      }
      toast.success(`${member.name}'s admin access removed`, { id: tid });
    } catch (e) {
      toast.error(e instanceof ApiClientError ? e.message : "Could not remove access.", { id: tid });
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || (isBackendMode && password.length < 8)) return;
    const tid = toast.loading("Inviting staff member...");
    try {
      if (isBackendMode) {
        await apiFetch("/api/admin/staff", {
          method: "POST",
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            password,
            role,
          }),
        });
        await invalidateStaff();
      } else {
        addStaffMember({
          name: name.trim(),
          email: email.trim(),
          role: roleLabel(role) as StaffMember["role"],
          permissions: permissionsFor(role),
          status: "invited",
        });
      }
      toast.success("Staff member saved", { id: tid });
      setName("");
      setEmail("");
      setPassword("");
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Could not invite staff member.", {
        id: tid,
      });
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Settings · Access Control"
        title="Administrative Roles & Staff"
        description="Manage internal MediaPlugs administrators, role scopes, and permissions. Changes are saved to the database (super admins only)."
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
                    placeholder="name@mediaplugs.io"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="st-password">Initial Password</Label>
                  <Input
                    id="st-password"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 8 characters — hashed before storage"
                    required={isBackendMode}
                    minLength={isBackendMode ? 8 : undefined}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Role</Label>
                  <Select
                    value={role}
                    onValueChange={(v) => setRole((v as DbRole) ?? "admin")}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="super_admin">Super Admin</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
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

      <Card className="border border-border/70">
        <CardHeader>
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
                <TableHead className="text-right">Access</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {staff.map((m) => {
                const isSelf = m.email.toLowerCase() === ownEmail;
                return (
                  <TableRow key={m.id}>
                    <TableCell>
                      <p className="font-medium">{m.name}</p>
                      <p className="text-xs text-muted-foreground">{m.email}</p>
                    </TableCell>
                    <TableCell>
                      <Select
                        value={m.dbRole}
                        disabled={isSelf}
                        onValueChange={(v) => {
                          if (v) void handleRoleChange(m, v as DbRole);
                        }}
                      >
                        <SelectTrigger className="w-36" aria-label={`Role for ${m.name}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="super_admin">Super Admin</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {m.permissions.join(" · ")}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={m.status} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateTime(m.lastActive)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="xs"
                        variant="ghost"
                        className="text-destructive hover:text-destructive"
                        disabled={isSelf}
                        title={isSelf ? "You cannot remove your own access" : "Remove admin access"}
                        onClick={() => void handleRemoveAccess(m)}
                      >
                        Remove access
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
