import React from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 border border-[#E5DDD1] border-b-2 border-b-[oklch(65.33%_0.2227_34.41)]/75 bg-gradient-to-r from-[#FFF7F3] via-card to-[#F7F2E9] p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6",
        className
      )}
    >
      <div className="space-y-1.5">
        {eyebrow ? (
          <span className="inline-block border border-[#F3CFC0] bg-[#FFF1EB] px-2.5 py-0.5 text-[10px] font-semibold tracking-widest text-[oklch(56%_0.20_34.41)] uppercase">
            {eyebrow}
          </span>
        ) : null}
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
