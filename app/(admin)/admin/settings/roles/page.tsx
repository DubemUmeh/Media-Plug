"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Pencil, Plus, ShieldCheck, Trash2 } from "lucide-react";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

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
  // Selection / deletion state
  const [selected, setSelected] = useState<string[]>([]);
  const [confirmIds, setConfirmIds] = useState<string[] | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [removedIds, setRemovedIds] = useState<string[]>([]); // demo mode only

  const staffQuery = useQuery({
    queryKey: ["admin-staff"],
    queryFn: () => apiFetch<StaffMember[]>("/api/admin/staff"),
    enabled: isBackendMode,
  });
  const staff: StaffRow[] = (
    isBackendMode && staffQuery.data ? staffQuery.data : mockStaff
  )
    .filter((m) => !removedIds.includes(m.id))
    .map((m) => ({
      ...m,
      dbRole: (m.role === "Super Admin" ? "super_admin" : "admin") as DbRole,
    }));

  // Super Admin identities can never be selected or deleted from this page.
  const deletable = staff.filter((m) => m.dbRole !== "super_admin");
  const allSelected = deletable.length > 0 && deletable.every((m) => selected.includes(m.id));

  const toggleOne = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const toggleAll = () => setSelected(allSelected ? [] : deletable.map((m) => m.id));

  const invalidateStaff = () =>
    void qc.invalidateQueries({ queryKey: ["admin-staff"] });

  const handleDelete = async () => {
    if (!confirmIds || deleting) return;
    const ids = confirmIds;
    setDeleting(true);
    const tid = toast.loading(`Deleting ${ids.length === 1 ? "administrator" : `${ids.length} administrators`}...`);
    if (isBackendMode) {
      const failed: string[] = [];
      for (const id of ids) {
        try {
          await apiFetch(`/api/admin/staff/${id}`, { method: "DELETE" });
        } catch {
          failed.push(id);
        }
      }
      await invalidateStaff();
      if (failed.length) toast.error(`${failed.length} administrator(s) could not be deleted.`, { id: tid });
      else toast.success(ids.length === 1 ? "Administrator deleted" : `${ids.length} administrators deleted`, { id: tid });
    } else {
      setRemovedIds((prev) => [...prev, ...ids]);
      toast.success(ids.length === 1 ? "Administrator deleted" : `${ids.length} administrators deleted`, { id: tid });
    }
    setSelected((prev) => prev.filter((id) => !ids.includes(id)));
    setDeleting(false);
    setConfirmIds(null);
  };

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
              <Plus className="size-3.5" />
              Add Admin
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
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <CardTitle>Staff Directory ({staff.length})</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="xs" variant="outline" onClick={toggleAll} disabled={deletable.length === 0}>
              {allSelected ? "Clear selection" : "Select all"}
            </Button>
            <Button
              size="xs"
              variant="destructive"
              disabled={selected.length === 0}
              onClick={() => setConfirmIds(selected)}
            >
              <Trash2 className="size-3" />
              Delete selected ({selected.length})
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8">
                    <input
                      type="checkbox"
                      aria-label="Select all deletable administrators"
                      checked={allSelected}
                      disabled={deletable.length === 0}
                      onChange={toggleAll}
                      className="size-3.5 accent-[#FF6B00]"
                    />
                  </TableHead>
                  <TableHead>Staff Member</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="hidden md:table-cell">Permissions</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden sm:table-cell">Last Active</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {staff.map((m) => {
                  const isSelf = m.email.toLowerCase() === ownEmail;
                  const isSuper = m.dbRole === "super_admin";
                  return (
                    <TableRow key={m.id} data-state={selected.includes(m.id) ? "selected" : undefined}>
                      <TableCell>
                        <input
                          type="checkbox"
                          aria-label={`Select ${m.name}`}
                          checked={selected.includes(m.id)}
                          disabled={isSuper || isSelf}
                          title={isSuper ? "Super administrators cannot be deleted here" : isSelf ? "You cannot delete your own account" : `Select ${m.name}`}
                          onChange={() => toggleOne(m.id)}
                          className="size-3.5 accent-[#FF6B00] disabled:opacity-40"
                        />
                      </TableCell>
                      <TableCell>
                        <p className="font-medium">{m.name}</p>
                        <p className="text-xs text-muted-foreground">{m.email}</p>
                      </TableCell>
                      <TableCell className="text-xs font-medium whitespace-nowrap">
                        <span className="flex items-center gap-1.5">
                          {isSuper ? <ShieldCheck className="size-3.5 text-[#128C7E]" /> : null}
                          {roleLabel(m.dbRole)}
                        </span>
                      </TableCell>
                      <TableCell className="hidden max-w-[220px] text-xs text-muted-foreground md:table-cell">
                        {m.permissions.join(" · ")}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={m.status} />
                      </TableCell>
                      <TableCell className="hidden text-xs whitespace-nowrap text-muted-foreground sm:table-cell">
                        {formatDateTime(m.lastActive)}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1.5">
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
                          <Button
                            size="icon-xs"
                            variant="outline"
                            className="text-destructive hover:bg-destructive/10"
                            disabled={isSuper || isSelf}
                            title={isSuper ? "Super administrators cannot be deleted here" : isSelf ? "You cannot delete your own account" : `Delete ${m.name}`}
                            aria-label={`Delete ${m.name}`}
                            onClick={() => setConfirmIds([m.id])}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Single confirmation for one or many administrators. */}
      <AlertDialog open={confirmIds !== null} onOpenChange={(next) => { if (!next && !deleting) setConfirmIds(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {confirmIds?.length === 1 ? "this administrator" : `${confirmIds?.length ?? 0} administrators`}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Their admin account, sessions and credentials are removed permanently. Super administrators are never deleted here.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={(e) => { e.preventDefault(); void handleDelete(); }}
            >
              {deleting ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
              {deleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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
