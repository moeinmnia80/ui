import * as React from "react";
import { Slot } from "./primitives/slot";

export type BadgeVariant = "default" | "soft" | "secondary" | "outline" | "success" | "warning" | "info" | "destructive";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  asChild?: boolean;
}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  { variant = "default", asChild = false, ...props },
  ref
) {
  const Comp: React.ElementType = asChild ? Slot : "span";
  return <Comp ref={ref} data-ui="badge" data-variant={variant} {...props} />;
});
