import * as React from "react";

/** Draws one border/focus ring around an input and its addons. Order in the DOM = order on screen. */
export const InputGroup = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(function InputGroup(
  props,
  ref
) {
  return <div ref={ref} data-ui="input-group" {...props} />;
});

/** Icon / text / button next to the input. Clicking its empty space focuses the input. */
export const InputGroupAddon = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  function InputGroupAddon({ onClick, ...props }, ref) {
    return (
      <div
        ref={ref}
        data-ui="input-group-addon"
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented) return;
          if ((event.target as HTMLElement).closest("button, a, input, textarea, select")) return;
          event.currentTarget.parentElement?.querySelector<HTMLElement>("input, textarea")?.focus();
        }}
        {...props}
      />
    );
  }
);

/** Borderless icon/text button for use inside an addon (clear, reveal password, steppers...). */
export const InputGroupButton = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  function InputGroupButton({ type, ...props }, ref) {
    return <button ref={ref} type={type ?? "button"} data-ui="input-group-button" {...props} />;
  }
);
