"use client";
import "./vesper.css";
import { useEffect, useState, useSyncExternalStore, type CSSProperties } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { ArrowRight, Check, RotateCcw, Send } from "lucide-react";
import { Button } from "./ui/button";
import { CountIn, spring } from "./motion-kit";
import { Credit, Faq, MobileMenu, Toast, useToast } from "./kit";
import { Bloom, Fireflies, Hills, Stars } from "./scene";
import { vesperFontVars } from "./fonts";
import { cx } from "./cx";
import {
  brand,
  columns,
  ctaToast,
  evening,
  faq,
  footerNote,
  links,
  marks,
  plans,
  slips,
  stats,
  team,
} from "./content";

const REDUCED = "(prefers-reduced-motion: reduce)";

/** Hydration-safe: the server (and the first client render) assume motion is allowed. */
function useReducedMotion() {
  return useSyncExternalStore(
    (notify) => {
      const mq = window.matchMedia(REDUCED);
      mq.addEventListener("change", notify);
      return () => mq.removeEventListener("change", notify);
    },
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
}

function Mark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2c.7 4.3 2.9 6.5 7.2 7.2-4.3.7-6.5 2.900-7.200 7.200-.7-4.3-2.9-6.5-7.2-7.200C9.100 8.500 11.300 6.300 12 2z"
        fill="var(--vesper-primary)"
      />
      <path d="M3.5 20.5h17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function Digest({ off, toggle, replay }: { off: boolean[]; toggle: (i: number) => void; replay: () => void }) {
  const done = off.every(Boolean);
  const count = off.filter(Boolean).length;
  return (
    <div className="vesper-digest" role="group" aria-label="Tonight's digest, a working demo">
      <div className="vesper-digest-bar">
        <p className="vesper-digest-title">Tonight&rsquo;s digest</p>
        <p className="vesper-digest-date">Thursday · Product team</p>
        <span className="vesper-chip" data-sent={done}>
          {done ? <Send size={13} /> : null}
          {done ? "Sent to the team at 18:00" : `${count} of ${team.length} signed off`}
        </span>
        <button type="button" className="vesper-replay" onClick={replay} aria-label="Replay the evening">
          <RotateCcw size={15} />
        </button>
      </div>
      <div className="vesper-digest-body">
        <div className="vesper-team">
          <h3>Sign-offs</h3>
          {team.map((m, i) => (
            <button
              key={m.name}
              type="button"
              className="vesper-member"
              aria-pressed={off[i]}
              onClick={() => toggle(i)}
            >
              <span className="vesper-avatar" style={{ background: m.color }}>
                {m.name[0]}
              </span>
              <span className="vesper-member-text">
                <b>{m.name}</b>
                <small>{off[i] ? `Signed off ${m.at}` : `${m.role} · still on`}</small>
              </span>
              <span className="vesper-tick" aria-hidden="true">
                {off[i] ? <Check size={14} strokeWidth={3} /> : null}
              </span>
            </button>
          ))}
        </div>
        <div className="vesper-sheet-page">
          {columns.map((c) => {
            const lines = team.flatMap((m, i) =>
              off[i] ? m.lines.filter((l) => l.col === c.id).map((l) => ({ ...l, who: m.name })) : [],
            );
            return (
              <div className="vesper-col" key={c.id}>
                <h4>
                  <i style={{ background: c.color }} />
                  {c.title}
                  <span>{lines.length}</span>
                </h4>
                <AnimatePresence initial={false} mode="popLayout">
                  {lines.length === 0 ? (
                    <motion.p
                      key="empty"
                      className="vesper-empty"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      {c.empty}
                    </motion.p>
                  ) : (
                    lines.map((l) => (
                      <motion.div
                        key={l.text}
                        layout
                        className="vesper-line"
                        initial={{ opacity: 0, y: 10, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.97 }}
                        transition={spring}
                      >
                        {l.text}
                        <small>
                          {l.who} · {l.src}
                        </small>
                      </motion.div>
                    ))
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function VesperLanding({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  const [manual, setManual] = useState<boolean[]>(() => team.map(() => false));
  const [auto, setAuto] = useState(true);
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { toast, notify } = useToast();
  // With reduced motion the evening is shown already finished, with no timers.
  const off = reduce && auto ? team.map(() => true) : manual;
  const count = off.filter(Boolean).length;
  const start = () => notify(ctaToast.title, ctaToast.description);

  // The evening plays once: one teammate signs off after another.
  useEffect(() => {
    if (!auto || reduce || count >= team.length) return;
    const id = window.setTimeout(
      () => setManual((o) => o.map((v, i) => (i === count ? true : v))),
      count === 0 ? 1400 : 1700,
    );
    return () => window.clearTimeout(id);
  }, [auto, count, reduce]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const toggle = (i: number) => {
    setAuto(false);
    setManual(off.map((v, j) => (j === i ? !v : v)));
  };
  const replay = () => {
    setManual(team.map(() => false));
    setAuto(true);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className={cx("vesper-root", vesperFontVars, className)}>
        <a className="vesper-skip" href="#vesper-main">
          Skip to content
        </a>
        <header className="vesper-header" data-scrolled={scrolled}>
          <div className="vesper-wrap vesper-header-in">
            <a href="#vesper-top" className="vesper-brand">
              <Mark /> {brand.name}
            </a>
            <nav className="vesper-nav-links" aria-label="Main">
              {links.map((l) => (
                <a key={l.href} href={l.href}>
                  {l.label}
                </a>
              ))}
            </nav>
            <div className="vesper-nav-right">
              <button type="button" className="vesper-text-button vesper-nav-extra" onClick={start}>
                Log in
              </button>
              <Button size="sm" className="vesper-nav-extra" onClick={start}>
                {brand.cta}
              </Button>
              <button
                type="button"
                className="vesper-menu-button"
                aria-label="Open menu"
                onClick={() => setMenu(true)}
              >
                <span />
              </button>
            </div>
          </div>
        </header>
        <MobileMenu
          open={menu}
          onOpenChange={setMenu}
          name={brand.name}
          tagline={brand.tagline}
          links={links}
          cta={brand.cta}
          onCta={start}
        />

        <main id="vesper-main">
          <section
            className="vesper-hero"
            id="vesper-top"
            style={{ "--vesper-t": count / team.length } as CSSProperties}
          >
            <div className="vesper-sky" aria-hidden="true">
              <div className="vesper-sun" />
            </div>
            <Stars />
            <Hills />
            <div className="vesper-wrap vesper-hero-copy">
              <p className="vesper-pill">An end-of-day digest for teams</p>
              <h1>
                The day, wrapped up
                <br />
                before you <em>leave.</em>
              </h1>
              <p className="vesper-hero-sub">
                {brand.name} reads what your team shipped, what got stuck and what is due tomorrow. At six, everyone
                gets one short page.
              </p>
              <div className="vesper-hero-actions">
                <Button size="lg" onClick={start}>
                  Start with tonight&rsquo;s digest <ArrowRight size={17} />
                </Button>
                <p className="vesper-hero-note">Free for teams of up to 10</p>
              </div>
            </div>
            <Digest off={off} toggle={toggle} replay={replay} />
            <Bloom />
            <Fireflies />
            <div className="vesper-hero-logos">
              <div className="vesper-wrap">
                <p>
                  Teams that close the day
                  <br />
                  with {brand.name}
                </p>
                <ul>
                  {marks.map((m, i) => (
                    <li key={m} data-style={i}>
                      {m}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section className="vesper-section" id="vesper-page">
            <div className="vesper-wrap">
              <div className="vesper-head vesper-center">
                <h2>One page, three answers.</h2>
                <p className="vesper-lede">
                  Every evening the same three questions get answered, in the same order, so the page takes minutes
                  and never needs a meeting.
                </p>
              </div>
              <div className="vesper-slips">
                {slips.map((s) => (
                  <motion.article
                    className="vesper-slip"
                    key={s.title}
                    style={{ "--vesper-c": s.color } as CSSProperties}
                    whileHover={{ y: -6 }}
                    transition={spring}
                  >
                    <h3>
                      <i />
                      {s.title}
                    </h3>
                    <p>{s.text}</p>
                    <ul>
                      {s.rows.map(([a, b]) => (
                        <li key={a}>
                          {a}
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </motion.article>
                ))}
              </div>
            </div>
          </section>

          <section className="vesper-section vesper-evening" id="vesper-evening">
            <div className="vesper-wrap vesper-evening-grid">
              <div className="vesper-head">
                <h2>
                  How the evening <em>goes.</em>
                </h2>
                <p className="vesper-lede">Four moments, the same every day. Nobody has to remember to do anything.</p>
              </div>
              <ol className="vesper-timeline">
                {evening.map((e) => (
                  <li key={e.time}>
                    <time>{e.time}</time>
                    <div>
                      <h3>{e.title}</h3>
                      <p>{e.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section className="vesper-section vesper-proof">
            <div className="vesper-wrap">
              <blockquote>
                <p>&ldquo;We cancelled the 5:30 status meeting in the second week. The page says it better.&rdquo;</p>
                <footer>Head of Product at Halden, a team of 34</footer>
              </blockquote>
              <dl className="vesper-stats">
                {stats.map((s) => (
                  <div key={s.label}>
                    <dt>
                      <CountIn value={s.value} suffix={s.suffix} />
                    </dt>
                    <dd>{s.label}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          <section className="vesper-section" id="vesper-pricing">
            <div className="vesper-wrap">
              <div className="vesper-head vesper-center">
                <h2>Two plans. One evening each.</h2>
                <p className="vesper-lede">Start free with one team. Pay when the whole company wants its evenings back.</p>
              </div>
              <div className="vesper-plans">
                {plans.map((p) => (
                  <article className="vesper-plan" key={p.name} data-featured={p.featured}>
                    <h3>{p.name}</h3>
                    <p className="vesper-price">
                      {p.price} <span>{p.note}</span>
                    </p>
                    <ul>
                      {p.features.map((f) => (
                        <li key={f}>
                          <Check size={16} strokeWidth={2.4} /> {f}
                        </li>
                      ))}
                    </ul>
                    <Button variant={p.featured ? "default" : "outline"} onClick={start}>
                      {p.cta}
                    </Button>
                  </article>
                ))}
              </div>
              <p className="vesper-fine">Prices are invented for this concept. Nothing is billed.</p>
            </div>
          </section>

          <section className="vesper-section" id="vesper-faq">
            <div className="vesper-wrap vesper-faq-grid">
              <div className="vesper-head">
                <h2>Questions people ask first.</h2>
              </div>
              <Faq items={faq} />
            </div>
          </section>

          <section className="vesper-dawn">
            <div className="vesper-wrap">
              <h2>
                Tomorrow starts <em>clear.</em>
              </h2>
              <p>Connect one team tonight. The first page arrives at six.</p>
              <Button size="lg" onClick={start}>
                Start with tonight&rsquo;s digest <ArrowRight size={17} />
              </Button>
            </div>
            <Hills className="vesper-hills vesper-dawn-hills" />
          </section>
        </main>

        <footer className="vesper-footer">
          <div className="vesper-wrap">
            <div className="vesper-footer-top">
              <a href="#vesper-top" className="vesper-brand">
                <Mark /> {brand.name}
              </a>
              <nav aria-label="Footer">
                {links.map((l) => (
                  <a key={l.href} href={l.href}>
                    {l.label}
                  </a>
                ))}
              </nav>
            </div>
            <Credit name={brand.name} note={footerNote} />
          </div>
        </footer>
        <Toast toast={toast} />
      </div>
    </MotionConfig>
  );
}
