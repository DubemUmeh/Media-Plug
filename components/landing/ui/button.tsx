import type { ButtonHTMLAttributes } from "react";
import { cx } from "../cx";

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap no-underline font-semibold rounded-full transition-all duration-200 active:scale-[0.97] disabled:cursor-not-allowed cursor-pointer";

const variants = {
  default:
    "bg-[var(--vesper-btn-bg,#f7f0e8)] text-[var(--vesper-btn-ink,#1c1430)] hover:bg-[var(--vesper-btn-bg-hover,#ffffff)] hover:-translate-y-px",
  outline:
    "bg-transparent text-inherit shadow-[inset_0_0_0_1px_var(--vesper-btn-line,currentColor)] hover:bg-[var(--vesper-btn-outline-hover,transparent)] hover:-translate-y-px",
  ghost: "bg-transparent font-medium text-[15px] px-1 py-2 opacity-85 hover:opacity-100 rounded-md",
  unstyled: "bg-transparent p-0 font-normal rounded-none",
};

const sizes = {
  default: "h-[46px] px-5 text-[15px]",
  sm: "h-[38px] px-3.5 text-[14px]",
  lg: "h-[54px] px-[26px] text-[16px]",
};

export function Button({
  variant = "default",
  size = "default",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
}) {
  const sizeClass = variant === "ghost" || variant === "unstyled" ? "" : sizes[size];
  return (
    <button
      type={type}
      data-slot="button"
      className={cx(base, variants[variant], sizeClass, className)}
      {...props}
    />
  );
}
