import * as React from "react";
import { createContext } from "./primitives/create-context";
import { useComposedRefs } from "./primitives/compose-refs";
import { useControllableState } from "./primitives/use-controllable-state";
import { useRovingFocus } from "./primitives/use-roving-focus";

/** WAI-ARIA tabs: role=tablist/tab/tabpanel, the selected tab is the tab stop, arrows/Home/End move focus (RTL aware). */

interface TabsContextValue {
  value: string | undefined;
  setValue: (value: string) => void;
  orientation: "horizontal" | "vertical";
  activationMode: "automatic" | "manual";
  baseId: string;
  roving: ReturnType<typeof useRovingFocus<HTMLDivElement>>;
}
const [TabsProvider, useTabs] = createContext<TabsContextValue>("Tabs");

const idPart = (value: string) => value.replace(/\s+/g, "_");

export interface TabsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "defaultValue" | "dir"> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  orientation?: "horizontal" | "vertical";
  /** "automatic": arrows select as focus moves. "manual": arrows only move focus, Enter/Space selects. */
  activationMode?: "automatic" | "manual";
  /** Force text direction (arrow keys flip in RTL). Default: detected. */
  dir?: "ltr" | "rtl";
}

export const Tabs = React.forwardRef<HTMLDivElement, TabsProps>(function Tabs(
  { value, defaultValue, onValueChange, orientation = "horizontal", activationMode = "automatic", dir, ...props },
  ref
) {
  const [current, setValue] = useControllableState<string | undefined>({
    value,
    defaultValue,
    onChange: (next) => next !== undefined && onValueChange?.(next),
  });
  const baseId = React.useId();
  const roving = useRovingFocus<HTMLDivElement>({ orientation, dir, initialKey: current ?? null });
  const { setTabStop } = roving;

  // the tab stop always follows the selection (WAI-ARIA: the selected tab is the one in the Tab order)
  React.useEffect(() => {
    if (current !== undefined) setTabStop(current);
  }, [current, setTabStop]);

  // uncontrolled and no defaultValue: select the first enabled tab so something is always shown
  React.useEffect(() => {
    if (value !== undefined || current !== undefined) return;
    const first = roving.ref.current?.querySelector<HTMLElement>('[role="tab"]:not(:disabled)');
    if (first?.dataset.value !== undefined) setValue(first.dataset.value);
  }, [value, current, roving.ref, setValue]);

  const ctx = React.useMemo(
    () => ({ value: current, setValue, orientation, activationMode, baseId, roving }),
    // roving.getItemProps changes with the tab stop, which is when triggers must re-render
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [current, setValue, orientation, activationMode, baseId, roving.getItemProps]
  );

  return (
    <TabsProvider value={ctx}>
      <div ref={ref} data-ui="tabs" data-orientation={orientation} {...props} />
    </TabsProvider>
  );
});

export interface TabsListProps extends React.HTMLAttributes<HTMLDivElement> {
  /** "pill": segmented control on a tinted track. "line": underlined. */
  variant?: "pill" | "line";
}

export const TabsList = React.forwardRef<HTMLDivElement, TabsListProps>(function TabsList(
  { variant = "pill", onKeyDown, ...props },
  forwardedRef
) {
  const { roving, orientation } = useTabs("TabsList");
  const ref = useComposedRefs(forwardedRef, roving.ref);
  return (
    <div
      ref={ref}
      role="tablist"
      aria-orientation={orientation === "vertical" ? "vertical" : undefined}
      data-ui="tabs-list"
      data-variant={variant}
      data-orientation={orientation}
      {...props}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        roving.onKeyDown(event);
      }}
    />
  );
});

export interface TabsTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  value: string;
}

export const TabsTrigger = React.forwardRef<HTMLButtonElement, TabsTriggerProps>(function TabsTrigger(
  { value, onClick, onFocus, disabled, ...props },
  ref
) {
  const ctx = useTabs("TabsTrigger");
  const selected = ctx.value === value;
  const item = ctx.roving.getItemProps(value);
  const part = idPart(value);

  return (
    <button
      ref={ref}
      type="button"
      {...props}
      role="tab"
      id={`${ctx.baseId}-trigger-${part}`}
      aria-selected={selected}
      aria-controls={`${ctx.baseId}-content-${part}`}
      data-ui="tabs-trigger"
      data-state={selected ? "active" : "inactive"}
      data-orientation={ctx.orientation}
      data-value={value}
      data-roving-item={item["data-roving-item"]}
      tabIndex={item.tabIndex}
      disabled={disabled}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) ctx.setValue(value);
      }}
      onFocus={(event) => {
        onFocus?.(event);
        item.onFocus();
        if (ctx.activationMode === "automatic" && !disabled) ctx.setValue(value);
      }}
    />
  );
});

export interface TabsContentProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string;
  /** Do not render the children while inactive (the panel itself always exists, so aria-controls stays valid). */
  unmountOnHide?: boolean;
}

export const TabsContent = React.forwardRef<HTMLDivElement, TabsContentProps>(function TabsContent(
  { value, unmountOnHide = false, children, ...props },
  ref
) {
  const ctx = useTabs("TabsContent");
  const selected = ctx.value === value;
  const part = idPart(value);
  return (
    <div
      ref={ref}
      role="tabpanel"
      hidden={!selected}
      tabIndex={0}
      data-ui="tabs-content"
      data-state={selected ? "active" : "inactive"}
      data-orientation={ctx.orientation}
      {...props}
      id={`${ctx.baseId}-content-${part}`} // managed: tab <-> panel wiring
      aria-labelledby={`${ctx.baseId}-trigger-${part}`}
    >
      {(selected || !unmountOnHide) && children}
    </div>
  );
});
