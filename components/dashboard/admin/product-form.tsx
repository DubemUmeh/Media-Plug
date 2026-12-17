"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { PLATFORM_LABELS } from "@/lib/marketplace/format";
import type {
  AvailabilityStatus,
  PlatformId,
  Product,
  ProductStatus,
} from "@/lib/marketplace/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function ProductForm({
  existing,
  onSaved,
}: {
  existing?: Product;
  /** When set (modal usage), called after save instead of navigating to the detail page. */
  onSaved?: () => void;
}) {
  const router = useRouter();
  const { categories, createProduct, updateProduct } = useMarketplace();

  const [title, setTitle] = useState(existing?.title ?? "");
  const [platform, setPlatform] = useState<PlatformId>(existing?.platform ?? "instagram");
  const [categoryId, setCategoryId] = useState(
    existing?.categoryId ?? categories[0]?.id ?? "cat-lifestyle"
  );
  const [price, setPrice] = useState(String(existing?.price ?? 350));
  const [stockCount, setStockCount] = useState(String(existing?.stockCount ?? 1));
  const [status, setStatus] = useState<ProductStatus>(existing?.status ?? "published");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [followers, setFollowers] = useState(existing?.specs.followers ?? "25,000");
  const [engagementRate, setEngagementRate] = useState(existing?.specs.engagementRate ?? "4.2%");
  const [accountAge, setAccountAge] = useState(existing?.specs.accountAge ?? "2020 (6 yrs)");
  const [country, setCountry] = useState(existing?.specs.country ?? "United States");
  const [niche, setNiche] = useState(existing?.specs.niche ?? "Lifestyle");
  const [originalEmail, setOriginalEmail] = useState(existing?.specs.originalEmail ?? true);
  const [monetizationReady, setMonetizationReady] = useState(
    existing?.specs.monetizationReady ?? true
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cat = categories.find((c) => c.id === categoryId);
    const parsedStock = Math.max(0, Number(stockCount) || 0);
    const availability: AvailabilityStatus =
      parsedStock === 0 ? "sold_out" : parsedStock === 1 ? "low_stock" : "available";

    const payload = {
      title: title.trim(),
      platform,
      categoryId,
      categoryName: cat?.name ?? "General",
      description: description.trim(),
      price: Math.max(1, Number(price) || 100),
      stockCount: parsedStock,
      availability,
      status,
      specs: {
        followers,
        engagementRate,
        accountAge,
        country,
        niche,
        originalEmail,
        monetizationReady,
      },
    };

    const tid = toast.loading(existing ? "Saving product..." : "Creating product...");
    try {
      if (existing) {
        updateProduct(existing.id, payload);
        toast.success("Product updated", { id: tid });
        if (onSaved) onSaved();
        else router.push(`/admin/products/${existing.id}`);
      } else {
        const created = createProduct(payload);
        toast.success("Product created", { id: tid });
        if (onSaved) onSaved();
        else router.push(`/admin/products/${created.id}`);
      }
    } catch {
      toast.error("Could not save this product. Please try again.", { id: tid });
    }
  };

  return (
    <Card className="border border-border/70">
      <CardHeader>
        <CardTitle>{existing ? "Edit Product Listing" : "Create Product Listing"}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="prod-title">Listing Title</Label>
              <Input
                id="prod-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Aged 2019 Instagram Tech & AI Page — 40K Followers"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Platform</Label>
              <Select
                value={platform}
                onValueChange={(v) => setPlatform((v as PlatformId) ?? "instagram")}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(PLATFORM_LABELS) as PlatformId[]).map((pid) => (
                    <SelectItem key={pid} value={pid}>
                      {PLATFORM_LABELS[pid]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={categoryId} onValueChange={(v) => setCategoryId(v ?? categoryId)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-price">Price (USD)</Label>
              <Input
                id="prod-price"
                type="number"
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-stock">Stock Units</Label>
              <Input
                id="prod-stock"
                type="number"
                min={0}
                value={stockCount}
                onChange={(e) => setStockCount(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Publication Status</Label>
              <Select
                value={status}
                onValueChange={(v) => setStatus((v as ProductStatus) ?? "published")}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="draft">Draft (Unpublished)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-niche">Niche</Label>
              <Input
                id="prod-niche"
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prod-desc">Full Description</Label>
            <Textarea
              id="prod-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="spec-followers">Followers / Subs</Label>
              <Input
                id="spec-followers"
                value={followers}
                onChange={(e) => setFollowers(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="spec-er">Engagement Rate</Label>
              <Input
                id="spec-er"
                value={engagementRate}
                onChange={(e) => setEngagementRate(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="spec-age">Account Age</Label>
              <Input
                id="spec-age"
                value={accountAge}
                onChange={(e) => setAccountAge(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="spec-country">Audience Region</Label>
              <Input
                id="spec-country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 rounded-xl border border-border/70 p-4">
            <div className="flex items-center gap-3">
              <Switch
                checked={originalEmail}
                onCheckedChange={(c) => setOriginalEmail(Boolean(c))}
              />
              <span className="text-xs font-medium">Original Email (OGE) Included</span>
            </div>
            <div className="flex items-center gap-3">
              <Switch
                checked={monetizationReady}
                onCheckedChange={(c) => setMonetizationReady(Boolean(c))}
              />
              <span className="text-xs font-medium">Monetization Ready</span>
            </div>
          </div>

          <Button type="submit">
            <Save className="size-3.5" />
            {existing ? "Save Listing Changes" : "Create Product Listing"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
