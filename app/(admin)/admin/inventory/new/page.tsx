"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { InventoryForm } from "@/components/dashboard/admin/inventory-form";
import { Button } from "@/components/ui/button";

export default function AdminNewInventoryPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Account Vault"
        title="Add Social Media Account"
        description="Store verified account details and protected credentials in the MediaPlugs vault."
        actions={
          <Button variant="outline" render={<Link href="/admin/inventory" />}>
            <ArrowLeft className="size-3.5" />
            All Inventory
          </Button>
        }
      />
      <InventoryForm />
    </div>
  );
}
