"use client";
import Link from "next/link";
import { Credit } from "../kit";
import { brand, footerNote, links } from "../content";
import { Mark } from "../social-icon";

export function FooterSection() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-cols">
          <div className="footer-brand">
            <Link href="/" className="brand"><Mark /> {brand.name}</Link>
            <p>{brand.tagline}</p>
          </div>
          <nav aria-label="Footer">
            <p>Explore</p>
            {links.map((link) => <Link key={link.href} href={`/${link.href}`}>{link.label}</Link>)}
          </nav>
          <nav aria-label="Legal">
            <p>Legal</p>
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
          </nav>
        </div>
        <Credit name={brand.name} note={footerNote} />
      </div>
    </footer>
  );
}
