import * as React from "react";
import { useFieldControl } from "./primitives/field-context";

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  size?: "sm" | "md" | "lg";
}

/** Plain <input>. Works alone (and with react-hook-form's register) or inside <Field>. */
export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input({ size = "md", ...props }, ref) {
  const control = useFieldControl(props);
  return <input ref={ref} data-ui="input" data-size={size} {...props} {...control} />;
});
