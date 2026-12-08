import * as React from "react";
import { FieldContext, useFieldContext, type FieldContextValue } from "./primitives/field-context";
import { Label } from "./label";

function useField(consumer: string): FieldContextValue {
  const ctx = useFieldContext();
  if (!ctx) throw new Error(`<${consumer}> must be used inside <Field>.`);
  return ctx;
}

export interface FieldProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "id"> {
  /** Id of the control. Generated if omitted; pass it when the control needs a specific id. */
  id?: string;
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
  /** "horizontal" puts a checkbox/switch next to its label. */
  orientation?: "vertical" | "horizontal";
}

/**
 * Wires label, control, description and error together:
 * label[for] <-> control[id], control[aria-describedby] -> description + error, control[aria-invalid].
 */
export const Field = React.forwardRef<HTMLDivElement, FieldProps>(function Field(
  { id, invalid = false, disabled = false, required = false, orientation = "vertical", ...props },
  ref
) {
  const generated = React.useId();
  const base = id ?? generated;
  const [hasLabel, setHasLabel] = React.useState(false);
  const [hasDescription, setHasDescription] = React.useState(false);
  const [hasError, setHasError] = React.useState(false);
  const [isGroup, setIsGroup] = React.useState(false);

  const value = React.useMemo<FieldContextValue>(
    () => ({
      id: base,
      labelId: `${base}-label`,
      descriptionId: `${base}-description`,
      errorId: `${base}-error`,
      invalid, disabled, required,
      hasLabel, hasDescription, hasError, isGroup,
      setHasLabel, setHasDescription, setHasError, setIsGroup,
    }),
    [base, invalid, disabled, required, hasLabel, hasDescription, hasError, isGroup]
  );

  return (
    <FieldContext.Provider value={value}>
      <div
        ref={ref}
        data-ui="field"
        data-orientation={orientation}
        data-invalid={invalid || undefined}
        data-disabled={disabled || undefined}
        {...props}
      />
    </FieldContext.Provider>
  );
});

export const FieldLabel = React.forwardRef<HTMLLabelElement, React.LabelHTMLAttributes<HTMLLabelElement>>(
  function FieldLabel(props, ref) {
    const field = useField("FieldLabel");
    const { setHasLabel } = field;
    React.useEffect(() => {
      setHasLabel(true);
      return () => setHasLabel(false);
    }, [setHasLabel]);
    return (
      <Label
        ref={ref}
        htmlFor={field.isGroup ? undefined : field.id}
        data-required={field.required || undefined}
        data-disabled={field.disabled || undefined}
        {...props}
        id={field.labelId}
      />
    );
  }
);

/** Groups label + description next to a horizontal control. */
export const FieldContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  function FieldContent(props, ref) {
    return <div ref={ref} data-ui="field-content" {...props} />;
  }
);

export const FieldDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  function FieldDescription(props, ref) {
    const field = useField("FieldDescription");
    const { setHasDescription } = field;
    React.useEffect(() => {
      setHasDescription(true);
      return () => setHasDescription(false);
    }, [setHasDescription]);
    return <p ref={ref} data-ui="field-description" {...props} id={field.descriptionId} />;
  }
);

/** Renders only while the Field is `invalid` and there is something to say. Announced via role="alert". */
export const FieldError = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  function FieldError({ children, ...props }, ref) {
    const field = useField("FieldError");
    const { setHasError } = field;
    const visible = field.invalid && children !== undefined && children !== null && children !== false && children !== "";
    React.useEffect(() => {
      if (!visible) return;
      setHasError(true);
      return () => setHasError(false);
    }, [visible, setHasError]);
    if (!visible) return null;
    return (
      <p ref={ref} role="alert" data-ui="field-error" {...props} id={field.errorId}>
        {children}
      </p>
    );
  }
);
