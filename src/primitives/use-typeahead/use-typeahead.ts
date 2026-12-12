import * as React from "react";

/**
 * Index of the label matching what was typed, or -1.
 * - Repeating one character ("aaa") cycles through items starting with it.
 * - Otherwise the whole buffer is a prefix, searched from the current item.
 */
export function findTypeaheadMatch(labels: string[], current: number, search: string): number {
  if (!labels.length || !search) return -1;
  const s = search.toLowerCase();
  const repeated = [...s].every((c) => c === s[0]);
  const query = repeated ? s.slice(0, 1) : s;
  const start = repeated ? current + 1 : Math.max(current, 0);
  for (let n = 0; n < labels.length; n++) {
    const i = (start + n) % labels.length;
    if ((labels[i] ?? "").toLowerCase().startsWith(query)) return i;
  }
  return -1;
}

/** Accumulates typed characters; the buffer clears itself after `timeout` ms of silence. */
export function useTypeahead(timeout = 500) {
  const buffer = React.useRef("");
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  return React.useMemo(
    () => ({
      push(key: string) {
        buffer.current += key;
        clearTimeout(timer.current);
        timer.current = setTimeout(() => (buffer.current = ""), timeout);
        return buffer.current;
      },
      /** True while a search is in progress (so Space is part of the search, not "select"). */
      isTyping: () => buffer.current !== "",
    }),
    [timeout]
  );
}
