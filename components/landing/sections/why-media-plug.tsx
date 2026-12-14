"use client";
import { motion } from "motion/react";
import { Activity, Check, ShieldCheck, Wallet } from "lucide-react";
import { CountIn, spring } from "../motion-kit";
import { stats, whatWeOffer } from "../content";

function OfferIcon({ id }: { id: string }) {
  if (id === "verified") return <ShieldCheck size={22} />;
  if (id === "tracking") return <Activity size={22} />;
  return <Wallet size={22} />;
}

export function WhyMediaPlugSection() {
  return (
    <section className="py-[clamp(84px,10vw,140px)] bg-[#12112a] text-[#f4ede6]" id="mp-offer">
      <div className="w-[min(100%-36px,1160px)] sm:w-[min(100%-48px,1160px)] mx-auto">
        <div className="text-center">
          <h2 className="font-light text-[clamp(36px,4.8vw,66px)] leading-none tracking-[-0.03em] text-balance">
            What we offer.
          </h2>
          <p className="mt-[18px] mx-auto max-w-[52ch] text-[18px] text-[#b6adc8] text-pretty">
            Built for reliability, transparency, and modern digital commerce—so every transfer feels effortless.
          </p>
        </div>
        <div className="mt-[52px] grid grid-cols-3 max-[960px]:grid-cols-1 gap-[18px]">
          {whatWeOffer.map((item) => (
            <motion.article
              key={item.id}
              className="flex flex-col p-7 rounded-[24px] bg-[#1b1939] border border-white/10"
              whileHover={{ y: -5 }}
              transition={spring}
            >
              <span className="w-[46px] h-[46px] rounded-[14px] grid place-items-center bg-[#f5946a]/15 text-[#f5946a] mb-[18px]">
                <OfferIcon id={item.id} />
              </span>
              <h3 className="font-[family-name:var(--vesper-font-serif),serif] text-[28px] font-normal tracking-[-0.02em]">
                {item.title}
              </h3>
              <p className="mt-2.5 text-[15px] text-[#b6adc8] flex-1">{item.description}</p>
              <ul className="mt-5 pt-4 border-t border-white/10 grid gap-[9px]">
                {item.highlights.map((h) => (
                  <li key={h} className="flex items-center gap-2 text-[14px]">
                    <Check size={15} strokeWidth={2.5} className="text-[#f5946a] flex-none" /> {h}
                  </li>
                ))}
              </ul>
            </motion.article>
          ))}
        </div>

        <div className="mt-[84px] text-center">
          <blockquote>
            <p className="mx-auto max-w-[24ch] font-[family-name:var(--vesper-font-serif),serif] font-light text-[clamp(30px,4.2vw,58px)] leading-[1.05] tracking-[-0.025em] text-balance">
              &ldquo;We skipped six months of cold-start growth and launched our storefront on day one with a 90k niche
              page.&rdquo;
            </p>
            <footer className="mt-[22px] text-[#b6adc8]">Growth Lead at Kestrel Studio, 14 brand launches</footer>
          </blockquote>
          <dl className="mt-[70px] grid grid-cols-3 max-[760px]:grid-cols-1 border-t border-white/10">
            {stats.map((s, idx) => (
              <div
                key={s.label}
                className={
                  idx > 0
                    ? "pt-[34px] px-4 border-l border-white/10 max-[760px]:border-l-0 max-[760px]:border-t max-[760px]:mt-[30px]"
                    : "pt-[34px] px-4"
                }
              >
                <dt className="font-[family-name:var(--vesper-font-serif),serif] font-light text-[clamp(44px,6vw,84px)] leading-none tracking-[-0.03em] text-[#ffd3a8] tabular-nums">
                  <CountIn value={s.value} suffix={s.suffix} />
                </dt>
                <dd className="mt-2 text-[#b6adc8]">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
