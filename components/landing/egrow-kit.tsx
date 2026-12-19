"use client";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./egrow-ui/accordion";

export function EgrowFaq({ items }: { items: { q: string; a: string }[] }) {
  return <Accordion>{items.map((item) => <AccordionItem key={item.q} value={item.q}><AccordionTrigger>{item.q}</AccordionTrigger><AccordionContent>{item.a}</AccordionContent></AccordionItem>)}</Accordion>;
}
