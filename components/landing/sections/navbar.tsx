"use client";
import Link from "next/link";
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
      <header className={scrolled ? "header is-scrolled" : "header"} data-scrolled={scrolled}>
        <div className="wrap header-in">
          <Link href="/" className="brand"><Mark /> {brand.name}</Link>
          <nav className="nav-links" aria-label="Main">
            {links.map((link) => <Link key={link.href} href={`/${link.href}`}>{link.label}</Link>)}
          </nav>
          <div className="nav-right">
            <Link href="/login" className="nav-button nav-extra">Log in</Link>
            <button type="button" className="button button-sm nav-extra" onClick={onCta}>{brand.cta}</button>
            <button type="button" className="menu-button" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} onClick={() => setMenu(!menu)}>
              <span />
            </button>
          </div>
        </div>
      </header>
      {menu ? (
        <div className="mobile-menu">
          <p>{brand.tagline}</p>
          <nav aria-label="Mobile navigation">
            {links.map((link) => <Link key={link.href} href={`/${link.href}`} onClick={() => setMenu(false)}>{link.label}</Link>)}
            <Link href="/login" onClick={() => setMenu(false)}>Log in</Link>
          </nav>
          <button type="button" className="button" onClick={() => { setMenu(false); onCta(); }}>{brand.cta}</button>
        </div>
      ) : null}
    </>
  );
}
