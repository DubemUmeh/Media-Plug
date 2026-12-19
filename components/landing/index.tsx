"use client";
import "./vesper.css";
import "./egrow.css";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { MotionConfig } from "motion/react";
import { MessageCircle } from "lucide-react";
import { Toast, useToast } from "./kit";
import { vesperFontVars } from "./fonts";
import { cx } from "./cx";
import { platforms } from "./content";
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

  const router = useRouter();
  const selected = reduce && auto ? platforms.map(() => true) : manual;
  const count = selected.filter(Boolean).length;
  // Every browse/buy CTA on the landing page goes to the public shop
  // (optionally pre-filtered by platform); wallet funding goes to the
  // dashboard deposit page (sign-in redirect happens there via proxy).
  const goToShop = (platform?: string) =>
    router.push(platform ? `/shop?platform=${platform}` : "/shop");
  const goFundWallet = () => router.push("/dashboard/wallet/deposit");

  useEffect(() => {
    if (!auto || reduce || count >= platforms.length) return;
    const id = window.setTimeout(() => setManual((o) => o.map((v, i) => (i === count ? true : v))), count === 0 ? 1100 : 1400);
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
  const replay = () => { setManual(platforms.map(() => false)); setAuto(true); };

  return (
    <MotionConfig reducedMotion="user">
      <div className={cx("vesper-root relative min-h-svh bg-(--vesper-bg) text-[var(--vesper-ink)] font-[family-name:var(--vesper-font-sans),system-ui,sans-serif] text-[16px] leading-[1.55] antialiased overflow-x-clip selection:bg-[var(--vesper-primary)] selection:text-[var(--vesper-primary-ink)]", vesperFontVars, className)}>
        <a className="fixed left-4 -top-15 focus:top-4 z-100 bg-(--vesper-ink) text-(--vesper-bg) px-3.5 py-2.5 rounded-lg transition-[top] duration-200" href="#mp-main">Skip to content</a>
        <div className="egrow-landing egrow-nav-shell"><Navbar scrolled={scrolled} menu={menu} setMenu={setMenu} onCta={() => goToShop()} /></div>
        <main id="mp-main">
          <HeroSection selected={selected} count={count} reduce={reduce} toggle={toggle} replay={replay} onCta={() => goToShop()} />
          <div className="egrow-landing">
            <PlatformCategoriesSection />
            <FeaturedAccountsSection onWalletBuy={(platform) => goToShop(platform)} onDirectPay={(platform) => goToShop(platform)} />
            <ShopByCategorySection onSelectCategory={(platformId) => goToShop(platformId)} />
            <WhyMediaPlugSection />
            <HowItWorksSection onFundWallet={goFundWallet} onDirectPay={() => goToShop()} onOpenChat={() => setChatOpen(true)} />
            <RecentlyAddedSection onViewListing={(platform) => goToShop(platform)} />
            <FaqSection />
            <FinalCtaSection onCta={() => goToShop()} onOpenChat={() => setChatOpen(true)} />
          </div>
        </main>
        <div className="egrow-landing"><FooterSection /></div>
        <button type="button" className="fixed right-5.5 bottom-[max(22px,env(safe-area-inset-bottom))] z-[65] inline-flex items-center gap-2 px-[18px] py-3 max-[600px]:p-[13px] rounded-full bg-[var(--vesper-paper)] text-[var(--vesper-ink-paper)] font-semibold text-[14px] shadow-[0_18px_40px_-12px_rgba(0,0,0,0.55)] hover:-translate-y-0.5 transition-transform duration-200 cursor-pointer" aria-label="Open live agent chat" onClick={() => setChatOpen((o) => !o)}>
          <MessageCircle size={20} /><span className="max-[600px]:hidden">Agent chat</span>
        </button>
        <AgentChatWidget open={chatOpen} onClose={() => setChatOpen(false)} onSend={() => notify("Message sent to agent", "A live Media Plug specialist is reviewing your request.")} />
        <Toast toast={toast} />
      </div>
    </MotionConfig>
  );
}
