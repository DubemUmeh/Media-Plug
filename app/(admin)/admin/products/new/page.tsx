"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { ProductForm } from "@/components/dashboard/admin/product-form";
import { Button } from "@/components/ui/button";

export default function AdminNewProductPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Catalogue Administration"
        title="New Social Account Listing"
        description="Define marketplace pricing, niche specifications, and publication status."
        actions={
          <Button variant="outline" render={<Link href="/admin/products" />}>
            <ArrowLeft className="size-3.5" />
            All Products
          </Button>
        }
      />
      <ProductForm />
    </div>
  );
}
