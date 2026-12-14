"use client";
import { Clock } from "lucide-react";
import { Button } from "../ui/button";
import { recentlyAdded } from "../content";
import { SocialIcon } from "../social-icon";

export function RecentlyAddedSection({ onViewListing }: { onViewListing: () => void }) {
  return (
    <section className="py-[clamp(84px,10vw,140px)] bg-[#12112a] text-[#f4ede6]" id="mp-recent">
      <div className="w-[min(100%-36px,1160px)] sm:w-[min(100%-48px,1160px)] mx-auto">
        <div className="text-center">
          <h2 className="font-light text-[clamp(36px,4.8vw,66px)] leading-none tracking-[-0.03em] text-balance">
            Recently added.
          </h2>
          <p className="mt-[18px] mx-auto max-w-[52ch] text-[18px] text-[#b6adc8] text-pretty">
            Freshly audited social media accounts added to the marketplace today.
          </p>
        </div>
        <div className="mt-[46px] border-t border-white/10">
          {recentlyAdded.map((item) => (
            <div
              className="grid grid-cols-[1.6fr_0.8fr_0.8fr_auto] max-[960px]:grid-cols-2 max-[600px]:grid-cols-1 max-[600px]:gap-2.5 items-center gap-[18px] py-[18px] border-b border-white/10"
              key={item.handle}
            >
              <div className="flex items-center gap-3.5">
                <span className="w-10 h-10 rounded-xl grid place-items-center bg-[#1b1939] border border-white/10 text-[#f5946a] flex-none">
                  <SocialIcon id={item.platform} size={18} />
                </span>
                <div>
                  <strong className="block text-[16px]">{item.handle}</strong>
                  <small className="text-[13px] text-[#b6adc8]">
                    {item.platformLabel} · {item.niche}
                  </small>
                </div>
              </div>
              <div>
                <span className="inline-flex items-center gap-[5px] text-[15px] font-medium">{item.followers}</span>
                <small className="block text-[12px] text-[#8279a0]">Audience</small>
              </div>
              <div>
                <span className="inline-flex items-center gap-[5px] text-[15px] font-medium">
                  <Clock size={13} /> {item.added}
                </span>
                <small className="block text-[12px] text-[#8279a0]">Listed</small>
              </div>
              <div className="flex items-center gap-3.5">
                <strong className="font-[family-name:var(--vesper-font-serif),serif] text-[24px] font-normal text-[#ffd3a8]">
                  {item.price}
                </strong>
                <Button size="sm" variant="outline" onClick={onViewListing}>
                  View listing
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
