"use client";
import type { CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Check, RotateCcw, ShieldCheck } from "lucide-react";
import { Button } from "../ui/button";
import { spring } from "../motion-kit";
import { Bloom, Fireflies, Hills, Stars } from "../scene";
import { cx } from "../cx";
import { brand, columns, marks, platforms, type SocialKey } from "../content";
import { SocialIcon } from "../social-icon";

const floatingHeroIcons: {
  id: SocialKey;
  // label: string;
  posClass: string;
  accent: string;
  delay: number;
}[] = [
  { id: "instagram", posClass: "min-[821px]:top-[4%] min-[821px]:left-[2%] min-[1121px]:left-[2%] min-[821px]:-rotate-[7deg]", accent: "#E1306C", delay: 0 },
  { id: "youtube", posClass: "min-[821px]:top-[44%] min-[821px]:-left-[1%] min-[821px]:rotate-[5deg] max-[820px]:-translate-y-1", accent: "#FF4D4D", delay: 0.4 },
  { id: "telegram", posClass: "min-[821px]:bottom-[4%] min-[821px]:left-[7%] max-[1120px]:min-[821px]:left-[3%] min-[821px]:-rotate-[4deg]", accent: "#26A5E4", delay: 0.8 },
  { id: "tiktok", posClass: "min-[821px]:top-[6%] min-[821px]:right-[3%] max-[1120px]:min-[821px]:right-[1%] min-[821px]:rotate-[7deg]", accent: "#25F4EE", delay: 0.2 },
  { id: "x", posClass: "min-[821px]:top-[46%] min-[821px]:-right-[1%] min-[821px]:-rotate-[6deg] max-[820px]:-translate-y-1", accent: "#f4ede6", delay: 0.6 },
  { id: "snapchat", posClass: "min-[821px]:bottom-[2%] min-[821px]:right-[7%] max-[1120px]:min-[821px]:right-[3%] min-[821px]:rotate-[5deg]", accent: "#FFFC00", delay: 1.0 },
];

