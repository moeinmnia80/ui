import * as React from "react";
import { Slot } from "./primitives/slot";

/* ------------------------------------------------------------------ pure logic */

export type PaginationItemKind = number | "start-ellipsis" | "end-ellipsis";

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

/**
 * Which page buttons to show: [1, "start-ellipsis", 4, 5, 6, "end-ellipsis", 10].
 * `boundaryCount` pages stay at each end, `siblingCount` pages around the current one.
 * The result length is constant while you page, so the control does not jump.
 */
export function getPaginationRange(page: number, pageCount: number, siblingCount = 1, boundaryCount = 1): PaginationItemKind[] {
  if (pageCount <= 0) return [];
  const startPages = range(1, Math.min(boundaryCount, pageCount));
  const endPages = range(Math.max(pageCount - boundaryCount + 1, boundaryCount + 1), pageCount);

  const siblingsStart = Math.max(Math.min(page - siblingCount, pageCount - boundaryCount - siblingCount * 2 - 1), boundaryCount + 2);
  const siblingsEnd = Math.min(Math.max(page + siblingCount, boundaryCount + siblingCount * 2 + 2), endPages.length > 0 ? endPages[0]! - 2 : pageCount - 1);

  return [
    ...startPages,
    ...(siblingsStart > boundaryCount + 2 ? (["start-ellipsis"] as const) : boundaryCount + 1 < pageCount - boundaryCount ? [boundaryCount + 1] : []),
    ...range(siblingsStart, siblingsEnd),
    ...(siblingsEnd < pageCount - boundaryCount - 1 ? (["end-ellipsis"] as const) : pageCount - boundaryCount > boundaryCount ? [pageCount - boundaryCount] : []),
    ...endPages,
  ];
}

/* ------------------------------------------------------------------ composable parts */

export interface PaginationProps extends React.HTMLAttributes<HTMLElement> {
  /** Accessible name of the navigation landmark (translate it!). Default: "Pagination". */
  label?: string;
}

export const Pagination = React.forwardRef<HTMLElement, PaginationProps>(function Pagination({ label = "Pagination", ...props }, ref) {
  return <nav ref={ref} aria-label={label} data-ui="pagination" {...props} />;
});

export const PaginationContent = React.forwardRef<HTMLUListElement, React.HTMLAttributes<HTMLUListElement>>(function PaginationContent(props, ref) {
  return <ul ref={ref} data-ui="pagination-content" {...props} />;
});

export const PaginationItem = React.forwardRef<HTMLLIElement, React.LiHTMLAttributes<HTMLLIElement>>(function PaginationItem(props, ref) {
  return <li ref={ref} {...props} />;
});

export interface PaginationLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  isActive?: boolean;
  disabled?: boolean;
  /** Render your own element (a <button>, your router's link). */
  asChild?: boolean;
}

export const PaginationLink = React.forwardRef<HTMLAnchorElement, PaginationLinkProps>(function PaginationLink(
  { isActive = false, disabled = false, asChild, onClick, ...props },
  ref
) {
  const Comp: React.ElementType = asChild ? Slot : "a";
  return (
    <Comp
      ref={ref}
      data-ui="pagination-link"
      data-active={isActive || undefined}
      aria-current={isActive ? "page" : undefined}
      aria-disabled={disabled || undefined}
      onClick={(event: React.MouseEvent<HTMLAnchorElement>) => {
        if (disabled) return event.preventDefault();
        onClick?.(event);
      }}
      {...props}
    />
  );
});

