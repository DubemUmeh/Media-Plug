"use client";
import { motion } from "motion/react";
import { ExternalLink } from "lucide-react";
import { Button } from "../ui/button";
import { spring } from "../motion-kit";
import { featuredAccounts } from "../content";
import { SocialIcon } from "../social-icon";

export function FeaturedAccountsSection({
  onWalletBuy,
  onDirectPay,
}: {
  onWalletBuy: () => void;
  onDirectPay: (label: string, url: string) => void;
}) {
  return (
    <section className="py-[clamp(84px,10vw,140px)] bg-[#12112a] text-[#f4ede6]" id="mp-featured">
      <div className="w-[min(100%-36px,1160px)] sm:w-[min(100%-48px,1160px)] mx-auto">
        <div className="text-center">
          <h2 className="font-light text-[clamp(36px,4.8vw,66px)] leading-none tracking-[-0.03em] text-balance">
            Featured verified accounts.
          </h2>
          <p className="mt-[18px] mx-auto max-w-[52ch] text-[18px] text-[#b6adc8] text-pretty">
            Hand-picked, high-retention pages ready for immediate wallet purchase or direct payment link.
          </p>
        </div>
        <div className="mt-[52px] grid grid-cols-2 max-[960px]:grid-cols-1 gap-[18px]">
          {featuredAccounts.map((acc) => (
            <motion.article
              key={acc.handle}
              className="flex flex-col p-[26px] rounded-[24px] bg-[#1b1939] border border-white/10"
              whileHover={{ y: -4 }}
              transition={spring}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-[7px] px-[11px] py-[5px] rounded-full bg-white/10 text-[12.5px] font-semibold">
                  <SocialIcon id={acc.platform} size={15} />
                  {acc.platformLabel}
                </span>
                <span className="text-[12.5px] text-[#b6adc8]">{acc.age}</span>
              </div>
              <h3 className="mt-[18px] font-[family-name:var(--vesper-font-serif),serif] text-[30px] font-normal tracking-[-0.02em]">
                {acc.handle}
              </h3>
              <p className="mt-1 text-[14.5px] text-[#b6adc8]">{acc.niche}</p>
              <dl className="my-5 py-3.5 border-y border-white/10 grid grid-cols-2 gap-3.5">
                <div>
                  <dt className="text-[12px] text-[#8279a0]">Audience</dt>
                  <dd className="mt-[3px] text-[14.5px] font-medium">{acc.audience}</dd>
                </div>
                <div>
                  <dt className="text-[12px] text-[#8279a0]">Performance</dt>
                  <dd className="mt-[3px] text-[14.5px] font-medium">{acc.engagement}</dd>
                </div>
              </dl>
              <div className="mt-auto flex items-center justify-between gap-3.5 flex-wrap">
                <span className="font-[family-name:var(--vesper-font-serif),serif] text-[34px] leading-none text-[#ffd3a8]">
                  {acc.price}
                </span>
                <div className="flex items-center gap-3">
                  <Button size="sm" onClick={onWalletBuy}>
                    Buy with wallet
                  </Button>
                  <button
                    type="button"
                    className="inline-flex items-center gap-[5px] text-[13.5px] text-[#b6adc8] px-2 py-1.5 rounded-lg hover:text-[#f4ede6] hover:bg-white/5 transition-colors cursor-pointer"
                    onClick={() => onDirectPay(acc.handle, acc.paymentUrl)}
                  >
                    Direct pay <ExternalLink size={13} />
                  </button>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
