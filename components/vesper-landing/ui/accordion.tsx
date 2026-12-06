"use client";
import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion";
import { cx } from "../cx";

function Accordion({ className, ...props }: AccordionPrimitive.Root.Props) {
  return <AccordionPrimitive.Root data-slot="accordion" className={cx("vesper-ui-accordion", className as string)} {...props} />;
}
function AccordionItem({ className, ...props }: AccordionPrimitive.Item.Props) {
  return <AccordionPrimitive.Item data-slot="accordion-item" className={cx("vesper-ui-accordion-item", className as string)} {...props} />;
}
function AccordionTrigger({ className, children, ...props }: AccordionPrimitive.Trigger.Props) {
  return (
    <AccordionPrimitive.Header className="vesper-ui-accordion-header">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cx("vesper-ui-accordion-trigger", className as string)}
        {...props}
      >
        {children}
        <span className="vesper-ui-accordion-icon" aria-hidden="true" />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}
function AccordionContent({ className, children, ...props }: AccordionPrimitive.Panel.Props) {
  return (
    <AccordionPrimitive.Panel data-slot="accordion-content" className="vesper-ui-accordion-panel" {...props}>
      <div className={cx("vesper-ui-accordion-content", className as string)}>{children}</div>
    </AccordionPrimitive.Panel>
  );
}
export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
