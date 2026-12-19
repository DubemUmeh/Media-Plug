"use client";
import Link from "next/link";
import { Credit } from "../kit";
import { brand, footerNote, links } from "../content";
import { Mark } from "../social-icon";

export function FooterSection() {
  return (
    <footer className="mt-[clamp(88px,11vw,150px)] pt-3 pb-8">
      <div className="w-[min(100%-24px,1416px)] mx-auto pt-[clamp(28px,4vw,56px)] px-[clamp(18px,3.4vw,48px)] pb-0 rounded-[32px] bg-(--surface) shadow-[0_0_0_1px_var(--line-soft)]">
        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,0.6fr))] gap-8 py-[clamp(28px,4vw,48px)]">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-[9px] text-[21px] font-semibold tracking-[-0.035em] [&_svg]:w-6 [&_svg]:h-6"
            >
              <Mark /> {brand.name}
            </Link>
            <p className="mt-3 max-w-[34ch] text-(--muted)">{brand.tagline}</p>
          </div>
          <nav className="grid content-start gap-2.5 text-[15px]" aria-label="Footer">
            <p className="mb-1 font-semibold">Explore</p>
            {links.map((link) => (
              <Link
                key={link.href}
                href={`/${link.href}`}
                className="inline-flex items-center gap-1 w-fit text-(--muted) transition-colors duration-200 hover:text-(--ink)"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <nav className="grid content-start gap-2.5 text-[15px]" aria-label="Legal">
            <p className="mb-1 font-semibold">Legal</p>
            <Link
              href="/terms"
              className="inline-flex items-center gap-1 w-fit text-(--muted) transition-colors duration-200 hover:text-(--ink)"
            >
              Terms
            </Link>
            <Link
              href="/privacy"
              className="inline-flex items-center gap-1 w-fit text-(--muted) transition-colors duration-200 hover:text-(--ink)"
            >
              Privacy
            </Link>
          </nav>
        </div>
        <Credit name={brand.name} note={footerNote} />
      </div>
    </footer>
  );
}
