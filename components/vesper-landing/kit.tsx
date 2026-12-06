"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./ui/accordion";
import { Button } from "./ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "./ui/sheet";
import { spring } from "./motion-kit";

export const LN = "https://lndev.me/";
export const VESPER_SOURCE = "https://github.com/ln-dev7/landing-pages/tree/master/landing-pages/vesper";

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
    <div className="vesper-toast-region" aria-live="polite">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            className="vesper-motion-toast"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={spring}
          >
            <span className="vesper-motion-toast-title">{toast.title}</span>
            <span className="vesper-motion-toast-description">{toast.description}</span>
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
        <nav className="vesper-sheet-links" aria-label="Mobile">
          {links.map((l) => (
            <a key={l.href} href={l.href} onClick={() => onOpenChange(false)}>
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
    <div className="vesper-credit">
      <p>
        {name}. {note}
      </p>
      <p>
        Landing design adapted from{" "}
        <a href={VESPER_SOURCE}>
          Vesper <ArrowUpRight size={12} />
        </a>{" "}
        by <a href={LN}>LN</a> (MIT)
      </p>
    </div>
  );
}
