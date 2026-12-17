"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Edit, Plus, Search, Trash2 } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatCurrency, formatDate, PLATFORM_LABELS } from "@/lib/marketplace/format";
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

export default function AdminProductsPage() {
  const { products, updateProduct, deleteProduct } = useMarketplace();
  const [search, setSearch] = useState("");
  const [platform, setPlatform] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [actionError, setActionError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (platform !== "all" && p.platform !== platform) return false;
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (q && !p.title.toLowerCase().includes(q) && !p.categoryName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [products, search, platform, statusFilter]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Catalogue Administration"
        title="Product Management"
        description="Create, edit, publish/unpublish, and manage social media account listings."
        actions={
          <Button render={<Link href="/admin/products/new" />}>
            <Plus className="size-3.5" />
            Create Product
          </Button>
        }
      />

      {actionError ? (
        <Alert variant="destructive" className="bg-card">
          <AlertDescription>{actionError}</AlertDescription>
        </Alert>
      ) : null}

      <Card size="sm" className="border border-border/70">
        <CardContent className="grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search listing title or category..."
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
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="published">Published</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card className="border border-border/70">
        <CardHeader>
          <CardTitle>Listings ({filtered.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product Title</TableHead>
                <TableHead>Platform</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Availability</TableHead>
                <TableHead>Accounts Available</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="max-w-xs truncate font-medium">{p.title}</TableCell>
                  <TableCell>
                    <PlatformBadge platform={p.platform} />
                  </TableCell>
                  <TableCell className="text-xs">{p.categoryName}</TableCell>
                  <TableCell className="font-semibold tabular-nums">
                    {formatCurrency(p.price)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={p.availability} />
                  </TableCell>
                  <TableCell className="font-semibold tabular-nums">
                    {p.stockCount}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={p.status} />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(p.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        size="xs"
                        variant="outline"
                        render={<Link href={`/admin/products/${p.id}`} />}
                        title="View"
                      >
                        Details
                      </Button>
                      <Button
                        size="icon-xs"
                        variant="ghost"
                        render={<Link href={`/admin/products/${p.id}/edit`} />}
                        title="Edit"
                      >
                        <Edit className="size-3.5" />
                      </Button>
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() =>
                          updateProduct(p.id, {
                            status: p.status === "published" ? "draft" : "published",
                          })
                        }
                      >
                        {p.status === "published" ? "Unpublish" : "Publish"}
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger
                          render={<Button size="icon-xs" variant="destructive" title="Delete" />}
                        >
                          <Trash2 className="size-3.5" />
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Product Listing?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This permanently removes <strong>{p.title}</strong> if it has no
                              associated orders.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={async () => {
                                const res = await deleteProduct(p.id);
                                setActionError(res.ok ? null : (res.error ?? null));
                              }}
                            >
                              Delete Listing
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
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
