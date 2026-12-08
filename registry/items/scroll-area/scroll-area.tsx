import * as React from "react";

export interface ScrollAreaProps extends React.HTMLAttributes<HTMLDivElement> {
  orientation?: "vertical" | "horizontal" | "both";
  /** Accessible name. Gives the scroller `role="region"` so screen-reader users can find it (translate it!). */
  label?: string;
  /** Fade the edges that still have content to scroll to (CSS scroll-driven animations, where supported). */
  fade?: boolean;
  /** Make the scroller reachable with Tab so keyboard users can scroll it. Default: true. */
  focusable?: boolean;
}

/**
 * A scroll container with a thin themed scrollbar and optional edge fades. There is no JavaScript:
 * the browser's own scrolling (wheel, touch, keyboard, find-in-page, momentum) stays untouched.
 */
export const ScrollArea = React.forwardRef<HTMLDivElement, ScrollAreaProps>(function ScrollArea(
  { orientation = "vertical", label, fade = false, focusable = true, ...props },
  ref
) {
  return (
    <div
      ref={ref}
      role={label ? "region" : undefined}
      aria-label={label}
      tabIndex={focusable ? 0 : undefined}
      data-ui="scroll-area"
      data-orientation={orientation}
      data-fade={fade && orientation !== "both" ? "" : undefined}
      {...props}
    />
  );
});
