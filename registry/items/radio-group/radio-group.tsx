import * as React from "react";
import { createContext } from "./primitives/create-context";
import { useFieldContext, useFieldControl } from "./primitives/field-context";

/**
 * Built on native radios sharing one `name`: the browser provides the arrow-key navigation,
 * roving tab stop, selection-follows-focus and RTL direction, and the value posts with the form.
 */

interface RadioGroupContextValue {
  name: string;
  value: string | undefined;
  defaultValue: string | undefined;
  disabled: boolean;
  required: boolean;
  onValueChange?: (value: string) => void;
}
const [RadioGroupProvider, useRadioGroup] = createContext<RadioGroupContextValue>("RadioGroup");

export interface RadioGroupProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange" | "dir"> {
  /** Shared by every radio; generated if omitted. Needed for native form posting. */
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  required?: boolean;
  /** Layout only. Arrow keys work in every direction natively. */
  orientation?: "vertical" | "horizontal";
  id?: string;
}

export const RadioGroup = React.forwardRef<HTMLDivElement, RadioGroupProps>(function RadioGroup(
  { name, value, defaultValue, onValueChange, disabled, required, orientation = "vertical", ...props },
  ref
) {
  const generatedName = React.useId();
  const field = useFieldContext();
  const control = useFieldControl({ ...props, disabled, required });

  // Tell the surrounding Field that its label names a group (aria-labelledby), not an input (for=).
  const setIsGroup = field?.setIsGroup;
  React.useEffect(() => {
    setIsGroup?.(true);
    return () => setIsGroup?.(false);
  }, [setIsGroup]);

  const ctx = React.useMemo<RadioGroupContextValue>(
    () => ({ name: name ?? generatedName, value, defaultValue, disabled: !!control.disabled, required: !!control.required, onValueChange }),
    [name, generatedName, value, defaultValue, control.disabled, control.required, onValueChange]
  );

  return (
    <RadioGroupProvider value={ctx}>
      <div
        ref={ref}
        role="radiogroup"
        data-ui="radio-group"
        data-orientation={orientation}
        aria-labelledby={field?.hasLabel ? field.labelId : undefined}
        aria-required={control.required || undefined}
        {...props}
        id={control.id}
        aria-invalid={control["aria-invalid"]}
        aria-describedby={control["aria-describedby"]}
      />
    </RadioGroupProvider>
  );
});

export interface RadioGroupItemProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "checked" | "defaultChecked" | "name" | "size"> {
  value: string;
}

export const RadioGroupItem = React.forwardRef<HTMLInputElement, RadioGroupItemProps>(function RadioGroupItem(
  { value, disabled, onChange, ...props },
  ref
) {
  const group = useRadioGroup("RadioGroupItem");
  return (
    <input
      ref={ref}
      type="radio"
      data-ui="radio"
      name={group.name}
      value={value}
      disabled={disabled ?? (group.disabled || undefined)}
      required={group.required || undefined}
      {...(group.value !== undefined ? { checked: group.value === value } : { defaultChecked: group.defaultValue === value })}
      onChange={(event) => {
        onChange?.(event);
        if (event.currentTarget.checked) group.onValueChange?.(value);
      }}
      {...props}
    />
  );
});
