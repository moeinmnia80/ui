import * as React from "react";
import { useComposedRefs } from "./primitives/compose-refs";
import { useFieldControl } from "./primitives/field-context";

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "checked" | "defaultChecked" | "size"> {
  /** Controlled value. Omit it for a native uncontrolled checkbox (works with react-hook-form `register`). */
  checked?: boolean | "indeterminate";
  defaultChecked?: boolean | "indeterminate";
  onCheckedChange?: (checked: boolean) => void;
}

/** A real <input type="checkbox"> (forms, autofill, a11y for free), drawn with CSS. */
export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { checked, defaultChecked, onCheckedChange, onChange, ...props },
  forwardedRef
) {
  const control = useFieldControl(props);
  const innerRef = React.useRef<HTMLInputElement>(null);
  const ref = useComposedRefs(forwardedRef, innerRef);

  // `indeterminate` is a DOM property, not an attribute. Re-sync after every render because a click clears it natively.
  React.useEffect(() => {
    const el = innerRef.current;
    if (el && checked !== undefined) el.indeterminate = checked === "indeterminate";
  });
  React.useEffect(() => {
    const el = innerRef.current;
    if (el && checked === undefined && defaultChecked === "indeterminate") el.indeterminate = true;
    // initial value only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <input
      ref={ref}
      type="checkbox"
      data-ui="checkbox"
      {...props}
      {...control}
      {...(checked !== undefined ? { checked: checked === true } : { defaultChecked: defaultChecked === true })}
      onChange={(event) => {
        onChange?.(event);
        onCheckedChange?.(event.currentTarget.checked);
      }}
    />
  );
});
