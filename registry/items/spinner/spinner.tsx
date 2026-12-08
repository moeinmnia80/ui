import * as React from "react";
import { VisuallyHidden } from "./primitives/visually-hidden";

export interface SpinnerProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, "role"> {
  size?: "sm" | "md" | "lg";
  /** Screen-reader text (translate it!). */
  label?: string;
  /** Purely decorative (e.g. next to visible "Loading..." text): hidden from assistive tech. */
  decorative?: boolean;
}

export const Spinner = React.forwardRef<HTMLSpanElement, SpinnerProps>(function Spinner(
  { size = "md", label = "Loading", decorative = false, ...props },
  ref
) {
  return (
    <span
      ref={ref}
      data-ui="spinner"
      data-size={size}
      role={decorative ? undefined : "status"}
      aria-hidden={decorative || undefined}
      {...props}
    >
      {!decorative && <VisuallyHidden>{label}</VisuallyHidden>}
    </span>
  );
});
