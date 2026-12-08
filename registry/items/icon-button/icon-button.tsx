import * as React from "react";
import { Button, type ButtonProps } from "./button";

export interface IconButtonProps extends Omit<ButtonProps, "children" | "size" | "aria-label" | "asChild"> {
  /** Required accessible name. Icon-only buttons are unusable without one. */
  label: string;
  icon: React.ReactNode;
  size?: "sm" | "md" | "lg";
}

const SIZE = { sm: "icon-sm", md: "icon", lg: "icon-lg" } as const;

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, icon, size = "md", title, ...props },
  ref
) {
  return (
    <Button ref={ref} size={SIZE[size]} aria-label={label} title={title ?? label} {...props}>
      <span aria-hidden="true" style={{ display: "contents" }}>
        {icon}
      </span>
    </Button>
  );
});
