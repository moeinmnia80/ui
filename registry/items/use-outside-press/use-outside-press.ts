import * as React from "react";

interface Args {
  /** Pressing inside any of these does not count as "outside". */
  refs: React.RefObject<Element | null>[];
  enabled: boolean;
  onDismiss: (event: PointerEvent) => void;
}

/** Calls onDismiss when a pointer press starts outside `refs` (capture phase: runs even if a child stops propagation). */
export function useOutsidePress({ refs, enabled, onDismiss }: Args) {
  const latest = React.useRef({ refs, onDismiss });
  latest.current = { refs, onDismiss };

  React.useEffect(() => {
    if (!enabled) return;
    const handle = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && latest.current.refs.some((ref) => ref.current?.contains(target))) return;
      latest.current.onDismiss(event);
    };
    document.addEventListener("pointerdown", handle, true);
    return () => document.removeEventListener("pointerdown", handle, true);
  }, [enabled]);
}
