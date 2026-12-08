import * as React from "react";
import { createContext } from "./primitives/create-context";
import { useComposedRefs } from "./primitives/compose-refs";
import { useControllableState } from "./primitives/use-controllable-state";
import { useFloatingLayer } from "./primitives/use-floating-layer";
import { Slot } from "./primitives/slot";
import type { Align, Side } from "./primitives/use-position";

/**
 * Tooltip — WCAG 1.4.13 (content on hover or focus):
 *  - dismissible: Escape hides it without moving focus or pointer
 *  - hoverable: the pointer can travel onto the tooltip without it vanishing
 *  - persistent: it stays until hover/focus leaves, it is dismissed, or the information is no longer valid
 * It is a description (aria-describedby), never the only name of a control. Touch does not open it.
 */

// After one tooltip closes, the next one opens instantly for a moment (scanning a toolbar).
let lastClosedAt = 0;
const WARM_MS = 300;

interface TooltipContextValue {
  open: boolean;
  show: (immediate?: boolean) => void;
  hide: (immediate?: boolean) => void;
  keepOpen: () => void;
  triggerRef: React.RefObject<HTMLElement | null>;
  contentRef: React.RefObject<HTMLDivElement | null>;
  contentId: string;
}

const [TooltipProvider, useTooltip] = createContext<TooltipContextValue>("Tooltip");

export interface TooltipProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** ms before it opens on hover. Focus opens it immediately. */
  delayDuration?: number;
  /** ms the pointer may spend between trigger and tooltip. */
  closeDelay?: number;
  children?: React.ReactNode;
}

export function Tooltip({ open, defaultOpen = false, onOpenChange, delayDuration = 400, closeDelay = 120, children }: TooltipProps) {
  const [isOpen, setOpen] = useControllableState({ value: open, defaultValue: defaultOpen, onChange: onOpenChange });
  const id = React.useId();
  const triggerRef = React.useRef<HTMLElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const value = React.useMemo<TooltipContextValue>(() => {
    const schedule = (next: boolean, wait: number) => {
      clearTimeout(timer.current);
      if (wait <= 0) return setOpen(next);
      timer.current = setTimeout(() => setOpen(next), wait);
    };
    return {
      open: isOpen,
      show: (immediate) => schedule(true, immediate || Date.now() - lastClosedAt < WARM_MS ? 0 : delayDuration),
      hide: (immediate) => schedule(false, immediate ? 0 : closeDelay),
      keepOpen: () => clearTimeout(timer.current),
      triggerRef,
      contentRef,
      contentId: `${id}-tip`,
    };
  }, [isOpen, setOpen, delayDuration, closeDelay, id]);

  React.useEffect(() => {
    if (!isOpen) return;
    return () => { lastClosedAt = Date.now(); };
  }, [isOpen]);

  return <TooltipProvider value={value}>{children}</TooltipProvider>;
}

export interface TooltipTriggerProps extends React.HTMLAttributes<HTMLElement> {
  /** Default: wraps nothing — use asChild with your own element (a Button, IconButton, Link...). */
  asChild?: boolean;
}

export const TooltipTrigger = React.forwardRef<HTMLElement, TooltipTriggerProps>(function TooltipTrigger(
  { asChild = true, onPointerEnter, onPointerLeave, onPointerDown, onFocus, onBlur, ...props },
  forwardedRef
) {
  const ctx = useTooltip("TooltipTrigger");
  const ref = useComposedRefs(forwardedRef, ctx.triggerRef);
  const Comp: React.ElementType = asChild ? Slot : "span";
  return (
    <Comp
      ref={ref}
      aria-describedby={ctx.contentId}
      data-state={ctx.open ? "open" : "closed"}
      onPointerEnter={(event: React.PointerEvent<HTMLElement>) => {
        onPointerEnter?.(event);
        if (event.pointerType !== "touch") ctx.show();
      }}
      onPointerLeave={(event: React.PointerEvent<HTMLElement>) => {
        onPointerLeave?.(event);
        ctx.hide();
      }}
      onPointerDown={(event: React.PointerEvent<HTMLElement>) => {
        onPointerDown?.(event);
        ctx.hide(true);
      }}
      onFocus={(event: React.FocusEvent<HTMLElement>) => {
        onFocus?.(event);
        // only keyboard focus: a click's focus must not pop it open again right after pointerdown hid it
        if (event.currentTarget.matches(":focus-visible")) ctx.show(true);
      }}
      onBlur={(event: React.FocusEvent<HTMLElement>) => {
        onBlur?.(event);
        ctx.hide(true);
      }}
      {...props}
    />
  );
});

export interface TooltipContentProps extends React.HTMLAttributes<HTMLDivElement> {
  side?: Side;
  align?: Align;
  offset?: number;
}

export const TooltipContent = React.forwardRef<HTMLDivElement, TooltipContentProps>(function TooltipContent(
  { side = "top", align = "center", offset = 6, onPointerEnter, onPointerLeave, ...props },
  forwardedRef
) {
  const ctx = useTooltip("TooltipContent");
  const ref = useComposedRefs(forwardedRef, ctx.contentRef);
  useFloatingLayer({ anchorRef: ctx.triggerRef, floatingRef: ctx.contentRef, open: ctx.open, side, align, offset });

  // dismissible: Escape hides it, and is consumed so a surrounding Dialog / Popover stays open
  React.useEffect(() => {
    if (!ctx.open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      event.stopPropagation();
      ctx.hide(true);
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [ctx.open, ctx.hide]);

  return (
    <div
      ref={ref}
      role="tooltip"
      data-ui="tooltip-content"
      data-state={ctx.open ? "open" : "closed"}
      {...({ popover: "manual" } as object)}
      {...props}
      id={ctx.contentId} // managed: the trigger's aria-describedby points here
      onPointerEnter={(event) => { onPointerEnter?.(event); ctx.keepOpen(); }}
      onPointerLeave={(event) => { onPointerLeave?.(event); ctx.hide(); }}
    />
  );
});
