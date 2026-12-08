import * as React from "react";

export type RovingOrientation = "horizontal" | "vertical" | "both";

export interface RovingFocusOptions {
  orientation?: RovingOrientation;
  /** Wrap from last to first (and back). Default: true. */
  loop?: boolean;
  /** Force text direction. Default: detected from the DOM (`dir` attribute or computed style). */
  dir?: "ltr" | "rtl";
  /** Item key that gets the tab stop before anything has been focused. */
  initialKey?: string | null;
}

// Items are discovered in the DOM, so there is no registration step and DOM order is always respected.
const ITEM = "[data-roving-item]:not(:disabled):not([aria-disabled='true'])";

function directionOf(el: Element): "ltr" | "rtl" {
  const attr = el.closest("[dir]")?.getAttribute("dir");
  if (attr === "rtl" || attr === "ltr") return attr;
  return getComputedStyle(el).direction === "rtl" ? "rtl" : "ltr";
}

/**
 * Roving tabindex + arrow-key navigation for a group of items (toolbar / toggle group / tabs / menus).
 * Exactly one item is tabbable; arrows/Home/End move focus. Arrow keys flip automatically in RTL.
 *
 *   const roving = useRovingFocus<HTMLDivElement>();
 *   <div ref={roving.ref} onKeyDown={roving.onKeyDown}>
 *     <button {...roving.getItemProps("a")}>A</button>
 */
export function useRovingFocus<T extends HTMLElement = HTMLElement>({
  orientation = "horizontal",
  loop = true,
  dir,
  initialKey = null,
}: RovingFocusOptions = {}) {
  const ref = React.useRef<T>(null);
  const [tabStop, setTabStop] = React.useState<string | null>(initialKey);

  // Keep the tab stop valid when items are added, removed or disabled.
  React.useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>(ITEM));
    if (tabStop === null || !items.some((el) => el.dataset.rovingItem === tabStop)) {
      setTabStop(items[0]?.dataset.rovingItem ?? null);
    }
  });

  const onKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLElement>) => {
      const root = ref.current;
      if (!root || event.defaultPrevented) return;
      const target = (event.target as HTMLElement).closest<HTMLElement>("[data-roving-item]");
      if (!target || !root.contains(target)) return;

      const rtl = (dir ?? directionOf(root)) === "rtl";
      const horizontal = orientation !== "vertical";
      const vertical = orientation !== "horizontal";
      let step = 0;
      let edge: "first" | "last" | null = null;

      switch (event.key) {
        case "ArrowRight": if (horizontal) step = rtl ? -1 : 1; break;
        case "ArrowLeft": if (horizontal) step = rtl ? 1 : -1; break;
        case "ArrowDown": if (vertical) step = 1; break;
        case "ArrowUp": if (vertical) step = -1; break;
        case "Home": edge = "first"; break;
        case "End": edge = "last"; break;
        default: return;
      }
      if (!step && !edge) return;

      const items = Array.from(root.querySelectorAll<HTMLElement>(ITEM));
      if (!items.length) return;
      event.preventDefault();

      let next = edge === "first" ? 0 : edge === "last" ? items.length - 1 : items.indexOf(target) + step;
      if (step) {
        next = loop ? (next + items.length) % items.length : Math.min(Math.max(next, 0), items.length - 1);
      }
      items[next]?.focus();
    },
    [orientation, loop, dir]
  );

  const getItemProps = (key: string) => ({
    "data-roving-item": key,
    tabIndex: tabStop === key ? 0 : -1,
    onFocus: () => setTabStop(key),
  });

  return { ref, onKeyDown, getItemProps, tabStop, setTabStop };
}
