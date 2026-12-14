"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { PageHeader } from "@/components/dashboard/page-header";
import { InventoryForm } from "@/components/dashboard/admin/inventory-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function AdminEditInventoryPage() {
  const params = useParams<{ accountId: string }>();
  const { inventory } = useMarketplace();
  const unit = inventory.find((a) => a.id === params.accountId);

  if (!unit) {
    return (
      <Card className="border border-sidebar-border">
        <CardContent className="space-y-4 py-12 text-center">
          <p className="font-heading text-xl font-semibold">Inventory Unit Not Found</p>
          <Button render={<Link href="/admin/inventory" />}>Back to Inventory</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`Edit Vault Unit · ${unit.id}`}
        title={unit.handle}
        actions={
          <Button variant="outline" render={<Link href={`/admin/inventory/${unit.id}`} />}>
            <ArrowLeft className="size-3.5" />
            Cancel
          </Button>
        }
      />
      <InventoryForm existing={unit} />
    </div>
  );
}
