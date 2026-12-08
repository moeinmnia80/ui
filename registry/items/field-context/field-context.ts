import * as React from "react";

export interface FieldContextValue {
  id: string;
  labelId: string;
  descriptionId: string;
  errorId: string;
  invalid: boolean;
  disabled: boolean;
  required: boolean;
  hasLabel: boolean;
  hasDescription: boolean;
  hasError: boolean;
  /** The control is a group (e.g. radiogroup): the label names it via aria-labelledby, not htmlFor. */
  isGroup: boolean;
  setHasLabel: (value: boolean) => void;
  setHasDescription: (value: boolean) => void;
  setHasError: (value: boolean) => void;
  setIsGroup: (value: boolean) => void;
}

/** Optional by design: every form control also works on its own, outside a <Field>. */
export const FieldContext = React.createContext<FieldContextValue | null>(null);
export const useFieldContext = () => React.useContext(FieldContext);

interface ControlProps {
  id?: string;
  disabled?: boolean;
  required?: boolean;
  "aria-invalid"?: React.AriaAttributes["aria-invalid"];
  "aria-describedby"?: string;
}

/**
 * Wires a control to its surrounding <Field> (id, disabled, required, aria-invalid, aria-describedby).
 * Props set directly on the control always win; aria-describedby is merged.
 */
export function useFieldControl(props: ControlProps) {
  const field = useFieldContext();
  if (!field) {
    return {
      id: props.id,
      disabled: props.disabled,
      required: props.required,
      "aria-invalid": props["aria-invalid"],
      "aria-describedby": props["aria-describedby"],
    };
  }
  const describedBy =
    [props["aria-describedby"], field.hasDescription && field.descriptionId, field.hasError && field.errorId]
      .filter(Boolean)
      .join(" ") || undefined;
  return {
    id: props.id ?? field.id,
    disabled: props.disabled ?? (field.disabled || undefined),
    required: props.required ?? (field.required || undefined),
    "aria-invalid": props["aria-invalid"] ?? (field.invalid ? true : undefined),
    "aria-describedby": describedBy,
  };
}
