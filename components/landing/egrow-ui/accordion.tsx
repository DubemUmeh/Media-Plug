"use client";
import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion";

function Accordion({ className, ...props }: AccordionPrimitive.Root.Props) {
  return <AccordionPrimitive.Root data-slot="accordion" className={["ui-accordion", className].filter(Boolean).join(" ")} {...props} />;
}
function AccordionItem({ className, ...props }: AccordionPrimitive.Item.Props) {
  return <AccordionPrimitive.Item data-slot="accordion-item" className={["ui-accordion-item", className].filter(Boolean).join(" ")} {...props} />;
}
function AccordionTrigger({ className, children, ...props }: AccordionPrimitive.Trigger.Props) {
  return <AccordionPrimitive.Header className="ui-accordion-header"><AccordionPrimitive.Trigger data-slot="accordion-trigger" className={["ui-accordion-trigger", className].filter(Boolean).join(" ")} {...props}>{children}<span className="ui-accordion-icon" aria-hidden="true" /></AccordionPrimitive.Trigger></AccordionPrimitive.Header>;
}
function AccordionContent({ className, children, ...props }: AccordionPrimitive.Panel.Props) {
  return <AccordionPrimitive.Panel data-slot="accordion-content" className="ui-accordion-panel" {...props}><div className={["ui-accordion-content", className].filter(Boolean).join(" ")}>{children}</div></AccordionPrimitive.Panel>;
}
export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
