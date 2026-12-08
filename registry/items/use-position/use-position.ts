import * as React from "react";

export type Side = "top" | "bottom";
export type Align = "start" | "center" | "end";

export interface PositionOptions {
  side?: Side;
  /** "start"/"end" are logical: they flip in RTL. */
  align?: Align;
  /** Gap between anchor and floating element (px). */
  offset?: number;
  /** Minimum distance kept from the viewport edges (px). */
  padding?: number;
  /** Move to the opposite side when the preferred one does not fit. */
  flip?: boolean;
  /** Floating element is at least as wide as the anchor (selects, comboboxes). */
  matchWidth?: boolean;
}

interface Rect { left: number; right: number; top: number; bottom: number; width: number; height: number }
interface Size { width: number; height: number }

export interface PositionInput extends PositionOptions {
  anchor: Rect;
  floating: Size;
  viewport: Size;
  dir?: "ltr" | "rtl";
}

export interface PositionResult {
  x: number;
  y: number;
  side: Side;
  /** Room available on the chosen side: use as max-height so long lists scroll instead of overflowing. */
  maxHeight: number;
}

/** Pure placement math (no DOM): easy to test, easy to reason about. */
export function computePosition({
  anchor, floating, viewport, side = "bottom", align = "start", offset = 4, padding = 8, flip = true, matchWidth = false, dir = "ltr",
}: PositionInput): PositionResult {
  const width = matchWidth ? Math.max(floating.width, anchor.width) : floating.width;
  const spaceBelow = viewport.height - anchor.bottom - offset - padding;
  const spaceAbove = anchor.top - offset - padding;

  const preferred = side === "bottom" ? spaceBelow : spaceAbove;
  const opposite = side === "bottom" ? spaceAbove : spaceBelow;
  const chosen: Side = flip && preferred < floating.height && opposite > preferred ? (side === "bottom" ? "top" : "bottom") : side;

  const maxHeight = Math.max(0, chosen === "bottom" ? spaceBelow : spaceAbove);
  const height = Math.min(floating.height, maxHeight);
  const y = chosen === "bottom" ? anchor.bottom + offset : anchor.top - offset - height;

  let x: number;
  if (align === "center") x = anchor.left + (anchor.width - width) / 2;
  else x = (align === "start") === (dir === "ltr") ? anchor.left : anchor.right - width;
  x = Math.min(Math.max(x, padding), Math.max(padding, viewport.width - width - padding));

  return { x, y, side: chosen, maxHeight };
}

/** useLayoutEffect without the server warning. */
export const useIsomorphicLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

interface UsePositionArgs extends PositionOptions {
  anchorRef: React.RefObject<HTMLElement | null>;
  floatingRef: React.RefObject<HTMLElement | null>;
  open: boolean;
}

/**
 * Positions `floating` (position: fixed) next to `anchor` while `open`.
 * Writes CSS variables --_x --_y --_w --_max-h and data-side directly on the element:
 * scrolling never re-renders React.
 */
export function usePosition({ anchorRef, floatingRef, open, ...options }: UsePositionArgs) {
  const latest = React.useRef(options);
  latest.current = options;

  useIsomorphicLayoutEffect(() => {
    const anchor = anchorRef.current;
    const floating = floatingRef.current;
    if (!open || !anchor || !floating) return;

    const update = () => {
      floating.style.setProperty("--_max-h", "none"); // measure the natural size first
      const f = floating.getBoundingClientRect();
      const a = anchor.getBoundingClientRect();
      const result = computePosition({
        ...latest.current,
        anchor: a,
        floating: { width: f.width, height: f.height },
        viewport: { width: document.documentElement.clientWidth, height: window.innerHeight },
        dir: getComputedStyle(anchor).direction === "rtl" ? "rtl" : "ltr",
      });
      floating.style.setProperty("--_x", `${result.x}px`);
      floating.style.setProperty("--_y", `${result.y}px`);
      floating.style.setProperty("--_w", `${a.width}px`);
      floating.style.setProperty("--_max-h", `${result.maxHeight}px`);
      floating.dataset.side = result.side;
    };

    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, { capture: true, passive: true }); // any scrolling ancestor
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : undefined;
    observer?.observe(anchor);
    observer?.observe(floating);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, { capture: true });
      observer?.disconnect();
    };
  }, [open, anchorRef, floatingRef]);
}
