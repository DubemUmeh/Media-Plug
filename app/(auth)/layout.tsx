"use client";

import "@/components/landing/vesper.css";
import { /* useEffect, useState,*/ type ReactNode } from "react";
// import { useRouter } from "next/navigation";
import { vesperFontVars } from "@/components/landing/fonts";
import { cx } from "@/components/landing/cx";
// import { Navbar } from "@/components/landing/sections/navbar";
// import { FooterSection } from "@/components/landing/sections/footer";

export default function AuthLayout({ children }: { children: ReactNode }) {
  // const [menu, setMenu] = useState(false);
  // const [scrolled, setScrolled] = useState(false);
  // const router = useRouter();

  // useEffect(() => {
  //   const onScroll = () => setScrolled(window.scrollY > 24);
  //   onScroll();
  //   window.addEventListener("scroll", onScroll, { passive: true });
  //   return () => window.removeEventListener("scroll", onScroll);
  // }, []);

  return (
    <div
      className={cx(
        "vesper-root min-h-svh flex flex-col bg-[#12112a] text-[#f4ede6] font-[family-name:var(--vesper-font-sans),system-ui,sans-serif] antialiased",
        vesperFontVars,
      )}
    >
      {/* <Navbar
        scrolled={scrolled}
        menu={menu}
        setMenu={setMenu}
        onCta={() => router.push("/#mp-featured")}
      /> */}
      <div className="flex-1 flex flex-col">{children}</div>
      {/* <FooterSection /> */}
    </div>
  );
}
