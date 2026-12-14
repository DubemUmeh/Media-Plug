import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service — Media Plug",
  description: "Terms governing account purchases, wallet funding, escrow handoff, and warranties on Media Plug.",
};

const sections = [
  {
    title: "1. Acceptance of Terms",
    body: "By creating a Media Plug account, funding your wallet, or completing a purchase through a direct payment URL, you agree to these Terms of Service and our Privacy Policy.",
  },
  {
    title: "2. Verified Account Marketplace",
    body: "Media Plug provides an escrow-protected marketplace for purchasing aged and audited social media accounts across supported platforms. All listings include documented audience metrics and clean policy checks prior to listing.",
  },
  {
    title: "3. Wallet Funding & Direct Payment URLs",
    body: "You may fund your Media Plug wallet balance in advance for instant checkout, or pay directly for individual listings using our hosted payment URL without funding an account. Wallet balances are non-transferable outside the Media Plug platform.",
  },
  {
    title: "4. Escrow Handoff & Buyer Verification",
    body: "Funds remain protected in escrow during credential delivery. Upon receiving the account credentials and original email (OGE), you are responsible for promptly verifying access, updating passwords, and enabling two-factor authentication (2FA).",
  },
  {
    title: "5. 48-Hour Replacement Warranty",
    body: "Every completed order includes a 48-hour replacement guarantee covering credential defects or unexpected access issues present at handoff. Changes made by the buyer that violate platform rules after delivery are outside warranty coverage.",
  },
  {
    title: "6. Acceptable Use & Compliance",
    body: "Buyers must use purchased accounts in accordance with applicable laws and platform policies. Fraudulent chargebacks, unauthorized access attempts, or abuse of live support agents may result in immediate account suspension.",
  },
];

export default function TermsPage() {
  return (
    <main className="flex-1 bg-white text-[#141414]">
      <div className="mx-auto w-full max-w-4xl px-5 py-10 sm:px-8 sm:py-14">
        <div className="border-b border-neutral-200 pb-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-[oklch(65.33%_0.2227_34.41)]">
            Legal
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-semibold tracking-tight">Terms of Service</h1>
          <p className="mt-2 text-sm text-neutral-500">Last updated: December 6, 2026</p>
        </div>

        <div className="mt-8 space-y-8">
          {sections.map((sec) => (
            <section key={sec.title} className="space-y-2">
              <h2 className="text-lg font-semibold text-[#141414]">{sec.title}</h2>
              <p className="text-sm sm:text-base leading-relaxed text-neutral-600">{sec.body}</p>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
