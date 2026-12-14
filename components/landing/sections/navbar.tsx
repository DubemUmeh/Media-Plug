"use client";
import Link from "next/link";
import { Button } from "../ui/button";
import { MobileMenu } from "../kit";
import { brand, links } from "../content";
import { Mark } from "../social-icon";

export function Navbar({
  scrolled,
  menu,
  setMenu,
  onCta,
}: {
  scrolled: boolean;
  menu: boolean;
  setMenu: (open: boolean) => void;
  onCta: () => void;
}) {
  return (
    <>
      <header
        data-scrolled={scrolled}
        className={
          scrolled
            ? "fixed inset-x-0 top-0 z-40 border-b border-white/15 bg-[#12112ad9] backdrop-blur-[14px] transition-colors duration-300"
            : "fixed inset-x-0 top-0 z-40 border-b border-transparent transition-colors duration-300"
        }
      >
        <div className="w-[min(100%-36px,1160px)] sm:w-[min(100%-48px,1160px)] mx-auto flex items-center justify-between h-[72px]">
          <Link
            href="/"
            className="inline-flex items-center gap-[9px] font-[family-name:var(--vesper-font-serif),Georgia,serif] text-[26px] tracking-[-0.01em] text-[#f4ede6] [&_svg]:w-6 [&_svg]:h-6"
          >
            <Mark /> {brand.name}
          </Link>
          <nav className="hidden min-[861px]:flex gap-[30px] text-[15px] text-[#f4ede6]" aria-label="Main">
            {links.map((l) => (
              <Link key={l.href} href={`/${l.href}`} className="opacity-80 hover:opacity-100 transition-opacity duration-200">
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3.5 text-[#f4ede6]">
            <Link
              href="/login"
              className="hidden min-[861px]:inline-flex items-center text-[15px] font-medium px-1 py-2 opacity-85 hover:opacity-100 transition-opacity"
            >
              Log in
            </Link>
            <Button size="sm" className="hidden min-[861px]:inline-flex" onClick={onCta}>
              {brand.cta}
            </Button>
            <button
              type="button"
              className="grid min-[861px]:hidden w-11 h-11 place-items-center rounded-xl cursor-pointer"
              aria-label="Open menu"
              onClick={() => setMenu(true)}
            >
              <span className="block w-5 h-[2px] rounded-sm bg-current shadow-[0_6px_0_currentColor] -translate-y-[3px]" />
            </button>
          </div>
        </div>
      </header>
      <MobileMenu
        open={menu}
        onOpenChange={setMenu}
        name={brand.name}
        tagline={brand.tagline}
        links={links.map((l) => ({ ...l, href: `/${l.href}` }))}
        cta={brand.cta}
        onCta={onCta}
      />
    </>
  );
}
