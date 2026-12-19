"use client";

import { useEffect, useMemo, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Search, SlidersHorizontal, Wallet } from "lucide-react";
import { useCart } from "@/lib/cart/store";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatCurrency, PLATFORM_LABELS } from "@/lib/marketplace/format";
import type { InventoryAccount, PlatformId, Product } from "@/lib/marketplace/types";
import { PageHeader } from "@/components/dashboard/page-header";
import { AccountCard } from "@/components/shop/account-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

const PAGE_SIZE = 6;

export default function CustomerShopPage() {
  const { products, categories, activeCustomer, customerPrefs, inventory } = useMarketplace();
  // All filter + pagination state lives in URL-encoded search params
  // (?q=&platform=&category=&availability=&price=&sort=&page=) so views are
  // shareable and pagination survives refresh/back-navigation.
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const paramDefaults: Record<string, string> = {
    q: "",
    platform: customerPrefs.defaultPlatformFilter,
    category: "all",
    availability: "all",
    price: "all",
    sort: "newest",
    page: "1",
  };
  const getParam = (key: string) => searchParams.get(key) ?? paramDefaults[key];
  const updateParams = (patch: Record<string, string>) => {
    const params = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(patch)) {
      if (value === paramDefaults[key]) params.delete(key);
      else params.set(key, value);
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const search = getParam("q");
  const platform = getParam("platform");
  const category = getParam("category");
  const availability = getParam("availability");
  const priceRange = getParam("price");
  const sortBy = getParam("sort");
  const page = Math.max(1, parseInt(getParam("page"), 10) || 1);

  // Public-shop hand-off: arriving with ?add=<productId> (from the public
  // /shop/[slug] purchase flow, after sign-in) adds that account to the cart
  // once, then strips the param so a refresh doesn't add it again.
  const addToCart = useCart((state) => state.addToCart);
  const addParam = searchParams.get("add");
  const addAttemptedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!addParam || addAttemptedRef.current === addParam) return;
    const product = products.find((p) => p.id === addParam && p.status === "published");
    if (!product) return; // products may still be loading from the backend
    addAttemptedRef.current = addParam;
    const result = addToCart(addParam, product.stockCount);
    if (result.ok) {
      toast.success("Account added to cart", { description: product.title });
    } else {
      toast.error(result.error ?? "Could not add this account to your cart.");
    }
    const params = new URLSearchParams(window.location.search);
    params.delete("add");
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [addParam, products, addToCart, pathname, router]);

  const publishedProducts = useMemo(
    () => products.filter((p) => p.status === "published"),
    [products]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return publishedProducts
      .filter((p) => {
        if (platform !== "all" && p.platform !== platform) return false;
        if (category !== "all" && p.categoryId !== category) return false;
        if (availability !== "all" && p.availability !== availability) return false;
        if (priceRange === "under_300" && p.price >= 300) return false;
        if (priceRange === "300_700" && (p.price < 300 || p.price > 700)) return false;
        if (priceRange === "over_700" && p.price <= 700) return false;
        if (
          q &&
          !p.title.toLowerCase().includes(q) &&
          !p.description.toLowerCase().includes(q) &&
          !p.specs.niche.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "price_asc") return a.price - b.price;
        if (sortBy === "price_desc") return b.price - a.price;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [publishedProducts, search, platform, category, availability, priceRange, sortBy]);

  // Populate the shop with per-account variants: up to 5 available units
  // per listing by default, up to 10 when a specific platform is selected.
  // Pagination (in the URL) pages over these variant cards.
  const variantLimit = platform !== "all" ? 10 : 5;
  const variantItems: { product: Product; unit: InventoryAccount | undefined; key: string }[] =
    filtered.flatMap(
      (product): { product: Product; unit: InventoryAccount | undefined; key: string }[] => {
    const units = inventory
      .filter((u) => u.productId === product.id && u.status === "available")
      .slice(0, variantLimit);
    return units.length > 0
      ? units.map((unit) => ({ product, unit, key: unit.id }))
      : [{ product, unit: undefined, key: product.id }];
  });

  const totalPages = Math.max(1, Math.ceil(variantItems.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = variantItems.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const resetFilters = () =>
    updateParams({
      q: "",
      platform: "all",
      category: "all",
      availability: "all",
      price: "all",
      sort: "newest",
      page: "1",
    });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="MediaPlugs Marketplace"
        title="Verified Social Media Accounts"
        description="Browse aged, niche-vetted accounts with Original Email (OGE) transfer and 48-hour escrow protection."
        actions={
          <Button variant="outline" render={<Link href="/dashboard/wallet/deposit" />}>
            <Wallet className="size-3.5" />
            Balance: {formatCurrency(activeCustomer.walletBalance)}
          </Button>
        }
      />

      <Card size="sm" className="border border-border/70">
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-3 md:grid-cols-6">
            <div className="relative md:col-span-2">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search niche, platform, or title..."
                className="pl-8"
                value={search}
                onChange={(e) => updateParams({ q: e.target.value, page: "1" })}
              />
            </div>

            <Select
              value={platform}
              onValueChange={(v) => updateParams({ platform: v ?? "all", page: "1" })}
            >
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

            <Select
              value={category}
              onValueChange={(v) => updateParams({ category: v ?? "all", page: "1" })}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories
                  .filter((c) => c.active)
                  .map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>

            <Select
              value={priceRange}
              onValueChange={(v) => updateParams({ price: v ?? "all", page: "1" })}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Price Range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any Price</SelectItem>
                <SelectItem value="under_300">Under $300</SelectItem>
                <SelectItem value="300_700">$300 – $700</SelectItem>
                <SelectItem value="over_700">$700+</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={availability}
              onValueChange={(v) => updateParams({ availability: v ?? "all", page: "1" })}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Availability" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Availability</SelectItem>
                <SelectItem value="available">In Stock</SelectItem>
                <SelectItem value="low_stock">Low Stock</SelectItem>
                <SelectItem value="sold_out">Sold Out</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <SlidersHorizontal className="size-3.5" />
              <span>
                Showing <strong className="text-foreground">{variantItems.length}</strong> verified
                listings
              </span>
              {(search ||
                platform !== "all" ||
                category !== "all" ||
                availability !== "all" ||
                priceRange !== "all") && (
                <Button variant="ghost" size="xs" onClick={resetFilters}>
                  Reset Filters
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Sort:
              </span>
              <Select value={sortBy} onValueChange={(v) => updateParams({ sort: v ?? "newest", page: "1" })}>
                <SelectTrigger className="w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest Listed</SelectItem>
                  <SelectItem value="price_asc">Price: Low to High</SelectItem>
                  <SelectItem value="price_desc">Price: High to Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {paginated.length === 0 ? (
        <Card className="border border-border/70 py-12 text-center">
          <CardContent className="space-y-3">
            <p className="font-heading text-lg font-semibold">No matching account listings</p>
            <p className="text-sm text-muted-foreground">
              Try adjusting your platform, category, or price filters.
            </p>
            <Button variant="outline" onClick={resetFilters}>
              Clear All Filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {paginated.map(({ product, unit, key }) => (
            <AccountCard key={key} product={product} unit={unit} />
          ))}
        </div>
      )}

      {totalPages > 1 ? (
        <Card size="sm" className="border border-border/70">
          <CardContent className="py-1">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      updateParams({ page: String(Math.max(1, currentPage - 1)) });
                    }}
                  />
                </PaginationItem>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <PaginationItem key={p}>
                    <PaginationLink
                      href="#"
                      isActive={p === currentPage}
                      onClick={(e) => {
                        e.preventDefault();
                        updateParams({ page: String(p) });
                      }}
                    >
                      {p}
                    </PaginationLink>
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      updateParams({ page: String(Math.min(totalPages, currentPage + 1)) });
                    }}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
