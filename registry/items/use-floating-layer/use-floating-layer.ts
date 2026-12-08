import * as React from "react";
import { useIsomorphicLayoutEffect, usePosition, type PositionOptions } from "./use-position";

interface Args extends PositionOptions {
  anchorRef: React.RefObject<HTMLElement | null>;
  floatingRef: React.RefObject<HTMLElement | null>;
  open: boolean;
}

/**
 * A floating surface in the browser's top layer (native `popover="manual"`: no portal, no z-index wars)
 * placed next to its anchor. Without the Popover API it stays `position: fixed` (see the `@supports` rule in the CSS).
 * Order matters: the popover must be shown BEFORE it is measured.
 */
export function useFloatingLayer({ anchorRef, floatingRef, open, ...position }: Args) {
  useIsomorphicLayoutEffect(() => {
    const el = floatingRef.current;
    if (!el || typeof el.showPopover !== "function") return;
    try {
      if (open) el.showPopover();
      else el.hidePopover();
    } catch {
      /* already in the requested state */
    }
  }, [open, floatingRef]);

  usePosition({ anchorRef, floatingRef, open, ...position });
}
