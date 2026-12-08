import * as React from "react";
import { createContext } from "./primitives/create-context";
import { useComposedRefs } from "./primitives/compose-refs";
import { useControllableState } from "./primitives/use-controllable-state";
import { useRovingFocus } from "./primitives/use-roving-focus";
import { Toggle, type ToggleProps } from "./toggle";

interface GroupContextValue {
  values: string[];
  toggle: (value: string) => void;
  variant: "default" | "outline";
  size: "sm" | "md" | "lg";
  disabled: boolean;
  getItemProps: ReturnType<typeof useRovingFocus>["getItemProps"];
}
const [ToggleGroupProvider, useToggleGroup] = createContext<GroupContextValue>("ToggleGroup");

interface CommonProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  variant?: "default" | "outline";
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  orientation?: "horizontal" | "vertical";
  /** Wrap focus from the last item to the first. Default: true. */
  loop?: boolean;
  /** Override detected text direction (arrow keys flip in RTL automatically). */
  dir?: "ltr" | "rtl";
}
interface SingleProps extends CommonProps {
  type: "single";
  value?: string;
  defaultValue?: string;
  /** "" means nothing is selected. */
  onValueChange?: (value: string) => void;
}
interface MultipleProps extends CommonProps {
  type: "multiple";
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
}
export type ToggleGroupProps = SingleProps | MultipleProps;

const toArray = (v: string | string[] | undefined) => (v === undefined ? undefined : Array.isArray(v) ? v : v ? [v] : []);

export const ToggleGroup = React.forwardRef<HTMLDivElement, ToggleGroupProps>(function ToggleGroup(props, forwardedRef) {
  const {
    type, value, defaultValue, onValueChange,
    variant = "default", size = "md", disabled = false, orientation = "horizontal", loop = true, dir,
    onKeyDown,
    ...rest
  } = props;

  const [values, setValues] = useControllableState<string[]>({
    value: toArray(value),
    defaultValue: toArray(defaultValue) ?? [],
    onChange: (next) => (type === "single" ? (onValueChange as SingleProps["onValueChange"])?.(next[0] ?? "") : (onValueChange as MultipleProps["onValueChange"])?.(next)),
  });

  const roving = useRovingFocus<HTMLDivElement>({ orientation, loop, dir, initialKey: values[0] ?? null });
  const ref = useComposedRefs(forwardedRef, roving.ref);

  const toggle = React.useCallback(
    (item: string) =>
      setValues((prev) =>
        type === "single" ? (prev.includes(item) ? [] : [item]) : prev.includes(item) ? prev.filter((v) => v !== item) : [...prev, item]
      ),
    [type, setValues]
  );

  const ctx = React.useMemo(
    () => ({ values, toggle, variant, size, disabled, getItemProps: roving.getItemProps }),
    // getItemProps changes with the roving tab stop, which is exactly when items must re-render
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [values, toggle, variant, size, disabled, roving.getItemProps]
  );

  return (
    <ToggleGroupProvider value={ctx}>
      <div
        ref={ref}
        role="group"
        data-ui="toggle-group"
        data-orientation={orientation}
        {...rest}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          roving.onKeyDown(event);
        }}
      />
    </ToggleGroupProvider>
  );
});

export interface ToggleGroupItemProps extends Omit<ToggleProps, "pressed" | "defaultPressed" | "onPressedChange"> {
  value: string;
}

export const ToggleGroupItem = React.forwardRef<HTMLButtonElement, ToggleGroupItemProps>(function ToggleGroupItem(
  { value, variant, size, disabled, onFocus, ...props },
  ref
) {
  const ctx = useToggleGroup("ToggleGroupItem");
  const roving = ctx.getItemProps(value);
  return (
    <Toggle
      ref={ref}
      variant={variant ?? ctx.variant}
      size={size ?? ctx.size}
      disabled={disabled ?? ctx.disabled}
      pressed={ctx.values.includes(value)}
      onPressedChange={() => ctx.toggle(value)}
      data-roving-item={roving["data-roving-item"]}
      tabIndex={roving.tabIndex}
      onFocus={(event) => {
        onFocus?.(event);
        roving.onFocus();
      }}
      {...props}
    />
  );
});
