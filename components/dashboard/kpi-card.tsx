"use client";

import NumberFlow from "@number-flow/react";
import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function KpiCard({
  label,
  value,
  format = "number",
  hint,
  icon: Icon,
  accent,
  className,
}: {
  label: string;
  value: number;
  format?: "currency" | "number";
  hint?: string;
  icon?: LucideIcon;
  accent?: string;
  className?: string;
}) {
  return (
    <Card
      size="sm"
      className={cn(
        "border border-[#E5DDD1] bg-card shadow-sm transition-shadow hover:shadow-md",
        className
      )}
    >
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
            {label}
          </span>
          {Icon ? (
            <span className="flex size-8 items-center justify-center border border-[#F4CFC0] bg-[#FFF2EC] text-[oklch(65.33%_0.2227_34.41)]">
              <Icon className="size-4" />
            </span>
          ) : null}
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-heading text-2xl font-semibold tracking-tight text-foreground tabular-nums sm:text-3xl">
            <NumberFlow
              value={value}
              format={
                format === "currency"
                  ? { style: "currency", currency: "USD", minimumFractionDigits: 2 }
                  : { maximumFractionDigits: 0 }
              }
            />
          </span>
          {accent ? (
            <span className="border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-emerald-700 uppercase">
              {accent}
            </span>
          ) : null}
        </div>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      </CardContent>
    </Card>
  );
}
