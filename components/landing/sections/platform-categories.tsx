"use client";
import { slips } from "../content";

export function PlatformCategoriesSection() {
  return (
    <section className="section" id="mp-categories">
      <div className="wrap">
        <div className="head split">
          <div>
            <p className="eyebrow mono">Platform categories</p>
            <h2>Platform categories, audited end to end.</h2>
          </div>
          <p className="lede">Every listing is vetted for real followers, clean account history, and fast escrow delivery so you never buy blind.</p>
        </div>
        <div className="principle-grid">
          {slips.map((s, index) => (
            <div key={s.title}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
              <p>{s.rows.map(([label, price]) => `${label} — ${price}`).join(" · ")}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
