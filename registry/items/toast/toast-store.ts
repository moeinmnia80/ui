import type * as React from "react";

export type ToastVariant = "default" | "success" | "error" | "warning" | "info" | "loading";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  /** Reusing an id updates that toast instead of stacking a new one. */
  id?: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  variant?: ToastVariant;
  /** ms before it closes by itself. `Infinity` keeps it until dismissed. Pauses on hover/focus/hidden tab. */
  duration?: number;
  /** Show the close button. Default: true. */
  dismissible?: boolean;
  action?: ToastAction;
  onDismiss?: (id: string) => void;
}

export interface ToastRecord extends ToastOptions {
  id: string;
  variant: ToastVariant;
  /** false while the exit animation plays; the record is removed afterwards. */
  open: boolean;
  /** Bumped by update(): restarts the auto-close timer. */
  rev: number;
}

const MAX_RECORDS = 100;
const EMPTY: ToastRecord[] = [];

let records: ToastRecord[] = EMPTY;
let counter = 0;
const listeners = new Set<() => void>();

function commit(next: ToastRecord[]) {
  records = next;
  listeners.forEach((listener) => listener());
}

/**
 * Tiny external store (no provider needed): works from event handlers, route loaders, anywhere.
 * `getSnapshot` returns the same array until something changes, as useSyncExternalStore requires.
 */
export const toastStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  getSnapshot: () => records,
  getServerSnapshot: () => EMPTY,

  add(options: ToastOptions): string {
    const id = options.id ?? `toast-${++counter}`;
    const existing = records.find((t) => t.id === id);
    if (existing) {
      toastStore.update(id, { ...options, id });
      return id;
    }
    const record: ToastRecord = { ...options, id, variant: options.variant ?? "default", open: true, rev: 0 };
    commit([...records, record].slice(-MAX_RECORDS));
    return id;
  },

  update(id: string, patch: Partial<ToastOptions>) {
    commit(records.map((t) => (t.id === id ? { ...t, ...patch, id, open: true, rev: t.rev + 1 } : t)));
  },

  /** Start closing one toast (or all). The Toaster removes the record once its exit animation ends. */
  dismiss(id?: string) {
    const closing = records.filter((t) => t.open && (id === undefined || t.id === id));
    if (!closing.length) return;
    commit(records.map((t) => (closing.includes(t) ? { ...t, open: false } : t)));
    closing.forEach((t) => t.onDismiss?.(t.id));
  },

  remove(id: string) {
    if (records.some((t) => t.id === id)) commit(records.filter((t) => t.id !== id));
  },

  /** Drop everything immediately, no animation (tests, route changes). */
  clear() {
    if (records.length) commit(EMPTY);
  },
};
