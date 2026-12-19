"use client";
import { Clock } from "lucide-react";
import { Button } from "../ui/button";
import { recentlyAdded, type SocialKey } from "../content";
import { SocialIcon } from "../social-icon";

export function RecentlyAddedSection({ onViewListing }: { onViewListing: (platform: SocialKey) => void }) {
  return (
    <section className="section" id="mp-recent">
      <div className="wrap">
        <div className="head center">
          <p className="eyebrow mono">New to the marketplace</p>
          <h2>Recently added.</h2>
          <p className="lede">Freshly audited social media accounts added to the marketplace today.</p>
        </div>
        <div className="strategy-grid">
          {recentlyAdded.map((item, index) => (
            <article className="strategy-card" key={item.handle}>
              <span className="strategy-index mono">{String(index + 1).padStart(2, "0")} / JUST LISTED</span>
              <div className="strategy-symbol"><SocialIcon id={item.platform} size={24} /></div>
              <h3>{item.handle}</h3>
              <p>{item.platformLabel} · {item.niche}</p>
              <ul>
                <li>Audience: {item.followers}</li>
                <li><Clock size={12} className="inline" /> Listed: {item.added}</li>
              </ul>
              <div className="mt-auto flex items-center justify-between gap-3">
                <strong className="text-[25px] font-semibold">{item.price}</strong>
                <Button size="sm" variant="outline" className="button button-outline button-sm" onClick={() => onViewListing(item.platform)}>View listing</Button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
