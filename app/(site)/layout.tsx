import type { ReactNode } from "react";
import "@/components/landing/vesper.css";
import "@/components/landing/egrow.css";
import { SiteChrome } from "@/components/landing/site-chrome";

/** Public pages (shop) share the landing navbar/footer chrome. */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return <SiteChrome>{children}</SiteChrome>;
}
