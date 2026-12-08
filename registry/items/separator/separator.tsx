import * as React from "react";

export interface SeparatorProps extends React.HTMLAttributes<HTMLDivElement> {
  orientation?: "horizontal" | "vertical";
  /** Purely visual (default). Set false when it separates meaningful sections for assistive tech. */
  decorative?: boolean;
}

export const Separator = React.forwardRef<HTMLDivElement, SeparatorProps>(function Separator(
  { orientation = "horizontal", decorative = true, ...props },
  ref
) {
  return (
    <div
      ref={ref}
      data-ui="separator"
      data-orientation={orientation}
      role={decorative ? "none" : "separator"}
      // horizontal is the implicit default of role=separator
      aria-orientation={!decorative && orientation === "vertical" ? "vertical" : undefined}
      {...props}
    />
  );
});
