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
    <section className="section" id="mp-offer">
      <div className="wrap">
        <div className="head split">
          <div>
            <p className="eyebrow mono">Why Media Plug</p>
            <h2>What we offer.</h2>
          </div>
          <p className="lede">Built for reliability, transparency, and modern digital commerce—so every transfer feels effortless.</p>
        </div>
        <div className="bento">
          {whatWeOffer.map((item, index) => (
            <motion.article key={item.id} className={index === 0 ? "tile tile-wide" : index === 2 ? "tile tile-ink" : "tile"} whileHover={{ y: -5 }} transition={spring}>
              <div>
                <div className="tile-icon"><OfferIcon id={item.id} /></div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
              <ul className="mt-5 grid gap-[9px] border-t border-[var(--line)] pt-4">
                {item.highlights.map((highlight) => (
                  <li key={highlight} className="flex items-center gap-2 text-[14px]">
                    <Check size={15} strokeWidth={2.5} className="flex-none text-[#66885f]" /> {highlight}
                  </li>
                ))}
              </ul>
            </motion.article>
          ))}
        </div>
        <div className="mt-[84px] text-center">
          <blockquote>
            <p className="mx-auto max-w-[24ch] font-[family-name:var(--vesper-font-serif),serif] font-light text-[clamp(30px,4.2vw,58px)] leading-[1.05] tracking-[-0.025em] text-balance">
              &ldquo;We skipped six months of cold-start growth and launched our storefront on day one with a 90k niche page.&rdquo;
            </p>
            <footer className="mt-[22px] text-[var(--muted)]">Growth Lead at Kestrel Studio, 14 brand launches</footer>
          </blockquote>
          <dl className="mt-[70px] grid grid-cols-3 max-[760px]:grid-cols-1 border-t border-[var(--line)]">
            {stats.map((s, idx) => (
              <div key={s.label} className={idx > 0 ? "pt-[34px] px-4 border-l border-[var(--line)] max-[760px]:border-l-0 max-[760px]:border-t max-[760px]:mt-[30px]" : "pt-[34px] px-4"}>
                <dt className="font-[family-name:var(--vesper-font-serif),serif] font-light text-[clamp(44px,6vw,84px)] leading-none tracking-[-0.03em] text-[var(--ink)] tabular-nums">
                  <CountIn value={s.value} suffix={s.suffix} />
                </dt>
                <dd className="mt-2 text-[var(--muted)]">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
