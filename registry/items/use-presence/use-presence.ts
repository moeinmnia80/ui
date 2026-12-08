import * as React from "react";

function toMs(value: string): number[] {
  return value.split(",").map((part) => {
    const n = parseFloat(part);
    return part.trim().endsWith("ms") ? n : n * 1000;
  });
}

/** Longest CSS transition/animation (duration + delay) on an element, in ms. */
function exitDuration(el: Element): number {
  const s = getComputedStyle(el);
  const total = (d: string, delay: string) => {
    const durations = toMs(d);
    const delays = toMs(delay);
    return Math.max(0, ...durations.map((v, i) => v + (delays[i % delays.length] ?? 0)));
  };
  return Math.max(
    total(s.transitionDuration || "0s", s.transitionDelay || "0s"),
    total(s.animationDuration || "0s", s.animationDelay || "0s")
  );
}

/**
 * Keeps content mounted while a CSS exit transition/animation runs.
 * Returns `mounted`: true while `present` OR while the exit is still playing.
 * No animation (or reduced motion) -> unmounts right away.
 */
export function usePresence(present: boolean, ref: React.RefObject<HTMLElement | null>) {
  const [mounted, setMounted] = React.useState(present);
  if (present && !mounted) setMounted(true);

  React.useEffect(() => {
    if (present || !mounted) return;
    const el = ref.current;
    const ms = el ? exitDuration(el) : 0;
    if (ms <= 20) {
      setMounted(false);
      return;
    }
    const id = setTimeout(() => setMounted(false), ms + 30);
    return () => clearTimeout(id);
  }, [present, mounted, ref]);

  return mounted;
}
