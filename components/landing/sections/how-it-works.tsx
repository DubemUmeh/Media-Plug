"use client";
import { ArrowRight, ExternalLink, MessageCircle } from "lucide-react";
import { Button } from "../ui/button";
import { paymentModes, processSteps } from "../content";

export function HowItWorksSection({
  onFundWallet,
  onDirectPay,
  onOpenChat,
}: {
  onFundWallet: () => void;
  onDirectPay: (label: string, url: string) => void;
  onOpenChat: () => void;
}) {
  return (
    <section
      className="py-[clamp(84px,10vw,140px)] bg-[linear-gradient(180deg,#12112a,#0d0c21_50%,#12112a)] text-[#f4ede6]"
      id="mp-process"
    >
      <div className="w-[min(100%-36px,1160px)] sm:w-[min(100%-48px,1160px)] mx-auto grid grid-cols-[0.9fr_1.1fr] max-[960px]:grid-cols-1 gap-[clamp(32px,6vw,96px)] items-start">
        <div className="sticky top-[120px] max-[960px]:static">
          <h2 className="font-light text-[clamp(36px,4.8vw,66px)] leading-none tracking-[-0.03em] text-balance">
            How it <em>works.</em>
          </h2>
          <p className="mt-[18px] max-w-[52ch] text-[18px] text-[#b6adc8] text-pretty">
            Create a free account, fund your wallet or pay directly via a payment URL, pick a service, and track your
            order in real time.
          </p>

          <div className="mt-7 grid gap-3">
            {paymentModes.map((mode) => (
              <div className="px-5 py-[18px] rounded-[18px] bg-white/[0.04] border border-white/10" key={mode.title}>
                <span className="inline-block text-[11.5px] font-semibold tracking-[0.03em] uppercase text-[#f5946a]">
                  {mode.badge}
                </span>
                <h3 className="mt-1 text-[17px] font-semibold">{mode.title}</h3>
                <p className="mt-1 text-[14px] text-[#b6adc8]">{mode.description}</p>
                {mode.url ? (
                  <button
                    type="button"
                    className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#ffd3a8] hover:underline underline-offset-[3px] cursor-pointer"
                    onClick={() => onDirectPay("Hosted Checkout", mode.url!)}
                  >
                    {mode.cta} <ExternalLink size={14} />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#ffd3a8] hover:underline underline-offset-[3px] cursor-pointer"
                    onClick={onFundWallet}
                  >
                    {mode.cta} <ArrowRight size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="mt-4 px-[18px] py-4 rounded-[18px] bg-[#f5946a]/10 border border-[#f5946a]/25 flex items-center justify-between gap-3.5 flex-wrap">
            <div>
              <strong className="block text-[14.5px]">Need help with an order?</strong>
              <p className="text-[13px] text-[#b6adc8]">
                Chat directly with a Media Plug agent right on the site for any issue.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={onOpenChat}>
              <MessageCircle size={15} /> Chat with agent
            </Button>
          </div>
        </div>

        <ol className="relative grid gap-11 pl-[34px] before:content-[''] before:absolute before:left-1 before:top-3.5 before:bottom-3.5 before:w-[2px] before:rounded-[2px] before:bg-[linear-gradient(180deg,var(--vesper-primary),var(--vesper-rose)_30%,#3d3570_62%,var(--vesper-glow))]">
          {processSteps.map((e) => (
            <li
              key={e.time}
              className="relative grid grid-cols-[120px_1fr] max-[760px]:grid-cols-1 max-[760px]:gap-1.5 gap-5 items-start before:content-[''] before:absolute before:-left-[35px] before:top-3.5 before:w-3 before:h-3 before:rounded-full before:bg-[#12112a] before:border-2 before:border-[#f4ede6]"
            >
              <time className="font-[family-name:var(--vesper-font-serif),serif] font-light text-[44px] leading-none tracking-[-0.03em] tabular-nums">
                {e.time}
              </time>
              <div>
                <h3 className="text-[19px] font-semibold leading-[1.3]">{e.title}</h3>
                <p className="mt-1.5 text-[#b6adc8] max-w-[44ch]">{e.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
