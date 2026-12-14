"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./ui/accordion";
import { Button } from "./ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "./ui/sheet";
import { spring } from "./motion-kit";

export type NavLink = { href: string; label: string };

type ToastMessage = { id: number; title: string; description: string };

/** Tiny self-contained toast, so the landing needs no extra toast library. */
export function useToast(duration = 2800) {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const timer = useRef<number>(0);
  const notify = useCallback(
    (title: string, description: string) => {
      window.clearTimeout(timer.current);
      setToast({ id: Date.now(), title, description });
      timer.current = window.setTimeout(() => setToast(null), duration);
    },
    [duration],
  );
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return { toast, notify };
}

export function Toast({ toast }: { toast: ToastMessage | null }) {
  return (
    <div
      className="fixed left-0 right-0 bottom-[max(22px,env(safe-area-inset-bottom))] z-[70] flex justify-center px-4 pointer-events-none"
      aria-live="polite"
    >
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            className="flex flex-col gap-0.5 w-[min(92vw,360px)] px-4 py-3.5 rounded-[14px] bg-[var(--vesper-toast-bg)] text-[var(--vesper-toast-ink)] shadow-[0_18px_50px_-18px_#000a] font-[family-name:var(--vesper-font-sans),system-ui,sans-serif]"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={spring}
          >
            <span className="font-semibold text-[14px]">{toast.title}</span>
            <span className="text-[13px] opacity-75">{toast.description}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function MobileMenu({
  open,
  onOpenChange,
  name,
  tagline,
  links,
  cta,
  onCta,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  tagline: string;
  links: NavLink[];
  cta: string;
  onCta: () => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetTitle>{name}</SheetTitle>
        <SheetDescription>{tagline}</SheetDescription>
        <nav className="flex flex-col mb-6" aria-label="Mobile">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => onOpenChange(false)}
              className="py-3.5 border-b border-white/15 text-[18px] no-underline text-inherit"
            >
              {l.label}
            </a>
          ))}
        </nav>
        <Button
          onClick={() => {
            onOpenChange(false);
            onCta();
          }}
        >
          {cta}
        </Button>
      </SheetContent>
    </Sheet>
  );
}

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <Accordion>
      {items.map((item) => (
        <AccordionItem key={item.q} value={item.q}>
          <AccordionTrigger>{item.q}</AccordionTrigger>
          <AccordionContent>{item.a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

export function Credit({ name, note }: { name: string; note: string }) {
  return (
    <div className="flex justify-between gap-x-8 gap-y-4 flex-wrap pt-6 text-[13.5px] text-[var(--vesper-faint)]">
      <p>
        {name} — {note}
      </p>
      <p>&copy; 2026 {name}. All rights reserved.</p>
    </div>
  );
}
