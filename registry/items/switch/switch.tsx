import * as React from "react";
import { useFieldControl } from "./primitives/field-context";

export interface SwitchProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "role" | "size" | "checked" | "defaultChecked"> {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  size?: "sm" | "md";
}

/** <input type="checkbox" role="switch">: native toggling, keyboard (Space) and form submission. */
export const Switch = React.forwardRef<HTMLInputElement, SwitchProps>(function Switch(
  { checked, defaultChecked, onCheckedChange, onChange, size = "md", ...props },
  ref
) {
  const control = useFieldControl(props);
  return (
    <input
      ref={ref}
      type="checkbox"
      role="switch"
      data-ui="switch"
      data-size={size}
      {...props}
      {...control}
      {...(checked !== undefined ? { checked } : { defaultChecked })}
      onChange={(event) => {
        onChange?.(event);
        onCheckedChange?.(event.currentTarget.checked);
      }}
    />
  );
});
