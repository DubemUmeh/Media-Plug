"use client";
import { Faq } from "../kit";
import { faq } from "../content";

export function FaqSection() {
  return (
    <section className="py-[clamp(84px,10vw,140px)] bg-[#12112a] text-[#f4ede6]" id="mp-faq">
      <div className="w-[min(100%-36px,1160px)] sm:w-[min(100%-48px,1160px)] mx-auto grid grid-cols-[0.8fr_1.2fr] max-[960px]:grid-cols-1 gap-[clamp(32px,6vw,96px)] items-start">
        <div>
          <h2 className="font-light text-[clamp(36px,4.8vw,66px)] leading-none tracking-[-0.03em] text-balance">
            Questions buyers ask first.
          </h2>
          <p className="mt-[18px] max-w-[52ch] text-[18px] text-[#b6adc8] text-pretty">
            Still unsure? Open a live chat with our on-site support team anytime.
          </p>
        </div>
        <Faq items={faq} />
      </div>
    </section>
  );
}
