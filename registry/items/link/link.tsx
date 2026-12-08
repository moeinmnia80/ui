import * as React from "react";
import { Slot } from "./primitives/slot";
import { VisuallyHidden } from "./primitives/visually-hidden";

export interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  variant?: "default" | "muted";
  /** Opens in a new tab safely and tells screen-reader users. Ignored with asChild (add it yourself). */
  external?: boolean;
  /** Screen-reader text for external links (translate it!). */
  externalLabel?: string;
  /** Use your router's link: <Link asChild><NextLink href="/x">Go</NextLink></Link> */
  asChild?: boolean;
}

export const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { variant = "default", external = false, externalLabel = "(opens in a new tab)", asChild = false, children, ...props },
  ref
) {
  if (asChild) {
    return (
      <Slot ref={ref as React.Ref<HTMLElement>} data-ui="link" data-variant={variant} {...props}>
        {children}
      </Slot>
    );
  }
  return (
    <a
      ref={ref}
      data-ui="link"
      data-variant={variant}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : null)}
      {...props}
    >
      {children}
      {external && <VisuallyHidden> {externalLabel}</VisuallyHidden>}
    </a>
  );
});
