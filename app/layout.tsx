import type { Metadata } from "next";
import { Geist, Geist_Mono, Fraunces, Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { MarketplaceProvider } from "@/lib/marketplace/store";
import { QueryProvider } from "@/providers/query-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";

const fraunces = Fraunces({subsets:['latin'],variable:'--font-display'});

const inter = Inter({subsets:['latin'],variable:'--font-sans'});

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
      className={cn("h-full", "antialiased", geistSans.variable, geistMono.variable, "font-sans", inter.variable, fraunces.variable)}
    >
      <body className="min-h-full flex flex-col">
        <TooltipProvider>
          <QueryProvider>
            <MarketplaceProvider>{children}</MarketplaceProvider>
          </QueryProvider>
          <Toaster position="top-right" />
        </TooltipProvider>
      </body>
    </html>
  );
}
