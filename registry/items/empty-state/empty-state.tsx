import * as React from "react";

export const EmptyState = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(function EmptyState(props, ref) {
  return <div ref={ref} data-ui="empty-state" {...props} />;
});

export const EmptyStateIcon = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(function EmptyStateIcon(props, ref) {
  return <div ref={ref} data-ui="empty-state-icon" aria-hidden="true" {...props} />;
});

export interface EmptyStateTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  /** Pick the level that fits your page outline. Default: h3. */
  as?: "h2" | "h3" | "h4" | "h5" | "h6" | "p" | "div";
}

export const EmptyStateTitle = React.forwardRef<HTMLHeadingElement, EmptyStateTitleProps>(function EmptyStateTitle(
  { as: Tag = "h3", ...props },
  ref
) {
  return <Tag ref={ref as React.Ref<never>} data-ui="empty-state-title" {...props} />;
});

export const EmptyStateDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  function EmptyStateDescription(props, ref) {
    return <p ref={ref} data-ui="empty-state-description" {...props} />;
  }
);

export const EmptyStateActions = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(function EmptyStateActions(props, ref) {
  return <div ref={ref} data-ui="empty-state-actions" {...props} />;
});
