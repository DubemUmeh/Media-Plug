"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Pencil, UserPlus } from "lucide-react";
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
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type StaffRow = StaffMember & { dbRole: DbRole };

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
  const [inviting, setInviting] = useState(false);
  // Edit dialog state
  const [editing, setEditing] = useState<StaffRow | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editRole, setEditRole] = useState<DbRole>("admin");
  const [editDisabled, setEditDisabled] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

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

  const openEdit = (member: StaffRow) => {
    setEditing(member);
    setEditName(member.name);
    setEditEmail(member.email);
    setEditRole(member.dbRole);
    setEditDisabled(member.status === "cancelled");
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || savingEdit || !editName.trim() || !editEmail.trim()) return;
    setSavingEdit(true);
    const tid = toast.loading("Saving administrator...");
    try {
      if (isBackendMode) {
        await apiFetch(`/api/admin/staff/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            name: editName.trim(),
            email: editEmail.trim(),
            role: editRole,
            disabled: editDisabled,
          }),
        });
        await invalidateStaff();
      } else {
        updateStaffMember(editing.id, {
          name: editName.trim(),
          email: editEmail.trim(),
          role: roleLabel(editRole) as StaffMember["role"],
          permissions: permissionsFor(editRole),
          status: editDisabled
            ? "cancelled"
            : editing.status === "cancelled"
              ? "active"
              : editing.status,
        });
      }
      toast.success(`${editName.trim()} updated`, { id: tid });
      setEditing(null);
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Could not save administrator.", {
        id: tid,
      });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inviting || !name.trim() || !email.trim() || (isBackendMode && password.length < 8)) return;
    setInviting(true);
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
    } finally {
      setInviting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Settings · Access Control"
        title="Administrative Roles & Staff"
        description="Manage internal MediaPlugs administrators, role scopes, and permissions. Changes are saved to the database (super admins only)."
        actions={
          <Dialog
            open={open}
            onOpenChange={(next) => {
              if (inviting) return;
              setOpen(next);
            }}
          >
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
                    disabled={inviting}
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
                    disabled={inviting}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="st-password">Initial Password</Label>
                  <Input
                    id="st-password"
                    type="password"
                    autoComplete="new-password"
                    disabled={inviting}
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
                    disabled={inviting}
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
                <Button type="submit" form="invite-staff-form" disabled={inviting}>
                  {inviting ? <Loader2 className="size-3.5 animate-spin" /> : null}
                  {inviting ? "Inviting…" : "Send Staff Invite"}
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
                <TableHead>Edit</TableHead>
                <TableHead>Staff Member</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Permissions</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last Active</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {staff.map((m) => {
                const isSelf = m.email.toLowerCase() === ownEmail;
                return (
                  <TableRow key={m.id}>
                    <TableCell>
                      <Button
                        size="icon-xs"
                        variant="outline"
                        disabled={isSelf}
                        title={isSelf ? "You cannot edit your own admin access here" : `Edit ${m.name}`}
                        aria-label={`Edit ${m.name}`}
                        onClick={() => openEdit(m)}
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                    </TableCell>
                    <TableCell>
                      <p className="font-medium">{m.name}</p>
                      <p className="text-xs text-muted-foreground">{m.email}</p>
                    </TableCell>
                    <TableCell className="text-xs font-medium">
                      {roleLabel(m.dbRole)}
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
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog
        open={editing !== null}
        onOpenChange={(next) => {
          if (savingEdit) return;
          if (!next) setEditing(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Administrator</DialogTitle>
          </DialogHeader>
          <form id="edit-staff-form" onSubmit={handleEditSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-st-name">Full Name</Label>
              <Input
                id="edit-st-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                disabled={savingEdit}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-st-email">Work Email</Label>
              <Input
                id="edit-st-email"
                type="email"
                placeholder="name@mediaplugs.io"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                disabled={savingEdit}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select
                value={editRole}
                disabled={savingEdit}
                onValueChange={(v) => setEditRole((v as DbRole) ?? "admin")}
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
            <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <input
                type="checkbox"
                checked={editDisabled}
                disabled={savingEdit}
                onChange={(e) => setEditDisabled(e.target.checked)}
                className="size-3.5 accent-[#FF6B00] disabled:opacity-50"
              />
              Disable admin access (revoke sign-in)
            </label>
          </form>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" disabled={savingEdit}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" form="edit-staff-form" disabled={savingEdit}>
              {savingEdit ? <Loader2 className="size-3.5 animate-spin" /> : null}
              {savingEdit ? "Saving…" : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
