import * as React from "react";

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Round shape (avatars). */
  circle?: boolean;
}

/** Placeholder block. Hidden from assistive tech: mark the loading region with aria-busy instead. */
export const Skeleton = React.forwardRef<HTMLDivElement, SkeletonProps>(function Skeleton(
  { circle = false, ...props },
  ref
) {
  return <div ref={ref} data-ui="skeleton" data-shape={circle ? "circle" : undefined} aria-hidden="true" {...props} />;
});
