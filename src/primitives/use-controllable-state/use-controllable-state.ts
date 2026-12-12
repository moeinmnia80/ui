import * as React from "react";

interface Options<T> {
  /** Controlled value. `undefined` means "uncontrolled". */
  value: T | undefined;
  defaultValue: T;
  onChange?: (value: T) => void;
}

/**
 * Controlled / uncontrolled state in one hook.
 * - Controlled: the parent owns the value; we only report change *requests*.
 * - Uncontrolled: we own the value and report changes.
 * `setValue` has a stable identity.
 */
export function useControllableState<T>({ value, defaultValue, onChange }: Options<T>) {
  const [inner, setInner] = React.useState<T>(defaultValue);
  const isControlled = value !== undefined;
  const current = isControlled ? value : inner;

  const latest = React.useRef({ current, isControlled, onChange });
  latest.current = { current, isControlled, onChange };

  const setValue = React.useCallback((next: T | ((prev: T) => T)) => {
    const { current, isControlled, onChange } = latest.current;
    const resolved = typeof next === "function" ? (next as (p: T) => T)(current) : next;
    if (Object.is(resolved, current)) return;
    if (!isControlled) setInner(resolved);
    onChange?.(resolved);
  }, []);

  return [current, setValue] as const;
}
