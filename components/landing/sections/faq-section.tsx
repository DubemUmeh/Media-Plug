"use client";
import { EgrowFaq } from "../egrow-kit";
import { faq } from "../content";

export function FaqSection() {
  return (
    <section className="section faq-section" id="mp-faq">
      <div className="wrap faq-grid">
        <div className="head">
          <p className="eyebrow mono">Questions, answered</p>
          <h2>Questions buyers ask first.</h2>
          <p className="lede">Still unsure? Open a live chat with our on-site support team anytime.</p>
        </div>
        <EgrowFaq items={faq} />
      </div>
    </section>
  );
}
