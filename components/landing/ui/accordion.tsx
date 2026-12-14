"use client";
import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion";
import { cx } from "../cx";

function Accordion({ className, ...props }: AccordionPrimitive.Root.Props) {
  return (
    <AccordionPrimitive.Root
      data-slot="accordion"
      className={cx("border-t border-[var(--vesper-line)]", className as string)}
      {...props}
    />
  );
}
function AccordionItem({ className, ...props }: AccordionPrimitive.Item.Props) {
  return (
    <AccordionPrimitive.Item
      data-slot="accordion-item"
      className={cx("border-b border-[var(--vesper-line)]", className as string)}
      {...props}
    />
  );
}
function AccordionTrigger({ className, children, ...props }: AccordionPrimitive.Trigger.Props) {
  return (
    <AccordionPrimitive.Header className="m-0 font-[inherit]">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cx(
          "group w-full flex justify-between items-center gap-6 py-[22px] text-left text-[18px] font-medium leading-[1.3] cursor-pointer",
          className as string,
        )}
        {...props}
      >
        {children}
        <span
          aria-hidden="true"
          className="relative flex-none w-4 h-4 before:content-[''] before:absolute before:left-0 before:top-[7px] before:w-4 before:h-[2px] before:rounded-[2px] before:bg-current before:transition-transform before:duration-300 after:content-[''] after:absolute after:left-0 after:top-[7px] after:w-4 after:h-[2px] after:rounded-[2px] after:bg-current after:rotate-90 after:transition-transform after:duration-300 group-data-[panel-open]:after:rotate-0"
        />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}
function AccordionContent({ className, children, ...props }: AccordionPrimitive.Panel.Props) {
  return (
    <AccordionPrimitive.Panel
      data-slot="accordion-content"
      className="h-[var(--accordion-panel-height)] overflow-hidden transition-[height] duration-300 data-[starting-style]:h-0 data-[ending-style]:h-0"
      {...props}
    >
      <div className={cx("pb-[22px] pr-10 text-[var(--vesper-muted)] max-w-[64ch]", className as string)}>
        {children}
      </div>
    </AccordionPrimitive.Panel>
  );
}
export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
