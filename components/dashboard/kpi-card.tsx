"use client";

import NumberFlow from "@number-flow/react";
import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * CruiseTech palette tones, applied as the card's BACKGROUND colour
 * (exact hexes from the CruiseTech element/config). `main` keeps the
 * default card surface; the solid tones are full CruiseTech feature
 * cards (orange balance card / teal Pay Bills gradient).
 */
const KPI_TONES = {
  main: {
    card: "",
    chip: "bg-brand-soft text-brand",
    label: "text-muted-foreground",
    value: "text-foreground",
    hint: "text-muted-foreground",
    accent: "bg-[#4CAF50]/15 text-[#015C67] dark:text-[#CAFCD7]",
  },
  orange: {
    card: "bg-[#FF6B00] text-white shadow-elegant",
    chip: "bg-white/20 text-white",
    label: "text-white/80",
    value: "text-white",
    hint: "text-white/80",
    accent: "bg-white/25 text-white",
  },
  teal: {
    card: "bg-gradient-to-br from-[#063944] via-[#0B4B5A] to-[#0E5E6F] text-white shadow-elegant",
    chip: "bg-white/15 text-white",
    label: "text-white/70",
    value: "text-white",
    hint: "text-white/80",
    accent: "bg-white/20 text-white",
  },
  quaternary: {
    card: "bg-[#FA5A15]/10",
    chip: "bg-[#FA5A15]/15 text-[#FA5A15]",
    label: "text-muted-foreground",
    value: "text-foreground",
    hint: "text-muted-foreground",
    accent: "bg-[#4CAF50]/15 text-[#015C67] dark:text-[#CAFCD7]",
  },
  deepTeal: {
    card: "bg-[#015C67]/10",
    chip: "bg-[#015C67]/15 text-[#015C67]",
    label: "text-muted-foreground",
    value: "text-foreground",
    hint: "text-muted-foreground",
    accent: "bg-[#4CAF50]/15 text-[#015C67] dark:text-[#CAFCD7]",
  },
  amber: {
    card: "border-[#FDE68A] bg-[#FFFBEB] dark:bg-[#FDE68A]/15",
    chip: "bg-[#FEF3C7] text-[#B45309]",
    label: "text-muted-foreground",
    value: "text-foreground",
    hint: "text-muted-foreground",
    accent: "bg-[#4CAF50]/15 text-[#015C67] dark:text-[#CAFCD7]",
  },
  green: {
    card: "bg-[#E6FFEC]/70 dark:bg-[#4CAF50]/15",
    chip: "bg-[#4CAF50]/20 text-[#128C7E]",
    label: "text-muted-foreground",
    value: "text-foreground",
    hint: "text-muted-foreground",
    accent: "bg-[#4CAF50]/15 text-[#015C67] dark:text-[#CAFCD7]",
  },
} as const;

export type KpiTone = keyof typeof KPI_TONES;

export function KpiCard({
  label,
  value,
  format = "number",
  hint,
  icon: Icon,
  accent,
  tone = "main",
  className,
}: {
  label: string;
  value: number;
  format?: "currency" | "number";
  hint?: string;
  icon?: LucideIcon;
  accent?: string;
  /** Background colour for the card (CruiseTech palette). `main` = default surface. */
  tone?: KpiTone;
  className?: string;
}) {
  const palette = KPI_TONES[tone];
  return (
    <Card
      size="sm"
      className={cn("transition-shadow hover:shadow-card", palette.card, className)}
    >
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p
            className={cn(
              "text-xs font-medium tracking-wide uppercase",
              palette.label
            )}
          >
            {label}
          </p>
          {Icon ? (
            <span
              className={cn(
                "flex size-8 items-center justify-center rounded-lg",
                palette.chip
              )}
            >
              <Icon className="size-4" />
            </span>
          ) : null}
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <span
            className={cn(
              "font-heading text-3xl font-bold tracking-tight tabular-nums",
              palette.value
            )}
          >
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
            <span
              className={cn(
                "rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-wider uppercase",
                palette.accent
              )}
            >
              {accent}
            </span>
          ) : null}
        </div>
        {hint ? (
          <p className={cn("text-xs font-medium", palette.hint)}>{hint}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}
