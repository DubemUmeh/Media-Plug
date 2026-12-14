"use client";
import { Dialog as SheetPrimitive } from "@base-ui/react/dialog";
import { cx } from "../cx";
import { vesperFontVars } from "../fonts";
import { Button } from "./button";

function Sheet(props: SheetPrimitive.Root.Props) {
  return <SheetPrimitive.Root {...props} />;
}
function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  ...props
}: SheetPrimitive.Popup.Props & { side?: "right" | "left"; showCloseButton?: boolean }) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Backdrop
        data-slot="sheet-overlay"
        className="fixed inset-0 z-[60] bg-black/60 transition-opacity duration-250 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0"
      />
      <SheetPrimitive.Popup
        data-slot="sheet-content"
        data-side={side}
        className={cx(
          "fixed top-0 right-0 bottom-0 z-[61] w-[min(88vw,360px)] px-6 py-[26px] flex flex-col bg-[#17153a] text-[#f4ede6] font-[family-name:var(--vesper-font-sans),system-ui,sans-serif] leading-[1.55] antialiased transition-transform duration-300 data-[starting-style]:translate-x-full data-[ending-style]:translate-x-full",
          vesperFontVars,
          className as string,
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close
            render={
              <Button
                variant="unstyled"
                className="absolute top-4 right-4 w-10 h-10 text-[26px] leading-none"
                aria-label="Close menu"
              />
            }
          >
            ×
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Popup>
    </SheetPrimitive.Portal>
  );
}
function SheetTitle({ className, ...props }: SheetPrimitive.Title.Props) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cx("font-[family-name:var(--vesper-font-serif),serif] text-[24px] font-normal m-0", className as string)}
      {...props}
    />
  );
}
function SheetDescription({ className, ...props }: SheetPrimitive.Description.Props) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cx("text-[#b6adc8] text-[14px] mt-1 mb-[18px]", className as string)}
      {...props}
    />
  );
}
export { Sheet, SheetContent, SheetTitle, SheetDescription };
