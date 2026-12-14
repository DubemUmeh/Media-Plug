"use client";
import Link from "next/link";
import { Credit } from "../kit";
import { brand, footerNote, links } from "../content";
import { Mark } from "../social-icon";

export function FooterSection() {
  return (
    <footer className="pt-11 pb-[52px] bg-[#171232] text-[#f4ede6]">
      <div className="w-[min(100%-36px,1160px)] sm:w-[min(100%-48px,1160px)] mx-auto">
        <div className="flex items-center justify-between gap-6 flex-wrap pb-7 border-b border-white/10">
          <Link
            href="/"
            className="inline-flex items-center gap-[9px] font-[family-name:var(--vesper-font-serif),Georgia,serif] text-[26px] tracking-[-0.01em] [&_svg]:w-6 [&_svg]:h-6"
          >
            <Mark /> {brand.name}
          </Link>
          <nav aria-label="Footer" className="flex gap-[26px] flex-wrap text-[15px] text-[#b6adc8]">
            {links.map((l) => (
              <Link key={l.href} href={`/${l.href}`} className="hover:text-[#f4ede6] transition-colors">
                {l.label}
              </Link>
            ))}
            <Link href="/terms" className="hover:text-[#f4ede6] transition-colors">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-[#f4ede6] transition-colors">
              Privacy
            </Link>
          </nav>
        </div>
        <Credit name={brand.name} note={footerNote} />
      </div>
    </footer>
  );
}
