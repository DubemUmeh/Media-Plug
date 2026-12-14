"use client";
import "./vesper.css";
import { useEffect, useState, useSyncExternalStore } from "react";
import { MotionConfig } from "motion/react";
import { MessageCircle } from "lucide-react";
import { Toast, useToast } from "./kit";
import { vesperFontVars } from "./fonts";
import { cx } from "./cx";
import { ctaToast, platforms } from "./content";
import { AgentChatWidget } from "./agent-chat";
import { Navbar } from "./sections/navbar";
import { HeroSection } from "./sections/hero";
import { PlatformCategoriesSection } from "./sections/platform-categories";
import { FeaturedAccountsSection } from "./sections/featured-accounts";
import { ShopByCategorySection } from "./sections/shop-by-category";
import { WhyMediaPlugSection } from "./sections/why-media-plug";
import { HowItWorksSection } from "./sections/how-it-works";
import { RecentlyAddedSection } from "./sections/recently-added";
import { FaqSection } from "./sections/faq-section";
import { FinalCtaSection } from "./sections/final-cta";
import { FooterSection } from "./sections/footer";

const REDUCED = "(prefers-reduced-motion: reduce)";

/** Hydration-safe: the server (and the first client render) assume motion is allowed. */
function useReducedMotion() {
  return useSyncExternalStore(
    (notify) => {
      const mq = window.matchMedia(REDUCED);
      mq.addEventListener("change", notify);
      return () => mq.removeEventListener("change", notify);
    },
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
}

export default function LandingPage({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  const [manual, setManual] = useState<boolean[]>(() => platforms.map(() => false));
  const [auto, setAuto] = useState(true);
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const { toast, notify } = useToast();

  const selected = reduce && auto ? platforms.map(() => true) : manual;
  const count = selected.filter(Boolean).length;
  const start = () => notify(ctaToast.title, ctaToast.description);

  const openDirectPayment = (label: string, url: string) => {
    notify(`Direct Payment URL — ${label}`, `Opening secure checkout: ${url}`);
  };

  useEffect(() => {
    if (!auto || reduce || count >= platforms.length) return;
    const id = window.setTimeout(
      () => setManual((o) => o.map((v, i) => (i === count ? true : v))),
      count === 0 ? 1100 : 1400,
    );
    return () => window.clearTimeout(id);
  }, [auto, count, reduce]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const toggle = (i: number) => {
    setAuto(false);
    setManual(selected.map((v, j) => (j === i ? !v : v)));
  };
  const replay = () => {
    setManual(platforms.map(() => false));
    setAuto(true);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={cx(
          "vesper-root relative min-h-svh bg-(--vesper-bg) text-[var(--vesper-ink)] font-[family-name:var(--vesper-font-sans),system-ui,sans-serif] text-[16px] leading-[1.55] antialiased overflow-x-clip selection:bg-[var(--vesper-primary)] selection:text-[var(--vesper-primary-ink)]",
          vesperFontVars,
          className,
        )}
      >
        <a
          className="fixed left-4 -top-15 focus:top-4 z-100 bg-(--vesper-ink) text-(--vesper-bg) px-3.5 py-2.5 rounded-lg transition-[top] duration-200"
          href="#mp-main"
        >
          Skip to content
        </a>

        {/* 01 — Navbar */}
        <Navbar scrolled={scrolled} menu={menu} setMenu={setMenu} onCta={start} />

        <main id="mp-main">
          {/* 02 — Hero (original dark dusk palette) */}
          <HeroSection
            selected={selected}
            count={count}
            reduce={reduce}
            toggle={toggle}
            replay={replay}
            onCta={start}
          />

          {/* 03 — Platform Categories */}
          <PlatformCategoriesSection />

          {/* 04 — Featured Accounts */}
          <FeaturedAccountsSection onWalletBuy={start} onDirectPay={openDirectPayment} />

          {/* 05 — Shop by Category */}
          <ShopByCategorySection
            onSelectCategory={(name, total) =>
              notify(`${name} Marketplace`, `Showing ${total} ready for escrow handoff.`)
            }
          />

          {/* 06 — Why Media Plug (What We Offer) */}
          <WhyMediaPlugSection />

          {/* 07 — How It Works */}
          <HowItWorksSection
            onFundWallet={start}
            onDirectPay={openDirectPayment}
            onOpenChat={() => setChatOpen(true)}
          />

          {/* 08 — Recently Added */}
          <RecentlyAddedSection onViewListing={start} />

          {/* 09 — FAQ */}
          <FaqSection />

          {/* 10 — Final CTA */}
          <FinalCtaSection onCta={start} onOpenChat={() => setChatOpen(true)} />
        </main>

        {/* 11 — Footer */}
        <FooterSection />

        <button
          type="button"
          className="fixed right-5.5 bottom-[max(22px,env(safe-area-inset-bottom))] z-[65] inline-flex items-center gap-2 px-[18px] py-3 max-[600px]:p-[13px] rounded-full bg-[var(--vesper-paper)] text-[var(--vesper-ink-paper)] font-semibold text-[14px] shadow-[0_18px_40px_-12px_rgba(0,0,0,0.55)] hover:-translate-y-0.5 transition-transform duration-200 cursor-pointer"
          aria-label="Open live agent chat"
          onClick={() => setChatOpen((o) => !o)}
        >
          <MessageCircle size={20} />
          <span className="max-[600px]:hidden">Agent chat</span>
        </button>
        <AgentChatWidget
          open={chatOpen}
          onClose={() => setChatOpen(false)}
          onSend={() => notify("Message sent to agent", "A live Media Plug specialist is reviewing your request.")}
        />
        <Toast toast={toast} />
      </div>
    </MotionConfig>
  );
}
