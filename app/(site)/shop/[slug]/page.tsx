import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BadgeCheck, Globe2, MailCheck, Swords } from "lucide-react";
import { eq, and } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { inventoryAccounts } from "@/lib/db/schema";
import { getProductById } from "@/lib/services/marketplace.service";
import { PLATFORM_LABELS, formatCurrency } from "@/lib/marketplace/format";
import { SocialIcon } from "@/components/landing/social-icon";
import { PurchasePanel } from "@/components/shop/purchase-panel";

/**
 * Public account detail. The [slug] param is the product id (products have
 * no slug field; the cart/dashboard flow keys off the id). Everything shown
 * — price, specs, availability, available units — is fetched from the
 * database server-side. Credentials are never exposed here.
 */
async function loadProduct(slug: string) {
  await connection(); // Cache Components: DB data is request-time, not prerenderable
  const product = await getProductById(slug);
  if (!product || product.status !== "published") return null;
  const db = getDb();
  const units = await db
    .select({
      id: inventoryAccounts.id,
      handle: inventoryAccounts.handle,
      followersCount: inventoryAccounts.followersCount,
      accountAgeYear: inventoryAccounts.accountAgeYear,
      country: inventoryAccounts.country,
      ogeIncluded: inventoryAccounts.ogeIncluded,
      specsSummary: inventoryAccounts.specsSummary,
    })
    .from(inventoryAccounts)
    .where(and(eq(inventoryAccounts.productId, slug), eq(inventoryAccounts.status, "available")));
  return { product, units };
}

