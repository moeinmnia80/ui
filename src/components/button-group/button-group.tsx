import * as React from "react";

export interface ButtonGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  orientation?: "horizontal" | "vertical";
}

/** Visually joins buttons into one control. Give it an aria-label when the group has a shared meaning. */
export const ButtonGroup = React.forwardRef<HTMLDivElement, ButtonGroupProps>(function ButtonGroup(
  { orientation = "horizontal", ...props },
  ref
) {
  return <div ref={ref} role="group" data-ui="button-group" data-orientation={orientation} {...props} />;
});
