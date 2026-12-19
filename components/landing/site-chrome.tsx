"use client";
import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "./sections/navbar";
import { FooterSection } from "./sections/footer";
import { vesperFontVars } from "./fonts";
import { cx } from "./cx";

/**
 * Public-site chrome for the (site) route group (shop pages): the same
 * landing navbar/footer and vesper styling as the home page, with the CTA
 * wired to the public shop instead of the landing toast.
 */
export function SiteChrome({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      className={cx(
        "vesper-root relative min-h-svh bg-(--vesper-bg) text-[var(--vesper-ink)] font-[family-name:var(--vesper-font-sans),system-ui,sans-serif] text-[16px] leading-[1.55] antialiased overflow-x-clip selection:bg-[var(--vesper-primary)] selection:text-[var(--vesper-primary-ink)]",
        vesperFontVars,
      )}
    >
      <div className="egrow-landing egrow-nav-shell">
        <Navbar scrolled={scrolled} menu={menu} setMenu={setMenu} onCta={() => router.push("/shop")} />
      </div>
      <main>{children}</main>
      {/* Cancel the footer's landing-page top margin/padding so full-bleed
          public pages run straight into the footer with no empty strip. */}
      <div className="egrow-landing [&>footer]:mt-0 [&>footer]:pt-0">
        <FooterSection />
      </div>
    </div>
  );
}
