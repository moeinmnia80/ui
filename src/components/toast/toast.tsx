import * as React from "react";
import { Spinner } from "./spinner";
import { usePresence } from "./primitives/use-presence";
import { toastStore, type ToastOptions, type ToastRecord, type ToastVariant } from "./toast-store";

export type { ToastOptions, ToastVariant } from "./toast-store";

/* ------------------------------------------------------------------ imperative API */

type Content = React.ReactNode | ToastOptions;
const isOptions = (value: Content): value is ToastOptions =>
  typeof value === "object" && value !== null && !Array.isArray(value) && !React.isValidElement(value);

function create(variant: ToastVariant, content: Content, options?: ToastOptions) {
  return toastStore.add(isOptions(content) ? { variant, ...content } : { variant, title: content, ...options });
}

/**
 *   toast("Saved")                                   toast.error("Could not save", { description: "Retry" })
 *   toast({ title, description, action })            toast.promise(save(), { loading, success, error })
 * Needs one <Toaster /> somewhere in your app. No provider.
 */
export const toast = Object.assign((content: Content, options?: ToastOptions) => create("default", content, options), {
  success: (content: Content, options?: ToastOptions) => create("success", content, options),
  error: (content: Content, options?: ToastOptions) => create("error", content, options),
  warning: (content: Content, options?: ToastOptions) => create("warning", content, options),
  info: (content: Content, options?: ToastOptions) => create("info", content, options),
  /** Persistent until updated or dismissed. */
  loading: (content: Content, options?: ToastOptions) =>
    toastStore.add(
      isOptions(content)
        ? { variant: "loading", duration: Infinity, ...content }
        : { variant: "loading", duration: Infinity, title: content, ...options }
    ),
  update: toastStore.update,
  dismiss: toastStore.dismiss,

  /** One toast that follows a promise: loading -> success | error. Returns the original promise. */
  promise<T>(
    promise: Promise<T>,
    messages: {
      loading: React.ReactNode;
      success: React.ReactNode | ((value: T) => React.ReactNode);
      error: React.ReactNode | ((error: unknown) => React.ReactNode);
    }
  ): Promise<T> {
    const id = toastStore.add({ variant: "loading", title: messages.loading, duration: Infinity });
    const resolve = <A,>(m: React.ReactNode | ((a: A) => React.ReactNode), a: A) => (typeof m === "function" ? (m as (a: A) => React.ReactNode)(a) : m);
    promise.then(
      (value) => toastStore.update(id, { variant: "success", title: resolve(messages.success, value), duration: undefined }),
      (error) => toastStore.update(id, { variant: "error", title: resolve(messages.error, error), duration: undefined })
    );
    return promise;
  },
});

/* ------------------------------------------------------------------ Toaster */

export type ToastPosition = "top-start" | "top-center" | "top-end" | "bottom-start" | "bottom-center" | "bottom-end";

export interface ToasterProps extends React.HTMLAttributes<HTMLElement> {
  /** start/end are logical: they flip in RTL. Default: "bottom-end". */
  position?: ToastPosition;
  /** Older toasts are dismissed beyond this many. Default: 3. */
  visibleToasts?: number;
  /** Default auto-close delay (ms). Errors stay longer, loading stays until updated. Default: 5000. */
  duration?: number;
  /** Accessible name of the notification region (translate it!). */
  label?: string;
  /** Accessible name of each close button (translate it!). */
  closeLabel?: string;
  /** Keyboard shortcut that moves focus into the notifications, e.g. "Alt+KeyT". `false` disables. */
  hotkey?: string | false;
}

const ERROR_DURATION = 8000;

function matchesHotkey(event: KeyboardEvent, hotkey: string) {
  const parts = hotkey.split("+");
  const code = parts[parts.length - 1];
  const mods = parts.slice(0, -1).map((m) => m.toLowerCase());
  return (
    event.code === code &&
    event.altKey === mods.includes("alt") &&
    event.ctrlKey === mods.includes("ctrl") &&
    event.shiftKey === mods.includes("shift") &&
    event.metaKey === mods.includes("meta")
  );
}

