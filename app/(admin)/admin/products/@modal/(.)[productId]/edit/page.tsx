"use client";

import { useParams, useRouter } from "next/navigation";
import { useMarketplace } from "@/lib/marketplace/store";
import { ProductForm } from "@/components/dashboard/admin/product-form";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * Intercepted edit route: navigating to /admin/products/<id>/edit from the
 * products section opens this dialog (URL shows the edit slug); closing it
 * returns to the parent listing. Hard refreshes fall back to the full page.
 */
export default function ProductEditModalPage() {
  const params = useParams<{ productId: string }>();
  const router = useRouter();
  const { products } = useMarketplace();
  const product = products.find((p) => p.id === params.productId);

  const close = () => router.back();

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {product ? `Edit · ${product.title}` : "Edit product"}
          </DialogTitle>
        </DialogHeader>
        {product ? (
          <ProductForm existing={product} onSaved={close} />
        ) : (
          <p className="text-sm text-muted-foreground">Product not found.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
