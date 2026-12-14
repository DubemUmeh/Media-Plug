"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatCurrency } from "@/lib/marketplace/format";
import { PageHeader } from "@/components/dashboard/page-header";
import { PlatformBadge } from "@/components/dashboard/platform-badge";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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

export default function AdminCategoriesPage() {
  const { platforms, categories, products, togglePlatform, createCategory, updateCategory } =
    useMarketplace();

  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [open, setOpen] = useState(false);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    createCategory({
      name: newName.trim(),
      slug: (newSlug || newName).toLowerCase().replace(/\s+/g, "-"),
      description: newDesc.trim() || "Marketplace category.",
    });
    setNewName("");
    setNewSlug("");
    setNewDesc("");
    setOpen(false);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Taxonomy & Channels"
        title="Platforms & Categories"
        description="Enable supported social media platforms and manage marketplace niche categories."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger render={<Button />}>
              <Plus className="size-3.5" />
              New Category
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Marketplace Category</DialogTitle>
              </DialogHeader>
              <form id="new-cat-form" onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="cat-name">Category Name</Label>
                  <Input
                    id="cat-name"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g., Fitness & Wellness"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cat-slug">Slug</Label>
                  <Input
                    id="cat-slug"
                    value={newSlug}
                    onChange={(e) => setNewSlug(e.target.value)}
                    placeholder="fitness-wellness"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cat-desc">Description</Label>
                  <Input
                    id="cat-desc"
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Creator & coaching accounts"
                  />
                </div>
              </form>
              <DialogFooter>
                <Button type="submit" form="new-cat-form">
                  Create Category
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />

      <Card className="border border-sidebar-border">
        <CardHeader className="border-b border-sidebar-border">
          <CardTitle>Supported Social Platforms ({platforms.length})</CardTitle>
          <CardDescription>
            Toggle platform availability in customer marketplace filters
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Platform</TableHead>
                <TableHead>Listings</TableHead>
                <TableHead>Avg. Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Enabled</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {platforms.map((pl) => {
                const count = products.filter((p) => p.platform === pl.id).length;
                return (
                  <TableRow key={pl.id}>
                    <TableCell>
                      <PlatformBadge platform={pl.id} size="md" />
                    </TableCell>
                    <TableCell className="tabular-nums">{count}</TableCell>
                    <TableCell className="tabular-nums">
                      {pl.avgPrice > 0 ? formatCurrency(pl.avgPrice) : "—"}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={pl.active ? "active" : "draft"} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Switch
                        checked={pl.active}
                        onCheckedChange={() => togglePlatform(pl.id)}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="border border-sidebar-border">
        <CardHeader className="border-b border-sidebar-border">
          <CardTitle>Marketplace Categories ({categories.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Products</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Active</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.map((cat) => {
                const count = products.filter((p) => p.categoryId === cat.id).length;
                return (
                  <TableRow key={cat.id}>
                    <TableCell className="font-medium">{cat.name}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {cat.slug}
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                      {cat.description}
                    </TableCell>
                    <TableCell className="tabular-nums">{count}</TableCell>
                    <TableCell>
                      <StatusBadge status={cat.active ? "active" : "suspended"} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Switch
                        checked={cat.active}
                        onCheckedChange={(c) => updateCategory(cat.id, { active: Boolean(c) })}
                      />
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
