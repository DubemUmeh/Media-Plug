"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { PageHeader } from "@/components/dashboard/page-header";
import { ProductForm } from "@/components/dashboard/admin/product-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function AdminEditProductPage() {
  const params = useParams<{ productId: string }>();
  const { products } = useMarketplace();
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

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`Edit Product · ${product.id}`}
        title={product.title}
        actions={
          <Button variant="outline" render={<Link href={`/admin/products/${product.id}`} />}>
            <ArrowLeft className="size-3.5" />
            Cancel
          </Button>
        }
      />
      <ProductForm existing={product} />
    </div>
  );
}
