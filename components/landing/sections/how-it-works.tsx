"use client";
import { ArrowRight, Check, ExternalLink, MessageCircle } from "lucide-react";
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
    <section className="section" id="mp-process">
      <div className="wrap">
        <div className="head split">
          <div>
            <p className="eyebrow mono">The Media Plug process</p>
            <h2>How it works.</h2>
          </div>
          <p className="lede">Create a free account, fund your wallet or pay directly via a payment URL, pick a service, and track your order in real time.</p>
        </div>
        <div className="bento">
          {paymentModes.map((mode) => (
            <article className="tile" key={mode.title}>
              <span className="eyebrow mono">{mode.badge}</span>
              <h3>{mode.title}</h3>
              <p>{mode.description}</p>
              {mode.url ? (
                <button type="button" className="button button-sm mt-5" onClick={() => onDirectPay("Hosted Checkout", mode.url!)}>
                  {mode.cta} <ExternalLink size={14} />
                </button>
              ) : (
                <button type="button" className="button button-sm mt-5" onClick={onFundWallet}>
                  {mode.cta} <ArrowRight size={14} />
                </button>
              )}
            </article>
          ))}
        </div>
        <ol className="steps">
          {processSteps.map((step, index) => (
            <li key={step.time}>
              <div className="step-art">
                {index === 0 ? (
                  <div className="goal-art"><span className="goal-ring"><i /></span><b>01 / ACCOUNT</b><strong>Start here.</strong><small>Profile · wishlist · dashboard</small></div>
                ) : index === 1 ? (
                  <div className="balance-art"><div><i /><i /><i /></div><b>02 / PAYMENT</b><strong>Choose how to pay.</strong><small>Wallet · direct checkout</small></div>
                ) : (
                  <div className="review-art"><span><Check size={16} /> {index === 2 ? "Service selected" : "Transfer tracked"}</span><span><Check size={16} /> {index === 2 ? "Niche confirmed" : "Credentials delivered"}</span><span><Check size={16} /> {index === 2 ? "Audience reviewed" : "Ownership signed off"}</span></div>
                )}
              </div>
              <span className="step-n mono">{step.time}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 rounded-[14px] bg-[var(--surface)] p-5 shadow-[0_0_0_1px_var(--line-soft)]">
          <div>
            <strong className="block text-[15px]">Need help with an order?</strong>
            <p className="mt-1 max-w-[52ch] text-[14px] text-[var(--muted)]">Chat directly with a Media Plug agent right on the site for any issue.</p>
          </div>
          <Button variant="outline" size="sm" className="button button-outline button-sm" onClick={onOpenChat}>
            <MessageCircle size={15} /> Chat with agent
          </Button>
        </div>
      </div>
    </section>
  );
}
