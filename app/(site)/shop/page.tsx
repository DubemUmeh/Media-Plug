import { Suspense } from "react";
import { connection } from "next/server";
import { listProducts } from "@/lib/services/marketplace.service";
import { PublicShopExplorer } from "@/components/shop/public-shop-explorer";
import { PLATFORM_LABELS } from "@/lib/marketplace/format";
import type { PlatformId } from "@/lib/marketplace/types";

/**
 * Public shopfront. Listings are fetched server-side from the database
 * (published products with live availability counts) and rendered in the
 * landing hero's "Live inventory" card design. ?platform=<id> pre-selects
 * the rail filter (used by landing category/featured CTAs).
 *
 * Cache Components: the DB/searchParams access lives in a Suspense-wrapped
 * async child so the static shell prerenders and the catalog streams in.
 */
async function ShopData({
  searchParams,
}: {
  searchParams: Promise<{ platform?: string }>;
}) {
  await connection(); // request-time data — opt out of prerendering here
  const { platform } = await searchParams;
  const initialPlatform =
    platform && platform in PLATFORM_LABELS ? (platform as PlatformId) : "all";
  const { items } = await listProducts({ page: 1, pageSize: 100 });
  return <PublicShopExplorer products={items} initialPlatform={initialPlatform} />;
}

export default function PublicShopPage({
  searchParams,
}: {
  searchParams: Promise<{ platform?: string }>;
}) {
  return (
    <section className="relative isolate overflow-hidden pt-[140px] max-[760px]:pt-[118px] bg-[var(--vesper-night)]">
      <div
        className="absolute inset-0 -z-[3] bg-[linear-gradient(180deg,#1b1a44_0%,#3a2a66_28%,#7d4673_48%,#d9765f_62%,#f6a56f_100%)] after:content-[''] after:absolute after:inset-0 after:bg-[linear-gradient(180deg,#0c0b20_0%,#17153a_38%,#32254f_60%,#6c3f5e_76%,#8d5361_100%)] after:opacity-70"
        aria-hidden="true"
      />
      <div className="relative w-full">
        <div className="relative z-[2] mx-auto max-w-[720px] px-4 text-center">
          <h1 className="font-light text-[clamp(36px,5.5vw,64px)] leading-[0.98] tracking-[-0.035em] text-balance text-white">
            Skip the cold start.
            <br />
            <em>Browse the live catalog.</em>
          </h1>
          <p className="mt-[18px] mx-auto max-w-[52ch] text-[clamp(15px,1.4vw,18px)] text-[#efe4ea] text-pretty">
            Every account below is audited, escrow-ready, and priced from the
            live marketplace — original email and a 48-hour warranty included.
          </p>
        </div>
        <div className="mt-[42px] w-full">
          <Suspense
            fallback={
              <div className="w-full min-h-[420px] grid place-items-center bg-[var(--vesper-paper)] text-[var(--vesper-ink-paper)]">
                <p className="font-[family-name:var(--vesper-font-serif),Georgia,serif] text-[19px]">
                  Loading live inventory…
                </p>
              </div>
            }
          >
            <ShopData searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
