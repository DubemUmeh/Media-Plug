import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Sans, Playfair_Display } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { MarketplaceProvider } from "@/lib/marketplace/store";
import { TooltipProvider } from "@/components/ui/tooltip";

const playfairDisplayHeading = Playfair_Display({subsets:['latin'],variable:'--font-heading'});

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Media Plug — Verified Social Media Accounts Marketplace",
  description:
    "Browse and purchase aged, verified social media accounts with instant escrow transfer, original email access, and a 48-hour replacement guarantee.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn("h-full", "antialiased", geistSans.variable, geistMono.variable, "font-sans", geist.variable, playfairDisplayHeading.variable)}
    >
      <body className="min-h-full flex flex-col">
        <TooltipProvider>
          <MarketplaceProvider>{children}</MarketplaceProvider>
        </TooltipProvider>
      </body>
    </html>
  );
}
