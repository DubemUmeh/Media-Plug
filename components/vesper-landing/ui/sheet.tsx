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
      <SheetPrimitive.Backdrop data-slot="sheet-overlay" className="vesper-ui-sheet-overlay" />
      <SheetPrimitive.Popup
        data-slot="sheet-content"
        data-side={side}
        // The popup is portalled outside the landing wrapper, so it carries the font variables itself.
        className={cx("vesper-ui-sheet-content", vesperFontVars, className as string)}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close
            render={<Button variant="unstyled" className="vesper-ui-sheet-close" aria-label="Close menu" />}
          >
            ×
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Popup>
    </SheetPrimitive.Portal>
  );
}
function SheetTitle({ className, ...props }: SheetPrimitive.Title.Props) {
  return <SheetPrimitive.Title data-slot="sheet-title" className={cx("vesper-ui-sheet-title", className as string)} {...props} />;
}
function SheetDescription({ className, ...props }: SheetPrimitive.Description.Props) {
  return (
    <SheetPrimitive.Description data-slot="sheet-description" className={cx("vesper-ui-sheet-description", className as string)} {...props} />
  );
}
export { Sheet, SheetContent, SheetTitle, SheetDescription };
