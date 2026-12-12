import * as React from "react";
import { createContext } from "./primitives/create-context";
import { useComposedRefs } from "./primitives/compose-refs";
import { useControllableState } from "./primitives/use-controllable-state";
import { useOutsidePress } from "./primitives/use-outside-press";
import { usePresence } from "./primitives/use-presence";
import { useFloatingLayer } from "./primitives/use-floating-layer";
import { findTypeaheadMatch, useTypeahead } from "./primitives/use-typeahead";
import { Slot } from "./primitives/slot";
import type { Align, Side } from "./primitives/use-position";

/**
 * DropdownMenu — WAI-ARIA menu button + menu. Focus really moves between items (roving by DOM, no tabindex bookkeeping).
 * Keys: trigger ArrowDown/Enter/Space (first item) and ArrowUp (last); in the menu Up/Down/Home/End (wrap),
 * type-to-find, Enter/Space activate, Escape closes and focuses the trigger, Tab closes.
 */

interface MenuContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  contentRef: React.RefObject<HTMLDivElement | null>;
  contentId: string;
  triggerId: string;
  /** Which item to focus when the menu opens. */
  initialFocus: React.MutableRefObject<"first" | "last">;
}

const [MenuProvider, useMenu] = createContext<MenuContextValue>("DropdownMenu");

export interface DropdownMenuProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
}

export function DropdownMenu({ open, defaultOpen = false, onOpenChange, children }: DropdownMenuProps) {
  const [isOpen, setOpen] = useControllableState({ value: open, defaultValue: defaultOpen, onChange: onOpenChange });
  const id = React.useId();
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const initialFocus = React.useRef<"first" | "last">("first");
  const value = React.useMemo<MenuContextValue>(
    () => ({ open: isOpen, setOpen, triggerRef, contentRef, contentId: `${id}-menu`, triggerId: `${id}-trigger`, initialFocus }),
    [isOpen, setOpen, id]
  );
  return <MenuProvider value={value}>{children}</MenuProvider>;
}

export const DropdownMenuTrigger = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { asChild?: boolean }>(
  function DropdownMenuTrigger({ asChild, onClick, onKeyDown, ...props }, forwardedRef) {
    const ctx = useMenu("DropdownMenuTrigger");
    const ref = useComposedRefs(forwardedRef, ctx.triggerRef);
    const Comp: React.ElementType = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : "button"}
        aria-haspopup="menu"
        aria-expanded={ctx.open}
        aria-controls={ctx.open ? ctx.contentId : undefined}
        data-state={ctx.open ? "open" : "closed"}
        onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
          onClick?.(event);
          if (event.defaultPrevented) return;
          ctx.initialFocus.current = "first";
          ctx.setOpen(!ctx.open);
        }}
        onKeyDown={(event: React.KeyboardEvent<HTMLButtonElement>) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            ctx.initialFocus.current = event.key === "ArrowUp" ? "last" : "first";
            ctx.setOpen(true);
          }
        }}
        {...props}
        id={ctx.triggerId} // managed: the menu is labelled by it
      />
    );
  }
);

const ENABLED = '[role^="menuitem"]:not([aria-disabled="true"])';
const labelOf = (el: HTMLElement) => (el.textContent ?? "").trim();

export interface DropdownMenuContentProps extends React.HTMLAttributes<HTMLDivElement> {
  side?: Side;
  align?: Align;
  offset?: number;
}

