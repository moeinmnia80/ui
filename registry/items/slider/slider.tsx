import * as React from "react";
import { useFieldControl } from "./primitives/field-context";

export interface SliderProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "size" | "value" | "defaultValue"> {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
}

/** Native <input type="range"> (keyboard, touch, RTL, forms for free) with a filled track driven by one CSS variable. */
export const Slider = React.forwardRef<HTMLInputElement, SliderProps>(function Slider(
  { value, defaultValue, onValueChange, onChange, min = 0, max = 100, step = 1, ...props },
  ref
) {
  const control = useFieldControl(props);
  const lo = Number(min);
  const hi = Number(max);
  const [inner, setInner] = React.useState(defaultValue ?? lo + (hi - lo) / 2);
  const current = value ?? inner;
  const pct = hi === lo ? 0 : Math.min(100, Math.max(0, ((current - lo) / (hi - lo)) * 100));

  return (
    <input
      ref={ref}
      type="range"
      data-ui="slider"
      min={min}
      max={max}
      step={step}
      {...props}
      {...control}
      {...(value !== undefined ? { value } : { defaultValue })}
      style={{ ["--_pct" as string]: `${pct}%`, ...props.style }}
      onChange={(event) => {
        onChange?.(event);
        const next = Number(event.currentTarget.value);
        setInner(next);
        onValueChange?.(next);
      }}
    />
  );
});
