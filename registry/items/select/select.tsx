import * as React from "react";
import { useComposedRefs } from "./primitives/compose-refs";
import { createContext } from "./primitives/create-context";
import { useFieldContext, useFieldControl } from "./primitives/field-context";
import { useControllableState } from "./primitives/use-controllable-state";
import { useOutsidePress } from "./primitives/use-outside-press";
import { useIsomorphicLayoutEffect, usePosition } from "./primitives/use-position";
import { findTypeaheadMatch, useTypeahead } from "./primitives/use-typeahead";

/**
 * Select — WAI-ARIA "select-only combobox".
 * Focus never leaves the trigger; the highlighted option is exposed via aria-activedescendant.
 * The list is a native popover (top layer: no portal, no z-index or overflow clipping).
 */

interface ItemInfo { id: string; label: string; disabled: boolean }
type OpenAt = { at: "first" | "last" } | { value: string } | null;

interface SelectContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  openList: (at?: OpenAt) => void;
  value: string | null;
  select: (value: string) => void;
  highlighted: string | null;
  setHighlighted: (value: string | null) => void;
  items: React.MutableRefObject<Map<string, ItemInfo>>;
  registerItem: (value: string, info: ItemInfo) => () => void;
  enabledOptions: () => HTMLElement[];
  triggerId: string;
  listboxId: string;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  listboxRef: React.RefObject<HTMLDivElement | null>;
  disabled: boolean;
  required: boolean;
}
const [SelectProvider, useSelect] = createContext<SelectContextValue>("Select");

export interface SelectProps {
  /** Controlled value. `null` = controlled and empty. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Posts the value with a <form> (via a hidden input). */
  name?: string;
  disabled?: boolean;
  required?: boolean;
  children?: React.ReactNode;
}

