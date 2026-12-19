"use client";
import { ExternalLink } from "lucide-react";
import { Button } from "../ui/button";
import { featuredAccounts, type SocialKey } from "../content";
import { SocialIcon } from "../social-icon";

export function FeaturedAccountsSection({
  onWalletBuy,
  onDirectPay,
}: {
  onWalletBuy: (platform: SocialKey) => void;
  onDirectPay: (platform: SocialKey) => void;
}) {
  return (
    <section className="section" id="mp-featured">
      <div className="wrap">
        <div className="head center">
          <p className="eyebrow mono">Featured accounts</p>
          <h2>Featured verified accounts.</h2>
          <p className="lede">Hand-picked, high-retention pages ready for immediate wallet purchase or direct payment link.</p>
        </div>
        <div className="strategy-grid">
          {featuredAccounts.map((acc, index) => (
            <article key={acc.handle} className={index === 1 ? "strategy-card strategy-featured" : "strategy-card"}>
              <span className="strategy-index mono">{String(index + 1).padStart(2, "0")} / {acc.platformLabel.toUpperCase()}</span>
              <div className="strategy-symbol"><SocialIcon id={acc.platform} size={25} /></div>
              <h3>{acc.handle}</h3>
              <p>{acc.niche}</p>
              <ul>
                <li>Audience: {acc.audience}</li>
                <li>Performance: {acc.engagement}</li>
                <li>{acc.age}</li>
              </ul>
              <div className="mt-auto flex flex-wrap items-center gap-3">
                <strong className="text-[26px] font-semibold">{acc.price}</strong>
                <Button size="sm" className="button button-sm" onClick={() => onWalletBuy(acc.platform)}>Buy with wallet</Button>
                <button type="button" className="button button-outline button-sm" onClick={() => onDirectPay(acc.platform)}>
                  Direct pay <ExternalLink size={13} />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
