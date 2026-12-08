import * as React from "react";
import { Slot } from "./primitives/slot";

export type ButtonVariant = "default" | "secondary" | "outline" | "ghost" | "destructive" | "link";
export type ButtonSize = "sm" | "md" | "lg" | "icon" | "icon-sm" | "icon-lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Render the child element (e.g. <a>) instead of a <button>, keeping styles and behavior. */
  asChild?: boolean;
  /** Shows a spinner and blocks clicks while staying focusable (unlike `disabled`). */
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "default", size = "md", asChild = false, loading = false, disabled, type, onClick, ...props },
  ref
) {
  const Comp: React.ElementType = asChild ? Slot : "button";
  // Native <button disabled> removes focus; loading and non-button elements use aria-disabled instead.
  const blocked = loading || (asChild && !!disabled);

  return (
    <Comp
      ref={ref}
      data-ui="button"
      data-variant={variant}
      data-size={size}
      data-loading={loading || undefined}
      type={asChild ? undefined : (type ?? "button")}
      disabled={asChild ? undefined : disabled}
      aria-disabled={blocked || undefined}
      aria-busy={loading || undefined}
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
        if (blocked) return event.preventDefault();
        onClick?.(event);
      }}
      {...props}
    />
  );
});