export const DropdownMenuContent = React.forwardRef<HTMLDivElement, DropdownMenuContentProps>(function DropdownMenuContent(
  { side = "bottom", align = "start", offset = 4, onKeyDown, onPointerMove, children, ...props },
  forwardedRef
) {
  const ctx = useMenu("DropdownMenuContent");
  const ref = useComposedRefs(forwardedRef, ctx.contentRef);
  const mounted = usePresence(ctx.open, ctx.contentRef);
  const typeahead = useTypeahead();

  useFloatingLayer({ anchorRef: ctx.triggerRef, floatingRef: ctx.contentRef, open: ctx.open, side, align, offset, matchWidth: false });
  useOutsidePress({ refs: [ctx.triggerRef, ctx.contentRef], enabled: ctx.open, onDismiss: () => ctx.setOpen(false) });

  const items = () => Array.from(ctx.contentRef.current?.querySelectorAll<HTMLElement>(ENABLED) ?? []);

  // focus an item when it opens; on close from inside, give focus back to the trigger
  const wasOpen = React.useRef(false);
  React.useEffect(() => {
    const el = ctx.contentRef.current;
    if (ctx.open && mounted && el) {
      wasOpen.current = true;
      const list = items();
      (ctx.initialFocus.current === "last" ? list[list.length - 1] : list[0])?.focus({ preventScroll: true });
      if (!list.length) el.focus({ preventScroll: true });
    } else if (!ctx.open && wasOpen.current) {
      wasOpen.current = false;
      const active = document.activeElement;
      if (!active || active === document.body || ctx.contentRef.current?.contains(active)) ctx.triggerRef.current?.focus({ preventScroll: true });
    }
  }, [ctx.open, mounted]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      ref={ref}
      role="menu"
      tabIndex={-1}
      aria-orientation="vertical"
      aria-labelledby={ctx.triggerId}
      data-ui="menu-content"
      data-state={ctx.open ? "open" : "closed"}
      {...({ popover: "manual" } as object)}
      {...props}
      id={ctx.contentId} // managed: the trigger's aria-controls points here
      onPointerMove={(event) => {
        onPointerMove?.(event);
        // hover moves real focus, like a native menu
        const item = (event.target as HTMLElement).closest<HTMLElement>(ENABLED);
        if (item && document.activeElement !== item) item.focus({ preventScroll: true });
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented) return;
        const list = items();
        const index = list.indexOf(document.activeElement as HTMLElement);
        const go = (to: number) => { event.preventDefault(); list[(to + list.length) % list.length]?.focus({ preventScroll: true }); };
        switch (event.key) {
          case "ArrowDown": return go(index + 1);
          case "ArrowUp": return go(index < 0 ? -1 : index - 1);
          case "Home": return go(0);
          case "End": return go(-1);
          case "Escape":
            event.preventDefault();
            event.stopPropagation(); // a surrounding Dialog must stay open
            ctx.triggerRef.current?.focus({ preventScroll: true });
            return ctx.setOpen(false);
          case "Tab":
            event.preventDefault();
            ctx.triggerRef.current?.focus({ preventScroll: true });
            return ctx.setOpen(false);
        }
        if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey && !(event.key === " " && typeahead.isTyping() === false)) {
          const match = findTypeaheadMatch(list.map(labelOf), index, typeahead.push(event.key));
          if (match >= 0) { event.preventDefault(); list[match]?.focus({ preventScroll: true }); }
        }
      }}
    >
      {mounted && children}
    </div>
  );
});

/* ------------------------------------------------------------------ Items */

interface ItemBase extends Omit<React.HTMLAttributes<HTMLDivElement>, "onSelect"> {
  disabled?: boolean;
  /** Runs on click / Enter / Space. Call event.preventDefault() to keep the menu open. */
  onSelect?: (event: Event) => void;
  /** Close the menu after selecting. Default: true. */
  closeOnSelect?: boolean;
}

