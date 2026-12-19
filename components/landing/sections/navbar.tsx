"use client";
import { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { cx } from "../cx";
import { brand, links } from "../content";
import { authClient } from "@/lib/auth/auth-client";
import { adminAuthClient } from "@/lib/auth/admin-auth-client";

const menuLinkVariants = {
  hidden: { opacity: 0, y: 24 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: 0.12 + i * 0.06,
      duration: 0.5,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  }),
};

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
  useEffect(() => {
    document.body.style.overflow = menu ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menu]);

  // Session-aware account link: with a customer session it points to the
  // customer dashboard, with an admin session to the admin console,
  // otherwise to the login page.
  const { data: customerSession } = authClient.useSession();
  const { data: adminSession } = adminAuthClient.useSession();
  const accountLink = customerSession?.user
    ? { href: "/dashboard/home", label: "Dashboard" }
    : adminSession?.user
      ? { href: "/admin", label: "Dashboard" }
      : { href: "/login", label: "Log in" };

  const mobileLinks = [...links, { href: accountLink.href.replace(/^\//, ""), label: accountLink.label }];

  return (
    <>
      <header
        className={cx(
          "fixed inset-x-0 top-3 mx-auto w-[min(100%-24px,1200px)] sm:w-[min(100%-48px,1200px)] z-[80] rounded-full border transition-[color,background-color,border-color,backdrop-filter,box-shadow] duration-300",
          scrolled
            ? "text-(--ink) bg-[#fef2f2e6] border-(--line) backdrop-blur-[14px] shadow-[0_8px_20px_rgba(15,23,42,0.08)]"
            : "text-[#f4ede6] bg-[#12112a]/40 border-white/15 backdrop-blur-md",
        )}
        data-scrolled={scrolled}
      >
        <div className="px-4 sm:px-6 flex items-center justify-between h-16">
          <Link
            href="/"
            className="inline-flex items-center gap-[9px] text-[21px] font-semibold tracking-[-0.035em] [&_svg]:w-6 [&_svg]:h-6"
          >
            {brand.name}
          </Link>
          <nav className="hidden min-[861px]:flex justify-evenly gap-7.5 text-[15px]" aria-label="Main">
            {links.map((link) => (
              <Link
                key={link.href}
                href={`/${link.href}`}
                className="text-inherit opacity-[0.82] transition-opacity duration-200 hover:opacity-100"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center justify-between gap-3.5">
            <Link
              href={accountLink.href}
              className="hidden min-[861px]:inline-block font-medium text-[15px] py-2 px-1 opacity-[0.86]"
            >
              {accountLink.label}
            </Link>
            <button
              type="button"
              className={cx(
                "hidden min-[861px]:inline-flex items-center justify-center gap-2 h-[38px] px-4 rounded-full font-semibold text-[14px] cursor-pointer transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-px active:scale-[0.97]",
                scrolled
                  ? "bg-(--btn-bg) text-(--btn-ink) hover:bg-(--btn-bg-hover)"
                  : "bg-[#FEF2F2] text-(--ink) hover:bg-white",
              )}
              onClick={onCta}
            >
              {brand.cta}
            </button>
            <button
              type="button"
              className="grid min-[861px]:hidden w-11 h-11 place-items-center rounded-full text-inherit cursor-pointer"
              aria-label={menu ? "Close menu" : "Open menu"}
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              <span className="block w-5 h-0.5 rounded-[2px] bg-current shadow-[0_6px_0_currentColor] -translate-y-[3px]" />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menu && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[90] bg-[#12112a]/97 backdrop-blur-2xl min-[861px]:hidden w-full"
          >
            <div className="flex h-full flex-col">
              <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
                <Link
                  href="/"
                  onClick={() => setMenu(false)}
                  className="inline-flex items-center gap-[9px] text-[21px] font-semibold tracking-[-0.035em] text-[#f4ede6] [&_svg]:w-6 [&_svg]:h-6"
                >
                  {brand.name}
                </Link>
                <button
                  type="button"
                  onClick={() => setMenu(false)}
                  aria-label="Close menu"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:bg-white/10 bg-white/10 cursor-pointer"
                >
                  <X className="size-5" />
                </button>
              </div>

              <section className="h-full w-full overflow-x-hidden overflow-y-auto px-6 pb-8">
                <nav className="flex flex-col py-8" aria-label="Mobile navigation">
                  {mobileLinks.map((link, i) => (
                    <motion.div
                      key={link.href}
                      custom={i}
                      variants={menuLinkVariants}
                      initial="hidden"
                      animate="show"
                      exit="hidden"
                      className="border-t border-white/10 py-4 first:border-t-0"
                    >
                      <Link
                        href={`/${link.href}`}
                        onClick={() => setMenu(false)}
                        className="group flex items-baseline gap-4 text-white"
                      >
                        <span className="text-sm font-semibold text-(--vesper-primary)">
                          0{i + 1}
                        </span>
                        <span className="text-3xl text-white font-medium tracking-wide transition-transform duration-300 group-hover:translate-x-2">
                          {link.label}
                        </span>
                      </Link>
                    </motion.div>
                  ))}
                </nav>

                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 16 }}
                  transition={{ delay: 0.12 + mobileLinks.length * 0.06, duration: 0.5 }}
                  className="mt-3 flex items-center justify-center"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setMenu(false);
                      onCta();
                    }}
                    className="flex w-fit items-center justify-center gap-2 rounded-full border border-white/20 py-3 px-6 text-white bg-white/10 transition-colors hover:bg-white hover:text-[#12112a] cursor-pointer"
                  >
                    {brand.cta}
                    <ArrowRight className="-rotate-45 size-3.5" />
                  </button>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ delay: 0.24 + mobileLinks.length * 0.06, duration: 0.5 }}
                  className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[0.78rem] uppercase tracking-[0.18em] text-white/65 text-center"
                >
                  <span>{brand.tagline}</span>
                </motion.div>
              </section>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
