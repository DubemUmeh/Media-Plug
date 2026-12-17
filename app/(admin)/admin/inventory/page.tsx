"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Edit, Plus, Search, Trash2 } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { useUrlState } from "@/hooks/use-url-state";
import { formatDate, PLATFORM_LABELS } from "@/lib/marketplace/format";
import type { PlatformId } from "@/lib/marketplace/types";
import { PageHeader } from "@/components/dashboard/page-header";
import { PlatformBadge } from "@/components/dashboard/platform-badge";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function AdminInventoryPage() {
  const { inventory, removeInventoryAccount } = useMarketplace();
  const [search, setSearch] = useUrlState("q", "");
  const [platform, setPlatform] = useUrlState("platform", "all");
  const [statusFilter, setStatusFilter] = useUrlState("status", "all");
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventory.filter((a) => {
      if (platform !== "all" && a.platform !== platform) return false;
      if (statusFilter !== "all" && a.status !== statusFilter) return false;
      if (
        q &&
        !a.handle.toLowerCase().includes(q) &&
        !a.productTitle.toLowerCase().includes(q) &&
        !a.specsSummary.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [inventory, search, platform, statusFilter]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Encrypted Asset Vault"
        title="Account Inventory"
        description="Manage actual social media accounts, product assignments, and stock availability. Credentials are masked in list views."
        actions={
          <Button render={<Link href="/admin/inventory/new" />}>
            <Plus className="size-3.5" />
            Add Inventory
          </Button>
        }
      />

      {error ? (
        <Alert variant="destructive" className="bg-card">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Card size="sm" className="border border-border/70">
        <CardContent className="grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search handle, product, or specs..."
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={platform} onValueChange={(v) => setPlatform(v ?? "all")}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Platform" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Platforms</SelectItem>
              {(Object.keys(PLATFORM_LABELS) as PlatformId[]).map((pid) => (
                <SelectItem key={pid} value={pid}>
                  {PLATFORM_LABELS[pid]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v ?? "all")}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Availability" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All States</SelectItem>
              <SelectItem value="available">Available</SelectItem>
              <SelectItem value="reserved">Reserved</SelectItem>
              <SelectItem value="sold">Sold</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card className="border border-[#015C67]/25 bg-[#015C67]/10">
        <CardHeader>
          <CardTitle>Vault Units ({filtered.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="bg-foreground/5 hover:bg-foreground/5">
                <TableHead>Handle</TableHead>
                <TableHead>Platform</TableHead>
                <TableHead>Associated Product</TableHead>
                <TableHead>Specifications</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Added</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((unit, i) => (
                <TableRow key={unit.id} className={i % 2 === 1 ? "bg-foreground/[0.04]" : undefined}>
                  <TableCell className="font-mono text-xs font-semibold">{unit.handle}</TableCell>
                  <TableCell>
                    <PlatformBadge platform={unit.platform} />
                  </TableCell>
                  <TableCell className="max-w-xs truncate text-xs">{unit.productTitle}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {unit.specsSummary}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={unit.status} />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(unit.addedAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        size="xs"
                        variant="outline"
                        render={<Link href={`/admin/inventory/${unit.id}`} />}
                        title="View Credentials & Details"
                      >
                        Details
                      </Button>
                      <Button
                        size="icon-xs"
                        variant="ghost"
                        render={<Link href={`/admin/inventory/${unit.id}/edit`} />}
                        title="Edit"
                      >
                        <Edit className="size-3.5" />
                      </Button>
                      {unit.status === "available" ? (
                        <AlertDialog>
                          <AlertDialogTrigger
                            render={
                              <Button
                                size="icon-xs"
                                variant="destructive"
                                title="Remove Unsold Account"
                              />
                            }
                          >
                            <Trash2 className="size-3.5" />
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Remove Inventory Unit?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Permanently remove unsold account <strong>{unit.handle}</strong> from
                                vault inventory?
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={async () => {
                                  const res = await removeInventoryAccount(unit.id);
                                  setError(res.ok ? null : (res.error ?? null));
                                }}
                              >
                                Remove Unit
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      ) : null}
                    </div>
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
