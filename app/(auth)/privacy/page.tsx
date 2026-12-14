import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — Media Plug",
  description: "How Media Plug collects, uses, and protects your account, wallet, and order data.",
};

const sections = [
  {
    title: "1. Information We Collect",
    body: "When you create a Media Plug account, fund your wallet, or complete a purchase via a direct payment URL, we collect your name, email address, encrypted authentication credentials, and order metadata required to fulfill and track your social media account transfer.",
  },
  {
    title: "2. How We Use Your Data",
    body: "We use your information strictly to operate the Media Plug marketplace—specifically to process escrow-protected payments, deliver original email (OGE) and account credentials, provide real-time order tracking, and connect you with live support agents when needed.",
  },
  {
    title: "3. Payment & Wallet Security",
    body: "Wallet top-ups and direct checkout links are processed through PCI-compliant payment providers. Media Plug does not store raw credit card numbers or private wallet keys on our application servers.",
  },
  {
    title: "4. Credential Vault & Order Logs",
    body: "Transferred account credentials are encrypted in transit and at rest. Once you confirm delivery and update your 2FA and recovery details, temporary handoff records are purged on a rolling schedule.",
  },
  {
    title: "5. Cookies & Essential Storage",
    body: "We use essential session cookies to keep you signed in, preserve your cart or selected platform filters, and protect against unauthorized access. We do not sell your personal information to third-party data brokers.",
  },
  {
    title: "6. Your Rights & Contact",
    body: "You may request access to, correction of, or deletion of your Media Plug account data at any time by contacting our support team through the on-site live agent chat or emailing privacy@mediaplug.store.",
  },
];

export default function PrivacyPolicyPage() {
  return (
    <main className="flex-1 bg-white text-[#141414]">
      <div className="mx-auto w-full max-w-4xl px-5 py-10 sm:px-8 sm:py-14">
        <div className="border-b border-neutral-200 pb-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-[oklch(65.33%_0.2227_34.41)]">
            Legal
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-semibold tracking-tight">Privacy Policy</h1>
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
