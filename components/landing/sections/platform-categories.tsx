"use client";
import type { CSSProperties } from "react";
import { motion } from "motion/react";
import { spring } from "../motion-kit";
import { slips } from "../content";

export function PlatformCategoriesSection() {
  return (
    <section className="py-[clamp(84px,10vw,140px)] bg-[#12112a] text-[#f4ede6]" id="mp-categories">
      <div className="w-[min(100%-36px,1160px)] sm:w-[min(100%-48px,1160px)] mx-auto">
        <div className="text-center">
          <h2 className="font-light text-[clamp(36px,4.8vw,66px)] leading-none tracking-[-0.03em] text-balance">
            Platform categories, audited end to end.
          </h2>
          <p className="mt-[18px] mx-auto max-w-[52ch] text-[18px] text-[#b6adc8] text-pretty">
            Every listing is vetted for real followers, clean account history, and fast escrow delivery so you never
            buy blind.
          </p>
        </div>
        <div className="mt-14 grid grid-cols-3 max-[960px]:grid-cols-1 gap-8">
          {slips.map((s) => (
            <motion.article
              className="relative isolate p-8 rounded-[1.5rem] border border-[#2ea0a0] text-[#eee] bg-[teal] [background-image:url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZlcnNpb249IjEuMSIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiIHhtbG5zOnN2Z2pzPSJodHRwOi8vc3ZnanMuZGV2L3N2Z2pzIiB2aWV3Qm94PSIwIDAgNzAwIDcwMCIgd2lkdGg9IjcwMCIgaGVpZ2h0PSI3MDAiIG9wYWNpdHk9IjAuODQiPjxkZWZzPjxmaWx0ZXIgaWQ9Im5ubm9pc2UtZmlsdGVyIiB4PSItMjAlIiB5PSItMjAlIiB3aWR0aD0iMTQwJSIgaGVpZ2h0PSIxNDAlIiBmaWx0ZXJVbml0cz0ib2JqZWN0Qm91bmRpbmdCb3giIHByaW1pdGl2ZVVuaXRzPSJ1c2VyU3BhY2VPblVzZSIgY29sb3ItaW50ZXJwb2xhdGlvbi1maWx0ZXJzPSJsaW5lYXJSR0IiPgoJPGZlVHVyYnVsZW5jZSB0eXBlPSJ0dXJidWxlbmNlIiBiYXNlRnJlcXVlbmN5PSIwLjIiIG51bU9jdGF2ZXM9IjQiIHNlZWQ9IjE1IiBzdGl0Y2hUaWxlcz0ic3RpdGNoIiB4PSIwJSIgeT0iMCUiIHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIHJlc3VsdD0idHVyYnVsZW5jZSI+PC9mZVR1cmJ1bGVuY2U+Cgk8ZmVTcGVjdWxhckxpZ2h0aW5nIHN1cmZhY2VTY2FsZT0iMjYiIHNwZWN1bGFyQ29uc3RhbnQ9IjMiIHNwZWN1bGFyRXhwb25lbnQ9IjIwIiBsaWdodGluZy1jb2xvcj0iIzA1Njk2OSIgeD0iMCUiIHk9IjAlIiB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBpbj0idHVyYnVsZW5jZSIgcmVzdWx0PSJzcGVjdWxhckxpZ2h0aW5nIj4KICAgIAkJPGZlRGlzdGFudExpZ2h0IGF6aW11dGg9IjMiIGVsZXZhdGlvbj0iMTc4Ij48L2ZlRGlzdGFudExpZ2h0PgogIAk8L2ZlU3BlY3VsYXJMaWdodGluZz4KICAKPC9maWx0ZXI+PC9kZWZzPjxyZWN0IHdpZHRoPSI3MDAiIGhlaWdodD0iNzAwIiBmaWxsPSJ0cmFuc3BhcmVudCI+PC9yZWN0PjxyZWN0IHdpZHRoPSI3MDAiIGhlaWdodD0iNzAwIiBmaWxsPSIjMDU2OTY5IiBmaWx0ZXI9InVybCgjbm5ub2lzZS1maWx0ZXIpIj48L3JlY3Q+PC9zdmc+'),linear-gradient(#ffffff11,#00000022)] shadow-[0_0.5rem_1rem_rgb(0_0_0/0.1),0_1rem_3rem_rgb(0_0_0/0.15)] after:block after:content-[''] after:absolute after:inset-0 after:bg-[#00414c] after:rounded-[inherit] after:rotate-[8deg] after:scale-95 after:mix-blend-overlay after:opacity-50 after:pointer-events-none"
              key={s.title}
              style={{ "--vesper-c": s.color } as CSSProperties}
              whileHover={{ y: -6 }}
              transition={spring}
            >
              <h3 className="relative z-10 flex items-center gap-2.5 font-[family-name:var(--vesper-font-serif),serif] font-normal text-[34px] tracking-[-0.02em]">
                {s.title}
              </h3>
              <p className="relative z-10 mt-2.5 mb-[22px] text-[#eee]/75 text-[15.5px]">{s.text}</p>
              <ul className="relative z-10">
                {s.rows.map(([a, b]) => (
                  <li key={a} className="flex justify-between gap-3 py-[13px] border-t border-white/15 text-[14.5px]">
                    {a}
                    <span className="flex-none text-[#eee]/70 text-[13px]">{b}</span>
                  </li>
                ))}
              </ul>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
