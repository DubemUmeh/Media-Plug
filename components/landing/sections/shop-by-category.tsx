"use client";
import type { CSSProperties } from "react";
import { motion } from "motion/react";
import { spring } from "../motion-kit";
import { shopCategories } from "../content";
import { SocialIcon } from "../social-icon";

export function ShopByCategorySection({
  onSelectCategory,
}: {
  onSelectCategory: (name: string, count: string) => void;
}) {
  return (
    <section className="py-[clamp(84px,10vw,140px)] bg-[#12112a] text-[#f4ede6]" id="mp-shop-category">
      <div className="w-[min(100%-36px,1160px)] sm:w-[min(100%-48px,1160px)] mx-auto">
        <div className="text-center">
          <h2 className="font-light text-[clamp(36px,4.8vw,66px)] leading-none tracking-[-0.03em] text-balance">
            Shop by category.
          </h2>
          <p className="mt-[18px] mx-auto max-w-[52ch] text-[18px] text-[#b6adc8] text-pretty">
            Jump straight into the social network that fits your brand, creator channel, or agency campaign.
          </p>
        </div>
        <div className="mt-12 grid grid-cols-4 max-[960px]:grid-cols-2 max-[600px]:grid-cols-1 gap-3.5">
          {shopCategories.map((cat) => (
            <motion.button
              key={cat.id}
              type="button"
              className="flex items-center gap-3.5 px-5 py-[18px] rounded-[18px] bg-[#1b1939] border border-white/10 text-left transition-colors hover:bg-[#221f46] hover:border-white/25 cursor-pointer"
              style={{ "--mp-accent": cat.accent } as CSSProperties}
              whileHover={{ y: -4 }}
              transition={spring}
              onClick={() => onSelectCategory(cat.name, cat.count)}
            >
              <span className="flex-none w-11 h-11 rounded-xl grid place-items-center bg-white/[0.07] text-[var(--mp-accent,var(--vesper-primary))]">
                <SocialIcon id={cat.id} size={22} />
              </span>
              <span className="flex flex-col">
                <strong className="text-[16px] font-semibold">{cat.name}</strong>
                <small className="text-[13px] text-[#b6adc8]">{cat.count}</small>
              </span>
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  );
}
