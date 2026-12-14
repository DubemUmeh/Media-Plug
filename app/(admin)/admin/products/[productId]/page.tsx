"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Edit } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatCurrency, formatDate } from "@/lib/marketplace/format";
import { PageHeader } from "@/components/dashboard/page-header";
import { PlatformBadge } from "@/components/dashboard/platform-badge";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminProductDetailPage() {
  const params = useParams<{ productId: string }>();
  const { products, inventory } = useMarketplace();
  const product = products.find((p) => p.id === params.productId);

  if (!product) {
    return (
      <Card className="border border-sidebar-border">
        <CardContent className="space-y-4 py-12 text-center">
          <p className="font-heading text-xl font-semibold">Product Not Found</p>
          <Button render={<Link href="/admin/products" />}>Back to Products</Button>
        </CardContent>
      </Card>
    );
  }

  const linkedInventory = inventory.filter((i) => i.productId === product.id);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`Product ID · ${product.id}`}
        title={product.title}
        description={product.description}
        actions={
          <>
            <Button variant="outline" render={<Link href="/admin/products" />}>
              <ArrowLeft className="size-3.5" />
              Products
            </Button>
            <Button render={<Link href={`/admin/products/${product.id}/edit`} />}>
              <Edit className="size-3.5" />
              Edit Product
            </Button>
          </>
        }
      />

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border border-sidebar-border">
          <CardHeader className="border-b border-sidebar-border">
            <CardTitle>Listing Specifications</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Platform</span>
              <PlatformBadge platform={product.platform} />
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Category</span>
              <span className="font-semibold">{product.categoryName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Price</span>
              <span className="font-semibold tabular-nums">{formatCurrency(product.price)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Availability</span>
              <StatusBadge status={product.availability} />
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Publication Status</span>
              <StatusBadge status={product.status} />
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Followers</span>
              <span className="font-semibold">{product.specs.followers}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Engagement</span>
              <span className="font-semibold">{product.specs.engagementRate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Created</span>
              <span className="font-semibold">{formatDate(product.createdAt)}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-sidebar-border">
          <CardHeader className="border-b border-sidebar-border">
            <CardTitle>Assigned Inventory ({linkedInventory.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {linkedInventory.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No inventory accounts assigned to this listing yet.
              </p>
            ) : (
              linkedInventory.map((unit) => (
                <Link
                  key={unit.id}
                  href={`/admin/inventory/${unit.id}`}
                  className="flex items-center justify-between border border-sidebar-border p-3 text-xs hover:bg-muted/50"
                >
                  <div>
                    <p className="font-mono font-semibold">{unit.handle}</p>
                    <p className="text-muted-foreground">{unit.specsSummary}</p>
                  </div>
                  <StatusBadge status={unit.status} />
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
