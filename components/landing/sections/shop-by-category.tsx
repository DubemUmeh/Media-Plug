"use client";
import type { CSSProperties } from "react";
import { shopCategories } from "../content";
import { SocialIcon } from "../social-icon";

export function ShopByCategorySection({
  onSelectCategory,
}: {
  onSelectCategory: (name: string, count: string) => void;
}) {
  return (
    <section className="section" id="mp-shop-category">
      <div className="wrap">
        <div className="head split">
          <div>
            <p className="eyebrow mono">Browse the marketplace</p>
            <h2>Shop by category.</h2>
          </div>
          <p className="lede">Jump straight into the social network that fits your brand, creator channel, or agency campaign.</p>
        </div>
        <div className="principle-grid">
          {shopCategories.map((cat, index) => (
            <div key={cat.id}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <button type="button" className="flex w-full items-start gap-3 text-left" style={{ "--mp-accent": cat.accent } as CSSProperties} onClick={() => onSelectCategory(cat.name, cat.count)}>
                <span className="mt-1 flex-none" style={{ color: "var(--mp-accent)" }}><SocialIcon id={cat.id} size={20} /></span>
                <span className="min-w-0">
                  <strong className="block text-[16px] font-semibold text-[var(--ink)]">{cat.name}</strong>
                  <small className="block mt-1 text-[12px] text-[var(--muted)]">{cat.count}</small>
                </span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
