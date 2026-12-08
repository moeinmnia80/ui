import * as React from "react";
import { useControllableState } from "./primitives/use-controllable-state";

export interface ToggleProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "defaultValue"> {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  variant?: "default" | "outline";
  size?: "sm" | "md" | "lg";
}

/** A two-state button (aria-pressed). Its accessible name must not change with the state. */
export const Toggle = React.forwardRef<HTMLButtonElement, ToggleProps>(function Toggle(
  { pressed, defaultPressed = false, onPressedChange, variant = "default", size = "md", onClick, type, ...props },
  ref
) {
  const [isPressed, setPressed] = useControllableState({ value: pressed, defaultValue: defaultPressed, onChange: onPressedChange });
  return (
    <button
      ref={ref}
      type={type ?? "button"}
      data-ui="toggle"
      data-variant={variant}
      data-size={size}
      data-state={isPressed ? "on" : "off"}
      aria-pressed={isPressed}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) setPressed(!isPressed);
      }}
      {...props}
    />
  );
});