export function Select({
  value, defaultValue = null, onValueChange, open, defaultOpen = false, onOpenChange, name, disabled = false, required = false, children,
}: SelectProps) {
  const [current, setCurrent] = useControllableState<string | null>({
    value,
    defaultValue,
    onChange: (next) => next !== null && onValueChange?.(next),
  });
  const [isOpen, setOpen] = useControllableState({ value: open, defaultValue: defaultOpen, onChange: onOpenChange });
  const [highlighted, setHighlighted] = React.useState<string | null>(null);
  const [version, setVersion] = React.useState(0);
  const id = React.useId();
  const items = React.useRef(new Map<string, ItemInfo>());
  const pending = React.useRef<OpenAt>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const listboxRef = React.useRef<HTMLDivElement>(null);

  const registerItem = React.useCallback((itemValue: string, info: ItemInfo) => {
    items.current.set(itemValue, info);
    setVersion((n) => n + 1);
    return () => {
      items.current.delete(itemValue);
      setVersion((n) => n + 1);
    };
  }, []);

  const enabledOptions = React.useCallback(
    () => Array.from(listboxRef.current?.querySelectorAll<HTMLElement>('[role="option"]:not([aria-disabled="true"])') ?? []),
    []
  );

  const openList = React.useCallback((at: OpenAt = null) => {
    pending.current = at;
    setOpen(true);
  }, [setOpen]);

  const select = React.useCallback((next: string) => {
    setCurrent(next);
    setOpen(false);
  }, [setCurrent, setOpen]);

  // On open: highlight the requested option, else the selected one, else the first.
  useIsomorphicLayoutEffect(() => {
    if (!isOpen) {
      setHighlighted(null);
      return;
    }
    const options = enabledOptions();
    const request = pending.current;
    pending.current = null;
    const target =
      (request && "at" in request && (request.at === "first" ? options[0] : options[options.length - 1])) ||
      (request && "value" in request && options.find((o) => o.dataset.value === request.value)) ||
      options.find((o) => o.dataset.value === current) ||
      options[0];
    setHighlighted(target?.dataset.value ?? null);
    // only when opening
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useOutsidePress({ refs: [triggerRef, listboxRef], enabled: isOpen, onDismiss: () => setOpen(false) });

  const ctx = React.useMemo<SelectContextValue>(
    () => ({
      open: isOpen, setOpen, openList, value: current, select, highlighted, setHighlighted, items, registerItem, enabledOptions,
      triggerId: `${id}-trigger`, listboxId: `${id}-listbox`, triggerRef, listboxRef, disabled, required,
    }),
    // `version` makes consumers (SelectValue) re-render when item labels register
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isOpen, setOpen, openList, current, select, highlighted, registerItem, enabledOptions, id, disabled, required, version]
  );

  return (
    <SelectProvider value={ctx}>
      {children}
      {name && <input type="hidden" name={name} value={current ?? ""} disabled={disabled} />}
    </SelectProvider>
  );
}

/* ------------------------------------------------------------------ Trigger */

const Chevron = () => (
  <svg data-ui="select-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 9l6 6 6-6" />
  </svg>
);

export interface SelectTriggerProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "role"> {
  placeholder?: string;
  size?: "sm" | "md" | "lg";
}

export const SelectTrigger = React.forwardRef<HTMLButtonElement, SelectTriggerProps>(function SelectTrigger(
  { children, placeholder, size = "md", onClick, onKeyDown, onKeyUp, ...props },
  forwardedRef
) {
  const ctx = useSelect("SelectTrigger");
  const ref = useComposedRefs(forwardedRef, ctx.triggerRef);
  const typeahead = useTypeahead();
  const { required: _ignored, ...control } = useFieldControl({ ...props, disabled: props.disabled ?? (ctx.disabled || undefined), required: ctx.required || undefined });
  const activeId = ctx.open && ctx.highlighted !== null ? ctx.items.current.get(ctx.highlighted)?.id : undefined;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || control.disabled) return;

    const options = ctx.enabledOptions();
    const values = options.map((o) => o.dataset.value ?? "");
    const index = ctx.highlighted !== null ? values.indexOf(ctx.highlighted) : -1;
    const highlightAt = (i: number) => {
      const next = values[Math.min(values.length - 1, Math.max(0, i))];
      if (next !== undefined) ctx.setHighlighted(next);
    };
    const handled = () => event.preventDefault();

    switch (event.key) {
      case "ArrowDown":
        handled();
        if (event.altKey || !ctx.open) return ctx.openList();
        return highlightAt(index + 1);
      case "ArrowUp":
        handled();
        if (!ctx.open) return ctx.openList();
        if (event.altKey && ctx.highlighted !== null) return ctx.select(ctx.highlighted);
        return highlightAt(index - 1);
      case "Home":
        handled();
        return ctx.open ? highlightAt(0) : ctx.openList({ at: "first" });
      case "End":
        handled();
        return ctx.open ? highlightAt(values.length - 1) : ctx.openList({ at: "last" });
      case "PageDown":
        if (!ctx.open) return;
        handled();
        return highlightAt(index + 10);
      case "PageUp":
        if (!ctx.open) return;
        handled();
        return highlightAt(index - 10);
      case "Escape":
        if (!ctx.open) return;
        handled(); // also stops a surrounding <dialog> from treating it as its own Escape
        return ctx.setOpen(false);
      case "Tab":
        if (ctx.open && ctx.highlighted !== null) ctx.select(ctx.highlighted); // APG: commit, then let focus move on
        return;
      case "Enter":
      case " ": {
        if (event.key === " " && typeahead.isTyping()) break; // Space inside a search ("new york")
        handled();
        if (!ctx.open) return ctx.openList();
        return ctx.highlighted !== null ? ctx.select(ctx.highlighted) : ctx.setOpen(false);
      }
    }

    // type-to-find
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const labels = values.map((v) => ctx.items.current.get(v)?.label ?? "");
      const match = findTypeaheadMatch(labels, index, typeahead.push(event.key));
      const found = values[match];
      if (found !== undefined) {
        handled();
        if (ctx.open) ctx.setHighlighted(found);
        else ctx.openList({ value: found });
      }
    }
  };

  return (
    <button
      ref={ref}
      type="button"
      role="combobox"
      data-ui="select-trigger"
      data-size={size}
      data-state={ctx.open ? "open" : "closed"}
      aria-haspopup="listbox"
      aria-expanded={ctx.open}
      aria-controls={ctx.listboxId}
      aria-activedescendant={activeId}
      aria-required={ctx.required || undefined}
      {...props}
      {...control}
      id={control.id ?? ctx.triggerId}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) ctx.open ? ctx.setOpen(false) : ctx.openList();
      }}
      onKeyDown={handleKeyDown}
      // Space activates buttons on keyup: keep it from re-triggering a click after keydown handled it
      onKeyUp={(event) => {
        onKeyUp?.(event);
        if (event.key === " ") event.preventDefault();
      }}
    >
      {children ?? <SelectValue placeholder={placeholder} />}
      <Chevron />
    </button>
  );
});

export interface SelectValueProps extends React.HTMLAttributes<HTMLSpanElement> {
  placeholder?: string;
}

/** Shows the selected item's text. Pass children to render the label yourself (useful for SSR). */
export function SelectValue({ placeholder, children, ...props }: SelectValueProps) {
  const ctx = useSelect("SelectValue");
  const label = ctx.value !== null ? ctx.items.current.get(ctx.value)?.label : undefined;
  return (
    <span data-ui="select-value" data-placeholder={label === undefined && children === undefined ? "" : undefined} {...props}>
      {children ?? label ?? placeholder}
    </span>
  );
}

