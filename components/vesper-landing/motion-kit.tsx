"use client";
import { useRef } from "react";
import NumberFlow, { type Format } from "@number-flow/react";
import { useInView } from "motion/react";

export const spring = { type: "spring", bounce: 0.18, duration: 0.5 } as const;

/** Number that counts up from zero the first time it scrolls into view. */
export function CountIn({
  value,
  format,
  prefix,
  suffix,
  className,
}: {
  value: number;
  format?: Format;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -8% 0px" });
  return (
    <span ref={ref} className={className}>
      <NumberFlow value={inView ? value : 0} format={format} prefix={prefix} suffix={suffix} locales="en-US" />
    </span>
  );
}
