import * as React from "react";

type Div = React.HTMLAttributes<HTMLDivElement>;

export const Card = React.forwardRef<HTMLDivElement, Div>(function Card(props, ref) {
  return <div ref={ref} data-ui="card" {...props} />;
});

/** Title + description on the left, an optional <CardAction> (button, badge...) on the inline-end. */
export const CardHeader = React.forwardRef<HTMLDivElement, Div>(function CardHeader(props, ref) {
  return <div ref={ref} data-ui="card-header" {...props} />;
});

export interface CardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  /** Choose the level that fits your page outline (as="h2"). Default: a plain div, like shadcn. */
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "p" | "div";
}

export const CardTitle = React.forwardRef<HTMLHeadingElement, CardTitleProps>(function CardTitle(
  { as: Tag = "div", ...props },
  ref
) {
  return <Tag ref={ref as React.Ref<never>} data-ui="card-title" {...props} />;
});

export const CardDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  function CardDescription(props, ref) {
    return <p ref={ref} data-ui="card-description" {...props} />;
  }
);

export const CardAction = React.forwardRef<HTMLDivElement, Div>(function CardAction(props, ref) {
  return <div ref={ref} data-ui="card-action" {...props} />;
});

export const CardContent = React.forwardRef<HTMLDivElement, Div>(function CardContent(props, ref) {
  return <div ref={ref} data-ui="card-content" {...props} />;
});

export const CardFooter = React.forwardRef<HTMLDivElement, Div>(function CardFooter(props, ref) {
  return <div ref={ref} data-ui="card-footer" {...props} />;
});