const Chevron = ({ d }: { d: string }) => (
  <svg data-ui="pagination-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

export interface PaginationStepProps extends PaginationLinkProps {
  /** Visible text (translate it!). Default: "Previous" / "Next". */
  label?: string;
}

export const PaginationPrevious = React.forwardRef<HTMLAnchorElement, PaginationStepProps>(function PaginationPrevious({ label = "Previous", children, ...props }, ref) {
  return (
    <PaginationLink ref={ref} data-direction="previous" {...props}>
      {children ?? (<><Chevron d="M15 6l-6 6 6 6" /><span>{label}</span></>)}
    </PaginationLink>
  );
});

export const PaginationNext = React.forwardRef<HTMLAnchorElement, PaginationStepProps>(function PaginationNext({ label = "Next", children, ...props }, ref) {
  return (
    <PaginationLink ref={ref} data-direction="next" {...props}>
      {children ?? (<><span>{label}</span><Chevron d="M9 6l6 6-6 6" /></>)}
    </PaginationLink>
  );
});

export function PaginationEllipsis({ label = "More pages", ...props }: React.HTMLAttributes<HTMLSpanElement> & { label?: string }) {
  return (
    <span data-ui="pagination-ellipsis" {...props}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></svg>
      <span data-ui="pagination-sr">{label}</span>
    </span>
  );
}

/* ------------------------------------------------------------------ ready-made control */

export interface PaginationNavProps extends Omit<PaginationProps, "onChange"> {
  /** Current page, 1-based. */
  page: number;
  pageCount: number;
  onPageChange?: (page: number) => void;
  siblingCount?: number;
  boundaryCount?: number;
  /** Provide it to render real links (SSR, SEO, open-in-new-tab). Without it, pages are buttons. */
  renderHref?: (page: number) => string;
  /** All user-facing text, so you can translate it. */
  labels?: { previous?: string; next?: string; page?: (page: number) => string; ellipsis?: string };
}

/** <PaginationNav page={3} pageCount={20} onPageChange={setPage} />  or with renderHref={(p) => `?page=${p}`}. */
export const PaginationNav = React.forwardRef<HTMLElement, PaginationNavProps>(function PaginationNav(
  { page, pageCount, onPageChange, siblingCount, boundaryCount, renderHref, labels, ...props },
  ref
) {
  const text = { previous: "Previous", next: "Next", ellipsis: "More pages", page: (n: number) => `Page ${n}`, ...labels };
  const items = getPaginationRange(page, pageCount, siblingCount, boundaryCount);

  const renderStep = (kind: "previous" | "next", target: number, disabled: boolean) => {
    const Comp = kind === "previous" ? PaginationPrevious : PaginationNext;
    const label = kind === "previous" ? text.previous : text.next;
    if (renderHref) {
      // a disabled link has no href, so it can be neither followed nor focused
      return <Comp label={label} disabled={disabled} href={disabled ? undefined : renderHref(target)} role="link" onClick={() => onPageChange?.(target)} />;
    }
    return (
      <Comp asChild disabled={disabled} onClick={() => onPageChange?.(target)}>
        <button type="button" disabled={disabled}>
          <Chevron d={kind === "previous" ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"} />
          <span>{label}</span>
        </button>
      </Comp>
    );
  };

  return (
    <Pagination ref={ref} {...props}>
      <PaginationContent>
        <PaginationItem>{renderStep("previous", page - 1, page <= 1)}</PaginationItem>
        {items.map((item) =>
          typeof item === "number" ? (
            <PaginationItem key={item}>
              {renderHref ? (
                <PaginationLink href={renderHref(item)} isActive={item === page} aria-label={text.page(item)} onClick={() => onPageChange?.(item)}>
                  {item}
                </PaginationLink>
              ) : (
                <PaginationLink asChild isActive={item === page} onClick={() => onPageChange?.(item)}>
                  <button type="button" aria-label={text.page(item)}>{item}</button>
                </PaginationLink>
              )}
            </PaginationItem>
          ) : (
            <PaginationItem key={item}><PaginationEllipsis label={text.ellipsis} /></PaginationItem>
          )
        )}
        <PaginationItem>{renderStep("next", page + 1, page >= pageCount)}</PaginationItem>
      </PaginationContent>
    </Pagination>
  );
});