function AccountPreview({
  selected,
  toggle,
  replay,
}: {
  selected: boolean[];
  toggle: (i: number) => void;
  replay: () => void;
}) {
  const done = selected.every(Boolean);
  const count = selected.filter(Boolean).length;
  return (
    <div
      className="relative z-[1] w-[min(940px,100%-40px)] mt-[46px] min-h-[440px] bg-[var(--vesper-paper)] text-[var(--vesper-ink-paper)] rounded-[20px] shadow-[0_0_0_1px_#ffffff40,0_40px_90px_-30px_#0b0a1fcc] overflow-hidden"
      role="group"
      aria-label="Live Media Plug inventory preview"
    >
      <div className="flex flex-wrap max-[760px]:gap-y-2 items-center gap-3.5 px-[18px] py-3.5 border-b border-[#231a2e1a]">
        <p className="font-[family-name:var(--vesper-font-serif),Georgia,serif] text-[21px] tracking-[-0.01em] max-[760px]:mr-auto">
          Live inventory
        </p>
        <p className="text-[13px] text-[#7a6d86] mr-auto max-[760px]:hidden">Updated today · Verified drops</p>
        <span
          data-sent={done}
          className={
            done
              ? "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12.5px] font-semibold bg-[#231a2e] text-[var(--vesper-paper)] transition-colors duration-400"
              : "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12.5px] font-semibold bg-[#231a2e12] transition-colors duration-400"
          }
        >
          {done ? <ShieldCheck size={13} /> : null}
          {done ? "All platforms escrow-ready" : `${count} of ${platforms.length} platforms`}
        </span>
        <button
          type="button"
          className="w-8 h-8 grid place-items-center rounded-full text-[#5d5068] hover:bg-[#231a2e12] transition-colors duration-200 cursor-pointer"
          onClick={replay}
          aria-label="Replay catalog preview"
        >
          <RotateCcw size={15} />
        </button>
      </div>
      <div className="grid grid-cols-[240px_1fr] max-[760px]:grid-cols-1">
        <div className="p-4 px-3 border-r border-[#231a2e1a] flex flex-col gap-1 max-[760px]:flex-row max-[760px]:gap-1.5 max-[760px]:p-3 max-[760px]:border-r-0 max-[760px]:border-b max-[760px]:overflow-x-auto">
          <h3 className="text-[12px] font-bold text-[#6d6078] px-2 pb-2 max-[760px]:hidden">Platforms</h3>
          {platforms.map((p, i) => (
            <button
              key={p.name}
              type="button"
              aria-pressed={selected[i]}
              onClick={() => toggle(i)}
              className="group flex items-center gap-2.5 w-full p-2 rounded-[14px] text-left transition-colors duration-250 hover:bg-white/55 aria-pressed:bg-white aria-pressed:shadow-[0_1px_2px_#231a2e12] max-[760px]:w-auto max-[760px]:flex-none max-[760px]:py-1.5 max-[760px]:pr-3 max-[760px]:pl-1.5 cursor-pointer"
            >
              <span
                className="flex-none w-[34px] h-[34px] rounded-full grid place-items-center text-white font-bold text-[13px]"
                style={{ background: p.color }}
              >
                {p.name[0]}
              </span>
              <span className="min-w-0">
                <b className="block text-[14.5px] font-semibold leading-[1.2]">{p.name}</b>
                <small className="text-[12.5px] text-[#7b6f86] max-[760px]:hidden">
                  {selected[i] ? `${p.tier} · ${p.tag}` : `${p.tag} · click to load`}
                </small>
              </span>
              <span
                aria-hidden="true"
                className="ml-auto w-[22px] h-[22px] rounded-full grid place-items-center border-[1.5px] border-[#231a2e33] text-[var(--vesper-paper)] transition-colors duration-250 group-aria-pressed:bg-[#231a2e] group-aria-pressed:border-[#231a2e] max-[760px]:hidden"
              >
                {selected[i] ? <Check size={14} strokeWidth={3} /> : null}
              </span>
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-4 px-5 pt-[18px] pb-[150px] content-start max-[760px]:grid-cols-1 max-[760px]:pb-[120px]">
          {columns.map((c) => {
            const lines = platforms.flatMap((p, i) =>
              selected[i] ? p.lines.filter((l) => l.col === c.id).map((l) => ({ ...l, who: p.name })) : [],
            );
            return (
              <div key={c.id}>
                <h4 className="flex items-center gap-[7px] mb-2.5 text-[12px] font-bold text-[#6d6078]">
                  <i className="w-2 h-2 rounded-full" style={{ background: c.color }} />
                  {c.title}
                  <span className="font-medium text-[#a094a8]">{lines.length}</span>
                </h4>
                <AnimatePresence initial={false} mode="popLayout">
                  {lines.length === 0 ? (
                    <motion.p
                      key="empty"
                      className="text-[13px] leading-[1.4] text-[#a094a8]"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      {c.empty}
                    </motion.p>
                  ) : (
                    lines.map((l) => (
                      <motion.div
                        key={l.text}
                        layout
                        className="mb-2 px-3 py-2.5 rounded-xl bg-white border border-[#231a2e0f] shadow-[0_1px_2px_#231a2e0a] text-[13.5px] leading-[1.38]"
                        initial={{ opacity: 0, y: 10, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.97 }}
                        transition={spring}
                      >
                        {l.text}
                        <small className="block mt-1 text-[11.5px] text-[#8a7d94]">
                          {l.who} · {l.src}
                        </small>
                      </motion.div>
                    ))
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function HeroSection({
  selected,
  count,
  reduce,
  toggle,
  replay,
  onCta,
}: {
  selected: boolean[];
  count: number;
  reduce: boolean;
  toggle: (i: number) => void;
  replay: () => void;
  onCta: () => void;
}) {
  return (
    <section
      className="relative isolate overflow-hidden flex flex-col items-center pt-[132px] max-[760px]:pt-[120px] pb-[calc(var(--vesper-bloom)*0.36)] bg-[var(--vesper-night)]"
      id="mp-top"
      style={{ "--vesper-t": count / platforms.length } as CSSProperties}
    >
      <div
        className="absolute inset-0 bottom-1 -z-[3] bg-[linear-gradient(180deg,#1b1a44_0%,#3a2a66_28%,#7d4673_48%,#d9765f_62%,#f6a56f_72%,#f6a56f_100%)] after:content-[''] after:absolute after:inset-0 after:bg-[linear-gradient(180deg,#0c0b20_0%,#17153a_38%,#32254f_60%,#6c3f5e_76%,#8d5361_100%)] after:opacity-[calc(var(--vesper-t)*0.82)] after:transition-opacity after:duration-[1800ms]"
        aria-hidden="true"
      >
        <div
          className="absolute left-1/2 top-[68%] w-[min(1100px,150vw)] aspect-square transition-[opacity,translate] duration-[1800ms]"
          style={{
            translate: "-50% calc(-50% + var(--vesper-t) * 60px)",
            background: "radial-gradient(circle, #ffe9c7 0, #ffc98f88 12%, #f7996a33 32%, transparent 58%)",
            opacity: "calc(1 - var(--vesper-t) * 0.5)",
          }}
        />
      </div>
      <Stars />
      <Hills />

      <div className="w-[min(100%-36px,1160px)] sm:w-[min(100%-48px,1160px)] mx-auto relative flex justify-center items-center max-[820px]:flex-col">
        <div
          className="absolute -inset-y-2.5 inset-x-0 pointer-events-none z-[1] max-[820px]:relative max-[820px]:inset-auto max-[820px]:flex max-[820px]:flex-wrap max-[820px]:justify-center max-[820px]:gap-2.5 max-[820px]:mb-5"
          aria-hidden="true"
        >
          {floatingHeroIcons.map((item) => (
            <motion.div
              key={item.id}
              className={cx(
                "min-[821px]:absolute inline-flex items-center backdrop-blur-[10px] text-(--vesper-ink) text-[13px] font-medium shadow-[0_18px_40px_-16px_rgba(8,7,24,0.7)] [&_svg]:text-(--mp-accent,var(--vesper-primary))",
                item.posClass,
              )}
              style={{ "--mp-accent": item.accent } as CSSProperties}
              animate={reduce ? undefined : { y: [0, -10, 0] }}
              transition={{
                duration: 4.6 + item.delay,
                repeat: Infinity,
                ease: "easeInOut",
                delay: item.delay,
              }}
            >
              <SocialIcon id={item.id} size={22} />
            </motion.div>
          ))}
        </div>

        <div className="relative z-[2] max-w-[720px] text-center">
          <h1 className="mt-[26px] mx-auto font-light text-[clamp(46px,6.6vw,92px)] leading-[0.94] tracking-[-0.035em] text-balance">
            Skip the cold start.
            <br />
            Own the <em>audience.</em>
          </h1>
          <p className="mt-[22px] mx-auto max-w-[50ch] text-[clamp(16px,1.5vw,19px)] text-[#efe4ea] text-pretty">
            {brand.name} lets creators and brands purchase aged, audited Instagram, TikTok, YouTube, and X accounts
            with instant escrow handoff.
          </p>
          <div className="mt-[30px] flex items-center justify-center gap-[18px] flex-wrap">
            <Button size="lg" onClick={onCta}>
              Browse verified accounts <ArrowRight size={17} />
            </Button>
            <p className="text-[14px] text-[#f1e3e0]">Original email &amp; 48h warranty included</p>
          </div>
        </div>
      </div>

      <AccountPreview selected={selected} toggle={toggle} replay={replay} />
      <Bloom />
      <Fireflies />
      <div className="absolute inset-x-0 bottom-[26px] z-[4]">
        <div className="w-[min(100%-36px,1160px)] sm:w-[min(100%-48px,1160px)] mx-auto flex items-center justify-between gap-8 max-[960px]:justify-center">
          <p className="text-[15px] leading-[1.3] text-[#e9dfe6] max-[960px]:hidden">
            Brands &amp; agencies scaling
            <br />
            with {brand.name}
          </p>
          <ul className="flex items-center gap-[clamp(22px,4.4vw,60px)] text-[22px] text-white max-[760px]:gap-[18px] max-[760px]:text-[15px] max-[760px]:flex-wrap max-[760px]:justify-center">
            {marks.map((m, i) => (
              <li
                key={m}
                data-style={i}
                className={
                  i === 0
                    ? "font-[family-name:var(--vesper-font-serif),serif] italic text-[27px] max-[760px]:text-[16px]"
                    : i === 1
                      ? "font-extrabold tracking-[-0.04em] max-[760px]:text-[16px]"
                      : i === 2
                        ? "font-light tracking-[0.02em] max-[760px]:text-[16px]"
                        : i === 3
                          ? "font-[family-name:var(--vesper-font-serif),serif] font-semibold text-[26px] max-[760px]:hidden"
                          : "font-semibold tracking-[-0.02em] max-[760px]:hidden"
                }
              >
                {m}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
