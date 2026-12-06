import type { ButtonHTMLAttributes } from "react";
import { cx } from "../cx";

const variants = {
  default: "vesper-button",
  outline: "vesper-button vesper-button-outline",
  ghost: "vesper-text-button",
  unstyled: "",
};
const sizes = { default: "", sm: "vesper-button-sm", lg: "vesper-button-lg" };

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
  return (
    <button
      type={type}
      data-slot="button"
      className={cx("vesper-ui-button", variants[variant], sizes[size], className)}
      {...props}
    />
  );
}
