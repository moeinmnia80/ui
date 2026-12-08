import * as React from "react";
import { Slot } from "./primitives/slot";
import { VisuallyHidden } from "./primitives/visually-hidden";

export interface BreadcrumbProps extends React.HTMLAttributes<HTMLElement> {
  /** Accessible name of the navigation landmark (translate it!). Default: "Breadcrumb". */
  label?: string;
}

/** <nav aria-label> + <ol>: the semantic structure screen readers expect. */
export const Breadcrumb = React.forwardRef<HTMLElement, BreadcrumbProps>(function Breadcrumb({ label = "Breadcrumb", children, ...props }, ref) {
  return (
    <nav ref={ref} aria-label={label} data-ui="breadcrumb" {...props}>
      <ol data-ui="breadcrumb-list">{children}</ol>
    </nav>
  );
});

export const BreadcrumbItem = React.forwardRef<HTMLLIElement, React.LiHTMLAttributes<HTMLLIElement>>(function BreadcrumbItem(props, ref) {
  return <li ref={ref} data-ui="breadcrumb-item" {...props} />;
});

export interface BreadcrumbLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Use your router's link: <BreadcrumbLink asChild><NextLink href="/x">X</NextLink></BreadcrumbLink> */
  asChild?: boolean;
}

export const BreadcrumbLink = React.forwardRef<HTMLAnchorElement, BreadcrumbLinkProps>(function BreadcrumbLink({ asChild, ...props }, ref) {
  const Comp: React.ElementType = asChild ? Slot : "a";
  return <Comp ref={ref} data-ui="breadcrumb-link" {...props} />;
});

/** The current page: not a link, announced with aria-current="page". */
export const BreadcrumbPage = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement>>(function BreadcrumbPage(props, ref) {
  return <span ref={ref} aria-current="page" data-ui="breadcrumb-page" {...props} />;
});

/** Decorative: hidden from assistive tech (the list already conveys the order). The default chevron mirrors in RTL. */
export function BreadcrumbSeparator({ children, ...props }: React.LiHTMLAttributes<HTMLLIElement>) {
  return (
    <li role="presentation" aria-hidden="true" data-ui="breadcrumb-separator" {...props}>
      {children ?? (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 6l6 6-6 6" />
        </svg>
      )}
    </li>
  );
}

/** Stands for collapsed items. Pass `label` ("More") for screen readers (translate it!). */
export function BreadcrumbEllipsis({ label = "More", ...props }: React.HTMLAttributes<HTMLSpanElement> & { label?: string }) {
  return (
    <span data-ui="breadcrumb-ellipsis" {...props}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></svg>
      <VisuallyHidden>{label}</VisuallyHidden>
    </span>
  );
}
