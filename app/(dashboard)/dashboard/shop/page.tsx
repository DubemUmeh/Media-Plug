"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Search, SlidersHorizontal, Wallet } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatCurrency, PLATFORM_LABELS } from "@/lib/marketplace/format";
import type { PlatformId } from "@/lib/marketplace/types";
import { PageHeader } from "@/components/dashboard/page-header";
import { PlatformBadge } from "@/components/dashboard/platform-badge";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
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
  const { products, categories, activeCustomer, customerPrefs } = useMarketplace();
  const [search, setSearch] = useState("");
  const [platform, setPlatform] = useState<string>(customerPrefs.defaultPlatformFilter);
  const [category, setCategory] = useState<string>("all");
  const [availability, setAvailability] = useState<string>("all");
  const [priceRange, setPriceRange] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("newest");
  const [page, setPage] = useState(1);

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

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const resetFilters = () => {
    setSearch("");
    setPlatform("all");
    setCategory("all");
    setAvailability("all");
    setPriceRange("all");
    setSortBy("newest");
    setPage(1);
  };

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

      <Card size="sm" className="border border-sidebar-border">
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-3 md:grid-cols-6">
            <div className="relative md:col-span-2">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search niche, platform, or title..."
                className="pl-8"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <Select
              value={platform}
              onValueChange={(v) => {
                setPlatform(v ?? "all");
                setPage(1);
              }}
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
              onValueChange={(v) => {
                setCategory(v ?? "all");
                setPage(1);
              }}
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
              onValueChange={(v) => {
                setPriceRange(v ?? "all");
                setPage(1);
              }}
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
              onValueChange={(v) => {
                setAvailability(v ?? "all");
                setPage(1);
              }}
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

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sidebar-border pt-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <SlidersHorizontal className="size-3.5" />
              <span>
                Showing <strong className="text-foreground">{filtered.length}</strong> verified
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
              <Select value={sortBy} onValueChange={(v) => setSortBy(v ?? "newest")}>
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
        <Card className="border border-sidebar-border py-12 text-center">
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
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {paginated.map((product) => (
            <Card
              key={product.id}
              size="sm"
              className="flex flex-col justify-between border border-[#E5DDD1] bg-card shadow-sm transition-all hover:border-[oklch(65.33%_0.2227_34.41)]/50 hover:shadow-md"
            >
              <CardHeader className="border-b border-[#EAE3D8] bg-gradient-to-r from-[#FAF6F0] via-[#FFF7F3] to-[#F7F3EC] pb-4">
                <div className="flex items-center justify-between gap-2">
                  <PlatformBadge platform={product.platform} />
                  <StatusBadge status={product.availability} />
                </div>
                <CardTitle className="mt-2 line-clamp-2 text-base normal-case">
                  {product.title}
                </CardTitle>
                <p className="text-xs font-medium text-muted-foreground">{product.categoryName}</p>
              </CardHeader>

              <CardContent className="flex flex-1 flex-col gap-4 py-4">
                <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {product.description}
                </p>

                <div className="grid grid-cols-2 gap-2 border border-[#E7E1D6] bg-[#F7F4EE] p-3 text-xs">
                  <div>
                    <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Audience
                    </span>
                    <p className="font-semibold text-foreground">{product.specs.followers}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Engagement
                    </span>
                    <p className="font-semibold text-foreground">
                      {product.specs.engagementRate}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Vintage
                    </span>
                    <p className="font-semibold text-foreground">{product.specs.accountAge}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Region
                    </span>
                    <p className="font-semibold text-foreground">{product.specs.country}</p>
                  </div>
                </div>

                {product.specs.originalEmail ? (
                  <div className="inline-flex w-fit items-center gap-1.5 border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="size-3.5" />
                    Original Email (OGE) Transfer Included
                  </div>
                ) : null}
              </CardContent>

              <CardFooter className="flex items-center justify-between border-t border-[#EAE3D8] bg-[#FAF7F2] pt-4">
                <div>
                  <span className="block text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                    Price · {product.stockCount} left
                  </span>
                  <span className="font-heading text-xl font-bold text-[oklch(56%_0.21_34.41)] tabular-nums">
                    {formatCurrency(product.price)}
                  </span>
                </div>
                <Button
                  size="sm"
                  render={<Link href={`/dashboard/shop/${product.id}`} />}
                >
                  View Details
                  <ArrowRight className="size-3.5" />
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {totalPages > 1 ? (
        <Card size="sm" className="border border-sidebar-border">
          <CardContent className="py-1">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      setPage((p) => Math.max(1, p - 1));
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
                        setPage(p);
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
                      setPage((p) => Math.min(totalPages, p + 1));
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