async function DetailData({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const loaded = await loadProduct(slug);
  if (!loaded) notFound();
  const { product, units } = loaded;
  const soldOut = product.availability === "sold_out" || product.stockCount <= 0;

  const specRows: [string, string][] = [
    ["Platform", PLATFORM_LABELS[product.platform]],
    ["Category", product.categoryName || "—"],
    ["Followers", product.specs.followers ? `${product.specs.followers} followers` : "—"],
    ["Engagement rate", product.specs.engagementRate || "—"],
    ["Account age", product.specs.accountAge || "—"],
    ["Audience country", product.specs.country || "—"],
    ["Niche", product.specs.niche || "—"],
    ["Original email (OGE)", product.specs.originalEmail ? "Included" : "See units below"],
    ["Monetization ready", product.specs.monetizationReady ? "Yes" : "—"],
    ["Availability", soldOut ? "Sold out" : `${product.stockCount} available`],
  ];

  return (
        <div className="bg-[var(--vesper-paper)] text-[var(--vesper-ink-paper)] overflow-hidden">
          <div className="flex flex-wrap items-center gap-3.5 px-[22px] py-4 border-b border-[#231a2e1a]">
            <span className="grid size-11 place-items-center rounded-full bg-[#231a2e] text-[var(--vesper-paper)]">
              <SocialIcon id={product.platform} size={22} />
            </span>
            <div className="min-w-0 mr-auto">
              <h1 className="font-[family-name:var(--vesper-font-serif),Georgia,serif] text-[24px] leading-tight tracking-[-0.01em]">
                {product.title}
              </h1>
              <p className="text-[13px] text-[#7a6d86]">
                {PLATFORM_LABELS[product.platform]}
                {product.categoryName ? ` · ${product.categoryName}` : ""}
                {product.specs.niche ? ` · ${product.specs.niche}` : ""}
              </p>
            </div>
            <span
              className={
                soldOut
                  ? "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12.5px] font-semibold bg-[#231a2e12] text-[#6d6078]"
                  : "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12.5px] font-semibold bg-[#231a2e] text-[var(--vesper-paper)]"
              }
            >
              <BadgeCheck size={13} />
              {soldOut ? "Sold out" : product.availability === "low_stock" ? "Low stock" : "Escrow-ready"}
            </span>
          </div>

          <div className="grid lg:grid-cols-[1fr_340px]">
            <div className="px-[22px] py-6">
              {product.description ? (
                <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{product.description}</p>
              ) : null}

              <h2 className="mt-7 text-[12px] font-bold uppercase tracking-[0.08em] text-[#6d6078]">
                Account details
              </h2>
              <dl className="mt-3 grid grid-cols-2 max-[560px]:grid-cols-1 gap-x-6 gap-y-3">
                {specRows.map(([label, value]) => (
                  <div key={label} className="rounded-xl bg-white border border-[#231a2e0f] shadow-[0_1px_2px_#231a2e0a] px-3.5 py-2.5">
                    <dt className="text-[11px] font-bold uppercase tracking-wide text-[#a094a8]">{label}</dt>
                    <dd className="mt-0.5 text-[14px] font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>

              <h2 className="mt-7 text-[12px] font-bold uppercase tracking-[0.08em] text-[#6d6078]">
                Available accounts ({units.length})
              </h2>
              {units.length === 0 ? (
                <p className="mt-3 text-[13.5px] text-[#a094a8]">
                  No units are available right now — this listing is sold out.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {units.map((u) => (
                    <li
                      key={u.id}
                      className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-white border border-[#231a2e0f] shadow-[0_1px_2px_#231a2e0a] px-3.5 py-2.5 text-[13.5px]"
                    >
                      <span className="font-mono font-semibold">{u.handle}</span>
                      <span className="text-[#6d6078]">{u.followersCount.toLocaleString()} followers</span>
                      {u.accountAgeYear ? (
                        <span className="text-[#6d6078]">Est. {u.accountAgeYear}</span>
                      ) : null}
                      {u.country ? (
                        <span className="inline-flex items-center gap-1 text-[#6d6078]">
                          <Globe2 size={13} /> {u.country}
                        </span>
                      ) : null}
                      {u.ogeIncluded ? (
                        <span className="inline-flex items-center gap-1 text-[#128C7E] font-medium">
                          <MailCheck size={13} /> OG email included
                        </span>
                      ) : null}
                      {u.specsSummary ? (
                        <span className="w-full text-[12.5px] text-[#8a7d94]">{u.specsSummary}</span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <aside className="border-t lg:border-t-0 lg:border-l border-[#231a2e1a] px-[22px] py-6">
              <h2 className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#6d6078]">Purchase</h2>
              <div className="mt-3">
                <PurchasePanel
                  productId={product.id}
                  price={product.price}
                  stockCount={product.stockCount}
                  soldOut={soldOut}
                />
              </div>
              <p className="mt-4 flex items-start gap-1.5 text-[12.5px] leading-relaxed text-[#8a7d94]">
                <Swords size={14} className="mt-0.5 shrink-0" />
                Price: {formatCurrency(product.price)} per account. Checkout completes in your dashboard
                wallet — credentials are released only after escrow confirms payment.
              </p>
            </aside>
          </div>
        </div>
  );
}

export default function PublicShopDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <section className="relative isolate overflow-hidden pt-[140px] max-[760px]:pt-[118px] bg-[var(--vesper-night)]">
      <div
        className="absolute inset-0 -z-[3] bg-[linear-gradient(180deg,#1b1a44_0%,#3a2a66_28%,#7d4673_48%,#d9765f_62%,#f6a56f_100%)] after:content-[''] after:absolute after:inset-0 after:bg-[linear-gradient(180deg,#0c0b20_0%,#17153a_38%,#32254f_60%,#6c3f5e_76%,#8d5361_100%)] after:opacity-70"
        aria-hidden="true"
      />
      <div className="relative w-full px-4 sm:px-6 lg:px-10">
        <Link
          href="/shop"
          className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-white/80 transition-colors hover:text-white"
        >
          <ArrowLeft size={15} /> Back to shop
        </Link>
        <Suspense
          fallback={
            <div className="min-h-[420px] grid place-items-center bg-[var(--vesper-paper)] text-[var(--vesper-ink-paper)]">
              <p className="font-[family-name:var(--vesper-font-serif),Georgia,serif] text-[19px]">
                Loading account details…
              </p>
            </div>
          }
        >
          <DetailData params={params} />
        </Suspense>
      </div>
    </section>
  );
}
