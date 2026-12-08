import * as React from "react";
import { createContext } from "./primitives/create-context";
import { useControllableState } from "./primitives/use-controllable-state";
import { Slot } from "./primitives/slot";

interface CollapsibleContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  disabled: boolean;
  contentId: string;
}
const [CollapsibleProvider, useCollapsible] = createContext<CollapsibleContextValue>("Collapsible");

export interface CollapsibleProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "defaultValue"> {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
}

/**
 * Show/hide one region. The trigger and the content are separate parts, so the trigger can live
 * anywhere inside the root (a "Show more" button under the content, a header row...).
 */
export const Collapsible = React.forwardRef<HTMLDivElement, CollapsibleProps>(function Collapsible(
  { open, defaultOpen = false, onOpenChange, disabled = false, ...props },
  ref
) {
  const [isOpen, setOpen] = useControllableState({ value: open, defaultValue: defaultOpen, onChange: onOpenChange });
  const contentId = React.useId();
  const value = React.useMemo(() => ({ open: isOpen, setOpen, disabled, contentId }), [isOpen, setOpen, disabled, contentId]);
  return (
    <CollapsibleProvider value={value}>
      <div
        ref={ref}
        data-ui="collapsible"
        data-state={isOpen ? "open" : "closed"}
        data-disabled={disabled || undefined}
        {...props}
      />
    </CollapsibleProvider>
  );
});

export interface CollapsibleTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

export const CollapsibleTrigger = React.forwardRef<HTMLButtonElement, CollapsibleTriggerProps>(function CollapsibleTrigger(
  { asChild = false, onClick, disabled, ...props },
  ref
) {
  const ctx = useCollapsible("CollapsibleTrigger");
  const Comp: React.ElementType = asChild ? Slot : "button";
  const isDisabled = disabled ?? ctx.disabled;
  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : "button"}
      data-ui="collapsible-trigger"
      data-state={ctx.open ? "open" : "closed"}
      aria-expanded={ctx.open}
      aria-controls={ctx.contentId}
      disabled={asChild ? undefined : isDisabled || undefined}
      aria-disabled={asChild && isDisabled ? true : undefined}
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
        if (isDisabled) return event.preventDefault();
        onClick?.(event);
        if (!event.defaultPrevented) ctx.setOpen(!ctx.open);
      }}
      {...props}
    />
  );
});

/**
 * The panel stays mounted (find-in-page, SSR, form state survive) and is clipped to zero height with a
 * CSS-only grid-rows animation. Closed content is `visibility: hidden`: out of the tab order and the accessibility tree.
 */
export const CollapsibleContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  function CollapsibleContent({ children, ...props }, ref) {
    const ctx = useCollapsible("CollapsibleContent");
    return (
      <div
        ref={ref}
        data-ui="collapsible-content"
        data-state={ctx.open ? "open" : "closed"}
        {...props}
        id={ctx.contentId} // managed: the trigger's aria-controls points here
      >
        <div data-ui="collapsible-inner">{children}</div>
      </div>
    );
  }
);