function useSelectable({ disabled, onSelect, closeOnSelect = true, onClick, onKeyDown }: ItemBase) {
  const ctx = useMenu("DropdownMenuItem");
  const run = (event: React.SyntheticEvent) => {
    if (disabled) return event.preventDefault();
    const native = new Event("menu-select", { cancelable: true });
    onSelect?.(native);
    if (!native.defaultPrevented && closeOnSelect) {
      ctx.triggerRef.current?.focus({ preventScroll: true });
      ctx.setOpen(false);
    }
  };
  return {
    "aria-disabled": disabled || undefined,
    "data-disabled": disabled ? "" : undefined,
    tabIndex: -1,
    onClick: (event: React.MouseEvent<HTMLDivElement>) => { onClick?.(event); if (!event.defaultPrevented) run(event); },
    onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event);
      if (!event.defaultPrevented && (event.key === "Enter" || event.key === " ") && event.target === event.currentTarget) { event.preventDefault(); run(event); }
    },
  };
}

const strip = ({ disabled, onSelect, closeOnSelect, onClick, onKeyDown, ...rest }: ItemBase) => rest; // eslint-disable-line @typescript-eslint/no-unused-vars

export const DropdownMenuItem = React.forwardRef<HTMLDivElement, ItemBase & { destructive?: boolean }>(function DropdownMenuItem({ destructive, ...props }, ref) {
  return <div ref={ref} role="menuitem" data-ui="menu-item" data-variant={destructive ? "destructive" : undefined} {...strip(props)} {...useSelectable(props)} />;
});

const Check = () => (
  <svg data-ui="menu-indicator" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
);
const Dot = () => (
  <svg data-ui="menu-indicator" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="4" /></svg>
);

export const DropdownMenuCheckboxItem = React.forwardRef<HTMLDivElement, ItemBase & { checked?: boolean; onCheckedChange?: (checked: boolean) => void }>(
  function DropdownMenuCheckboxItem({ checked = false, onCheckedChange, children, ...props }, ref) {
    const select = useSelectable({ closeOnSelect: false, ...props, onSelect: (e) => { props.onSelect?.(e); if (!e.defaultPrevented) onCheckedChange?.(!checked); } });
    return (
      <div ref={ref} role="menuitemcheckbox" aria-checked={checked} data-ui="menu-item" data-state={checked ? "checked" : "unchecked"} {...strip(props)} {...select}>
        <span data-ui="menu-indicator-slot">{checked && <Check />}</span>
        {children}
      </div>
    );
  }
);

const RadioContext = React.createContext<{ value?: string; onValueChange?: (value: string) => void } | null>(null);

export function DropdownMenuRadioGroup({ value, onValueChange, ...props }: React.HTMLAttributes<HTMLDivElement> & { value?: string; onValueChange?: (value: string) => void }) {
  return (
    <RadioContext.Provider value={{ value, onValueChange }}>
      <div role="group" data-ui="menu-group" {...props} />
    </RadioContext.Provider>
  );
}

export const DropdownMenuRadioItem = React.forwardRef<HTMLDivElement, ItemBase & { value: string }>(function DropdownMenuRadioItem({ value, children, ...props }, ref) {
  const group = React.useContext(RadioContext);
  const checked = group?.value === value;
  const select = useSelectable({ closeOnSelect: false, ...props, onSelect: (e) => { props.onSelect?.(e); if (!e.defaultPrevented) group?.onValueChange?.(value); } });
  return (
    <div ref={ref} role="menuitemradio" aria-checked={checked} data-ui="menu-item" data-state={checked ? "checked" : "unchecked"} {...strip(props)} {...select}>
      <span data-ui="menu-indicator-slot">{checked && <Dot />}</span>
      {children}
    </div>
  );
});

export const DropdownMenuLabel = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(function DropdownMenuLabel(props, ref) {
  return <div ref={ref} data-ui="menu-label" {...props} />;
});

export const DropdownMenuSeparator = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(function DropdownMenuSeparator(props, ref) {
  return <div ref={ref} role="separator" aria-orientation="horizontal" data-ui="menu-separator" {...props} />;
});

/** Visual hint only (e.g. "⌘K"); the real shortcut is yours to implement. Hidden from the item's accessible name. */
export function DropdownMenuShortcut(props: React.HTMLAttributes<HTMLSpanElement>) {
  return <span data-ui="menu-shortcut" {...props} />;
}