export function Toaster({
  position = "bottom-end", visibleToasts = 3, duration = 5000, label = "Notifications", closeLabel = "Close", hotkey = "Alt+KeyT", onPointerEnter, onPointerLeave, onFocus, onBlur, ...props
}: ToasterProps) {
  const records = React.useSyncExternalStore(toastStore.subscribe, toastStore.getSnapshot, toastStore.getServerSnapshot);
  const ref = React.useRef<HTMLElement>(null);
  const returnFocusTo = React.useRef<HTMLElement | null>(null);
  const [hovering, setHovering] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const [hidden, setHidden] = React.useState(false);
  const paused = hovering || focused || hidden;

  // Time must not run out while the tab is not visible.
  React.useEffect(() => {
    const sync = () => setHidden(document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  // Top layer (above dialogs, no z-index wars). Re-raised whenever a toast arrives so it stays on top of newer popovers.
  const open = records.filter((t) => t.open);
  const newest = open[open.length - 1]?.id;
  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof el.showPopover !== "function") return;
    try { el.hidePopover(); } catch { /* not showing */ }
    try { el.showPopover(); } catch { /* unsupported state */ }
  }, [newest]);
  React.useEffect(() => () => {
    try { ref.current?.hidePopover(); } catch { /* already hidden */ }
  }, []);

  // Keep at most `visibleToasts`: the oldest make room for newer ones (a new error must never wait in a queue).
  React.useEffect(() => {
    open.slice(0, Math.max(0, open.length - visibleToasts)).forEach((t) => toastStore.dismiss(t.id));
  }, [open.length, visibleToasts]); // eslint-disable-line react-hooks/exhaustive-deps

  React.useEffect(() => {
    if (hotkey === false) return;
    const onKey = (event: KeyboardEvent) => {
      const el = ref.current;
      if (!el || !matchesHotkey(event, hotkey)) return;
      event.preventDefault();
      returnFocusTo.current = document.activeElement as HTMLElement | null;
      (el.querySelector<HTMLElement>("button, a[href]") ?? el).focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [hotkey]);

  // DOM order = visual order: newest next to the screen edge.
  const ordered = position.startsWith("top") ? [...records].reverse() : records;

  return (
    <section
      ref={ref}
      aria-label={label}
      aria-live="polite" // persistent live region: toasts inserted into it are announced politely
      aria-relevant="additions"
      tabIndex={-1}
      data-ui="toaster"
      data-position={position}
      {...({ popover: "manual" } as object)}
      {...props}
      onPointerEnter={(e) => { onPointerEnter?.(e); setHovering(true); }}
      onPointerLeave={(e) => { onPointerLeave?.(e); setHovering(false); }}
      onFocus={(e) => { onFocus?.(e); setFocused(true); }}
      onBlur={(e) => {
        onBlur?.(e);
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
    >
      {ordered.map((t) => (
        <ToastItem
          key={t.id}
          record={t}
          paused={paused}
          defaultDuration={duration}
          closeLabel={closeLabel}
          onEscape={() => {
            toastStore.dismiss(t.id);
            returnFocusTo.current?.focus();
          }}
        />
      ))}
    </section>
  );
}

/* ------------------------------------------------------------------ one toast */

const iconPath: Record<Exclude<ToastVariant, "default" | "loading">, string> = {
  success: "M8 12.5l3 3 5-6M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
  error: "M12 8v5M12 16h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
  warning: "M12 9v4M12 17h.01M10.3 4.2 2.8 17.5A2 2 0 0 0 4.5 20.5h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z",
  info: "M12 8h.01M11 12h1v4h1M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
};

function ToastIcon({ variant }: { variant: ToastVariant }) {
  if (variant === "default") return null;
  return (
    <span data-ui="toast-icon" aria-hidden="true">
      {variant === "loading" ? (
        <Spinner decorative size="sm" />
      ) : (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d={iconPath[variant]} />
        </svg>
      )}
    </span>
  );
}

interface ToastItemProps {
  record: ToastRecord;
  paused: boolean;
  defaultDuration: number;
  closeLabel: string;
  onEscape: () => void;
}

function ToastItem({ record: t, paused, defaultDuration, closeLabel, onEscape }: ToastItemProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const mounted = usePresence(t.open, ref);
  const duration = t.duration ?? (t.variant === "error" ? ERROR_DURATION : t.variant === "loading" ? Infinity : defaultDuration);

  // Remove the record once the exit animation has finished.
  React.useEffect(() => {
    if (!mounted) toastStore.remove(t.id);
  }, [mounted, t.id]);

  // Auto-close with pause/resume: the time already spent is subtracted when the timer is cleared.
  const remaining = React.useRef(duration);
  const startedAt = React.useRef(0);
  React.useEffect(() => {
    remaining.current = duration; // new content (update) or new duration -> restart the clock
  }, [duration, t.rev]);
  React.useEffect(() => {
    if (!t.open || paused || !Number.isFinite(remaining.current)) return;
    startedAt.current = Date.now();
    const id = setTimeout(() => toastStore.dismiss(t.id), remaining.current);
    return () => {
      clearTimeout(id);
      remaining.current -= Date.now() - startedAt.current;
    };
  }, [t.open, t.id, t.rev, paused, duration]);

  const assertive = t.variant === "error";

  return (
    <div
      ref={ref}
      role={assertive ? "alert" : undefined} // errors interrupt; everything else rides the polite region
      data-ui="toast"
      data-variant={t.variant}
      data-state={t.open ? "open" : "closed"}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onEscape();
        }
      }}
    >
      <ToastIcon variant={t.variant} />
      <div data-ui="toast-body">
        {t.title !== undefined && <div data-ui="toast-title">{t.title}</div>}
        {t.description !== undefined && <div data-ui="toast-description">{t.description}</div>}
      </div>
      {t.action && (
        <button
          type="button"
          data-ui="toast-action"
          onClick={() => {
            t.action?.onClick();
            toastStore.dismiss(t.id);
          }}
        >
          {t.action.label}
        </button>
      )}
      {t.dismissible !== false && (
        <button type="button" data-ui="toast-close" aria-label={closeLabel} onClick={() => toastStore.dismiss(t.id)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      )}
    </div>
  );
}
