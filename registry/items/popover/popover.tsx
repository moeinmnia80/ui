import * as React from "react";
import { createContext } from "./primitives/create-context";
import { useComposedRefs } from "./primitives/compose-refs";
import { useControllableState } from "./primitives/use-controllable-state";
import { useOutsidePress } from "./primitives/use-outside-press";
import { usePresence } from "./primitives/use-presence";
import { useFloatingLayer } from "./primitives/use-floating-layer";
import { Slot } from "./primitives/slot";
import type { Align, Side } from "./primitives/use-position";

/**
 * Popover — a NON-modal dialog anchored to its trigger (WAI-ARIA: popup dialog, not a menu).
 * Top layer via the native Popover API, positioned by usePosition. Escape / outside press close it.
 * Focus moves in on open and returns to the trigger when it closes from the keyboard or the close button.
 */

interface PopoverContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  contentRef: React.RefObject<HTMLDivElement | null>;
  contentId: string;
  titleId: string;
  hasTitle: boolean;
  setHasTitle: (value: boolean) => void;
  /** Set right before closing from the keyboard / a close button: focus goes back to the trigger. */
  returnFocus: React.MutableRefObject<boolean>;
}

const [PopoverProvider, usePopover] = createContext<PopoverContextValue>("Popover");

export interface PopoverProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
}

export function Popover({ open, defaultOpen = false, onOpenChange, children }: PopoverProps) {
  const [isOpen, setOpen] = useControllableState({ value: open, defaultValue: defaultOpen, onChange: onOpenChange });
  const id = React.useId();
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const [hasTitle, setHasTitle] = React.useState(false);
  const returnFocus = React.useRef(false);
  const value = React.useMemo<PopoverContextValue>(
    () => ({ open: isOpen, setOpen, triggerRef, contentRef, contentId: `${id}-content`, titleId: `${id}-title`, hasTitle, setHasTitle, returnFocus }),
    [isOpen, setOpen, id, hasTitle]
  );
  return <PopoverProvider value={value}>{children}</PopoverProvider>;
}

interface ButtonLikeProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

export const PopoverTrigger = React.forwardRef<HTMLButtonElement, ButtonLikeProps>(function PopoverTrigger(
  { asChild, onClick, ...props },
  forwardedRef
) {
  const ctx = usePopover("PopoverTrigger");
  const ref = useComposedRefs(forwardedRef, ctx.triggerRef);
  const Comp: React.ElementType = asChild ? Slot : "button";
  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : "button"}
      aria-haspopup="dialog"
      aria-expanded={ctx.open}
      aria-controls={ctx.contentId}
      data-state={ctx.open ? "open" : "closed"}
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (!event.defaultPrevented) ctx.setOpen(!ctx.open);
      }}
      {...props}
    />
  );
});

export const PopoverClose = React.forwardRef<HTMLButtonElement, ButtonLikeProps>(function PopoverClose(
  { asChild, onClick, ...props },
  ref
) {
  const ctx = usePopover("PopoverClose");
  const Comp: React.ElementType = asChild ? Slot : "button";
  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : "button"}
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        ctx.returnFocus.current = true;
        ctx.setOpen(false);
      }}
      {...props}
    />
  );
});

export interface PopoverContentProps extends React.HTMLAttributes<HTMLDivElement> {
  side?: Side;
  /** "start" / "end" are logical (they flip in RTL). */
  align?: Align;
  offset?: number;
}

const TABBABLE = 'a[href],button:not(:disabled),input:not(:disabled):not([type="hidden"]),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])';

export const PopoverContent = React.forwardRef<HTMLDivElement, PopoverContentProps>(function PopoverContent(
  { side = "bottom", align = "center", offset = 8, onKeyDown, children, ...props },
  forwardedRef
) {
  const ctx = usePopover("PopoverContent");
  const ref = useComposedRefs(forwardedRef, ctx.contentRef);
  const mounted = usePresence(ctx.open, ctx.contentRef);

  useFloatingLayer({ anchorRef: ctx.triggerRef, floatingRef: ctx.contentRef, open: ctx.open, side, align, offset });
  useOutsidePress({ refs: [ctx.triggerRef, ctx.contentRef], enabled: ctx.open, onDismiss: () => ctx.setOpen(false) });

  // focus in on open, back to the trigger on keyboard / button close
  React.useEffect(() => {
    const el = ctx.contentRef.current;
    if (ctx.open && el) {
      ctx.returnFocus.current = false;
      (el.querySelector<HTMLElement>(TABBABLE) ?? el).focus({ preventScroll: true });
    } else if (ctx.returnFocus.current) {
      ctx.returnFocus.current = false;
      ctx.triggerRef.current?.focus({ preventScroll: true });
    }
  }, [ctx.open, mounted, ctx.contentRef, ctx.triggerRef, ctx.returnFocus]);

  // Escape works wherever focus is inside the popover or on its trigger; it never reaches a surrounding Dialog
  React.useEffect(() => {
    if (!ctx.open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const active = document.activeElement;
      if (!active || !(ctx.contentRef.current?.contains(active) || ctx.triggerRef.current?.contains(active))) return;
      event.preventDefault();
      event.stopPropagation();
      ctx.returnFocus.current = true;
      ctx.setOpen(false);
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [ctx.open, ctx.setOpen, ctx.contentRef, ctx.triggerRef]);

  return (
    <div
      ref={ref}
      role="dialog"
      tabIndex={-1}
      data-ui="popover-content"
      data-state={ctx.open ? "open" : "closed"}
      aria-labelledby={ctx.hasTitle ? ctx.titleId : undefined}
      {...({ popover: "manual" } as object)}
      {...props}
      id={ctx.contentId} // managed: the trigger's aria-controls points here
      onKeyDown={onKeyDown}
    >
      {mounted && children}
    </div>
  );
});

export const PopoverTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(function PopoverTitle(props, ref) {
  const { titleId, setHasTitle } = usePopover("PopoverTitle");
  React.useEffect(() => {
    setHasTitle(true);
    return () => setHasTitle(false);
  }, [setHasTitle]);
  return <h2 ref={ref} data-ui="popover-title" {...props} id={titleId} />;
});

export const PopoverDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(function PopoverDescription(props, ref) {
  return <p ref={ref} data-ui="popover-description" {...props} />;
});