/* ------------------------------------------------------------------ Content */

export interface SelectContentProps extends React.HTMLAttributes<HTMLDivElement> {
  side?: "top" | "bottom";
  align?: "start" | "center" | "end";
  offset?: number;
}

export const SelectContent = React.forwardRef<HTMLDivElement, SelectContentProps>(function SelectContent(
  { side = "bottom", align = "start", offset = 4, onPointerDown, ...props },
  forwardedRef
) {
  const ctx = useSelect("SelectContent");
  const field = useFieldContext();
  const ref = useComposedRefs(forwardedRef, ctx.listboxRef);

  // Native popover = top layer. Must run BEFORE positioning: it measures a displayed element.
  useIsomorphicLayoutEffect(() => {
    const el = ctx.listboxRef.current;
    if (!el || typeof el.showPopover !== "function") return; // older browsers: plain position:fixed
    try {
      if (ctx.open) el.showPopover();
      else el.hidePopover();
    } catch {
      /* already in the requested state */
    }
  }, [ctx.open, ctx.listboxRef]);

  usePosition({ anchorRef: ctx.triggerRef, floatingRef: ctx.listboxRef, open: ctx.open, side, align, offset, matchWidth: true });

  return (
    <div
      ref={ref}
      role="listbox"
      tabIndex={-1}
      data-ui="select-content"
      data-state={ctx.open ? "open" : "closed"}
      aria-labelledby={field?.hasLabel ? field.labelId : undefined}
      {...({ popover: "manual" } as object)}
      {...props}
      id={ctx.listboxId} // managed: the trigger's aria-controls points here
      // keep focus on the trigger when pressing an option or the list's scrollbar
      onPointerDown={(event) => {
        onPointerDown?.(event);
        event.preventDefault();
      }}
    />
  );
});

/* ------------------------------------------------------------------ Items */

const Check = () => (
  <svg data-ui="select-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12l5 5L20 7" />
  </svg>
);

export interface SelectItemProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "onSelect"> {
  value: string;
  disabled?: boolean;
  /** Text used for the trigger and type-to-find when children are not plain text. */
  textValue?: string;
}

export const SelectItem = React.forwardRef<HTMLDivElement, SelectItemProps>(function SelectItem(
  { value, disabled = false, textValue, children, onClick, onPointerMove, ...props },
  ref
) {
  const ctx = useSelect("SelectItem");
  const id = React.useId();
  const textRef = React.useRef<HTMLSpanElement>(null);
  const selected = ctx.value === value;
  const highlighted = ctx.highlighted === value;
  const { registerItem } = ctx;

  React.useEffect(
    () => registerItem(value, { id, disabled, label: textValue ?? textRef.current?.textContent?.trim() ?? value }),
    [registerItem, value, id, disabled, textValue]
  );

  return (
    <div
      ref={ref}
      role="option"
      data-ui="select-item"
      data-value={value}
      data-state={selected ? "checked" : "unchecked"}
      data-highlighted={highlighted || undefined}
      aria-selected={selected}
      aria-disabled={disabled || undefined}
      {...props}
      id={id} // managed: aria-activedescendant points here
      onPointerMove={(event) => {
        onPointerMove?.(event);
        if (!disabled && !highlighted) ctx.setHighlighted(value);
      }}
      onClick={(event) => {
        onClick?.(event);
        if (!disabled && !event.defaultPrevented) ctx.select(value);
      }}
    >
      <span ref={textRef} data-ui="select-item-text">{children}</span>
      {selected && <Check />}
    </div>
  );
});

/* ------------------------------------------------------------------ Group / Label / Separator */

const GroupContext = React.createContext<{ labelId: string; setHasLabel: (v: boolean) => void } | null>(null);

export const SelectGroup = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(function SelectGroup(props, ref) {
  const labelId = React.useId();
  const [hasLabel, setHasLabel] = React.useState(false);
  const value = React.useMemo(() => ({ labelId, setHasLabel }), [labelId]);
  return (
    <GroupContext.Provider value={value}>
      <div ref={ref} role="group" data-ui="select-group" aria-labelledby={hasLabel ? labelId : undefined} {...props} />
    </GroupContext.Provider>
  );
});

export const SelectLabel = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(function SelectLabel(props, ref) {
  const group = React.useContext(GroupContext);
  const setHasLabel = group?.setHasLabel;
  React.useEffect(() => {
    setHasLabel?.(true);
    return () => setHasLabel?.(false);
  }, [setHasLabel]);
  return <div ref={ref} data-ui="select-label" {...props} id={group?.labelId ?? props.id} />;
});

export function SelectSeparator(props: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-ui="select-separator" aria-hidden="true" {...props} />;
}
