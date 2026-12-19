"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Search, ShieldCheck } from "lucide-react";
import type { PlatformId, Product } from "@/lib/marketplace/types";
import { PLATFORM_LABELS, formatCurrency } from "@/lib/marketplace/format";
import { shopCategories } from "@/components/landing/content";
import { SocialIcon } from "@/components/landing/social-icon";
import { cx } from "@/components/landing/cx";

const PLATFORM_ACCENTS = new Map(shopCategories.map((c) => [c.id, c.accent]));

/**
 * Public shop catalog in the landing hero's "Live inventory" design: paper
 * card, platform rail on the left, listing cards on the right. Products are
 * fetched server-side from the database (published listings only) and passed
 * in; platform/search filtering happens client-side.
 */
export function PublicShopExplorer({
  products,
  initialPlatform = "all",
}: {
  products: Product[];
  initialPlatform?: PlatformId | "all";
}) {
  const [platform, setPlatform] = useState<PlatformId | "all">(initialPlatform);
  const [query, setQuery] = useState("");

  const platformCounts = useMemo(() => {
    const counts = new Map<PlatformId, number>();
    for (const p of products) counts.set(p.platform, (counts.get(p.platform) ?? 0) + 1);
    return counts;
  }, [products]);

  const visiblePlatforms = useMemo(
    () =>
      (Object.keys(PLATFORM_LABELS) as PlatformId[]).filter((pid) =>
        platformCounts.has(pid),
      ),
    [platformCounts],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (platform !== "all" && p.platform !== platform) return false;
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.description.toLowerCase().includes(q) &&
        !p.specs.niche.toLowerCase().includes(q)
      )
        return false;
      return true;
    });
  }, [products, platform, query]);

  const railButton = (active: boolean) =>
    cx(
      "group flex items-center gap-2.5 w-full p-2 rounded-[14px] text-left transition-colors duration-250 hover:bg-white/55 aria-pressed:bg-white aria-pressed:shadow-[0_1px_2px_#231a2e12] max-[760px]:w-auto max-[760px]:flex-none max-[760px]:py-1.5 max-[760px]:pr-3 max-[760px]:pl-1.5 cursor-pointer",
      active && "bg-white shadow-[0_1px_2px_#231a2e12]",
    );

  return (
    <div
      className="relative z-[1] w-full bg-[var(--vesper-paper)] text-[var(--vesper-ink-paper)] overflow-hidden"
      role="group"
      aria-label="Live Media Plug inventory"
    >
      <div className="flex flex-wrap max-[760px]:gap-y-2 items-center gap-3.5 px-4 sm:px-6 lg:px-10 py-4 border-b border-[#231a2e1a]">
        <p className="font-[family-name:var(--vesper-font-serif),Georgia,serif] text-[21px] tracking-[-0.01em] max-[760px]:mr-auto">
          Live inventory
        </p>
        <p className="text-[13px] text-[#7a6d86] mr-auto max-[760px]:hidden">
          {products.length} verified listings · Original email &amp; 48h warranty included
        </p>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12.5px] font-semibold bg-[#231a2e] text-[var(--vesper-paper)]">
          <ShieldCheck size={13} />
          {platform === "all" ? "All platforms escrow-ready" : `${filtered.length} listings`}
        </span>
      </div>

      <div className="grid grid-cols-[240px_1fr] max-[760px]:grid-cols-1">
        <div className="p-4 px-3 border-r border-[#231a2e1a] flex flex-col gap-1 max-[760px]:flex-row max-[760px]:gap-1.5 max-[760px]:p-3 max-[760px]:border-r-0 max-[760px]:border-b max-[760px]:overflow-x-auto">
          <h3 className="text-[12px] font-bold text-[#6d6078] px-2 pb-2 max-[760px]:hidden">Platforms</h3>
          <button
            type="button"
            aria-pressed={platform === "all"}
            onClick={() => setPlatform("all")}
            className={railButton(platform === "all")}
          >
            <span className="flex-none w-[34px] h-[34px] rounded-full grid place-items-center text-white font-bold text-[13px] bg-[#231a2e]">
              All
            </span>
            <span className="min-w-0">
              <b className="block text-[14.5px] font-semibold leading-[1.2]">All platforms</b>
              <small className="text-[12.5px] text-[#7b6f86] max-[760px]:hidden">
                {products.length} accounts
              </small>
            </span>
            <span
              aria-hidden="true"
              className="ml-auto w-[22px] h-[22px] rounded-full grid place-items-center border-[1.5px] border-[#231a2e33] text-[var(--vesper-paper)] transition-colors duration-250 group-aria-pressed:bg-[#231a2e] group-aria-pressed:border-[#231a2e] max-[760px]:hidden"
            >
              {platform === "all" ? <Check size={14} strokeWidth={3} /> : null}
            </span>
          </button>
          {visiblePlatforms.map((pid) => {
            const active = platform === pid;
            return (
              <button
                key={pid}
                type="button"
                aria-pressed={active}
                onClick={() => setPlatform(pid)}
                className={railButton(active)}
              >
                <span
                  className="flex-none w-[34px] h-[34px] rounded-full grid place-items-center text-white font-bold text-[13px]"
                  style={{ background: PLATFORM_ACCENTS.get(pid) ?? "#231a2e" }}
                >
                  <SocialIcon id={pid} size={17} />
                </span>
                <span className="min-w-0">
                  <b className="block text-[14.5px] font-semibold leading-[1.2]">{PLATFORM_LABELS[pid]}</b>
                  <small className="text-[12.5px] text-[#7b6f86] max-[760px]:hidden">
                    {platformCounts.get(pid)} accounts
                  </small>
                </span>
                <span
                  aria-hidden="true"
                  className="ml-auto w-[22px] h-[22px] rounded-full grid place-items-center border-[1.5px] border-[#231a2e33] text-[var(--vesper-paper)] transition-colors duration-250 group-aria-pressed:bg-[#231a2e] group-aria-pressed:border-[#231a2e] max-[760px]:hidden"
                >
                  {active ? <Check size={14} strokeWidth={3} /> : null}
                </span>
              </button>
            );
          })}
        </div>

        <div className="min-w-0 px-4 sm:px-6 lg:px-10 pt-[18px] pb-8">
          <label className="relative block mb-4 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#7a6d86]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search niche, title, or platform…"
              className="w-full rounded-xl border border-[#231a2e1a] bg-white py-2.5 pl-9 pr-3 text-[13.5px] outline-none transition focus:border-[#231a2e33] focus:shadow-[0_1px_2px_#231a2e0a]"
            />
          </label>

          {filtered.length === 0 ? (
            <p className="py-10 text-center text-[13.5px] text-[#a094a8]">
              No accounts match your filters yet — new verified drops land daily.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 content-start">
              {filtered.map((p) => {
                const soldOut = p.availability === "sold_out" || p.stockCount <= 0;
                return (
                  <Link
                    key={p.id}
                    href={`/shop/${p.id}`}
                    className="group flex flex-col rounded-xl bg-white border border-[#231a2e0f] shadow-[0_1px_2px_#231a2e0a] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-12px_rgba(35,26,46,0.25)]"
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-[12px] font-bold text-[#6d6078]">
                        <SocialIcon id={p.platform} size={16} />
                        {PLATFORM_LABELS[p.platform]}
                      </span>
                      <span
                        className={cx(
                          "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                          soldOut
                            ? "bg-[#231a2e12] text-[#6d6078]"
                            : p.availability === "low_stock"
                              ? "bg-[#FEF3C7] text-[#B45309]"
                              : "bg-[#E6FFEC] text-[#128C7E]",
                        )}
                      >
                        {soldOut ? "Sold out" : p.availability === "low_stock" ? "Low stock" : "Available"}
                      </span>
                    </span>
                    <span className="mt-2.5 text-[15px] font-semibold leading-snug line-clamp-2">{p.title}</span>
                    <span className="mt-1 block text-[12.5px] leading-relaxed text-[#8a7d94]">
                      {[p.specs.followers ? `${p.specs.followers} followers` : "", p.specs.niche, p.categoryName]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                    <span className="mt-3 flex items-end justify-between gap-2 pt-3 border-t border-[#231a2e0f]">
                      <span>
                        <span className="block text-[18px] font-bold tabular-nums">{formatCurrency(p.price)}</span>
                        <span className="block text-[11.5px] text-[#8a7d94]">
                          {p.stockCount} available · OG email {p.specs.originalEmail ? "included" : "check details"}
                        </span>
                      </span>
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#231a2e] text-[var(--vesper-paper)] transition-transform duration-200 group-hover:translate-x-0.5">
                        <ArrowRight size={15} />
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
