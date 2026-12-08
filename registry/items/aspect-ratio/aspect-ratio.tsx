import * as React from "react";

export interface AspectRatioProps extends React.HTMLAttributes<HTMLDivElement> {
  /** width / height. Default 16 / 9. */
  ratio?: number;
  /** How media children fill the box. Default: cover. */
  fit?: "cover" | "contain" | "fill";
}

/** A box that keeps its proportions (CSS `aspect-ratio`, no resize observers, no padding hacks). */
export const AspectRatio = React.forwardRef<HTMLDivElement, AspectRatioProps>(function AspectRatio(
  { ratio = 16 / 9, fit = "cover", style, ...props },
  ref
) {
  return <div ref={ref} data-ui="aspect-ratio" data-fit={fit} style={{ aspectRatio: String(ratio), ...style }} {...props} />;
});
