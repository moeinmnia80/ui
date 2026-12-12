import * as React from "react";
import { createContext } from "./primitives/create-context";
import { useComposedRefs } from "./primitives/compose-refs";
import { useControllableState } from "./primitives/use-controllable-state";
import { usePresence } from "./primitives/use-presence";
import { Slot } from "./primitives/slot";

/**
 * Dialog — built on the native <dialog> element + showModal():
 * the browser provides the focus trap, inert background, top-layer rendering (no portal),
 * Escape handling and focus restore. We add state, ARIA wiring and exit animation.
 */

interface DialogContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  contentId: string;
  titleId: string;
  descriptionId: string;
  hasTitle: boolean;
  hasDescription: boolean;
  setHasTitle: (value: boolean) => void;
  setHasDescription: (value: boolean) => void;
  /** Set by the dialog's `command` listener: did the browser really run the last invoker command? */
  commandSeen: React.MutableRefObject<boolean>;
}

const [DialogProvider, useDialog] = createContext<DialogContextValue>("Dialog");

/** Invoker Commands (`command` / `commandfor`): Baseline since Dec 2025. Opens/closes the dialog with no JS needed. */
const supportsInvokers = () => typeof HTMLButtonElement !== "undefined" && "commandForElement" in HTMLButtonElement.prototype;
const viaInvoker = (element: EventTarget | null) => supportsInvokers() && element instanceof HTMLButtonElement;

export interface DialogProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
}

export function Dialog({ open, defaultOpen = false, onOpenChange, children }: DialogProps) {
  const [isOpen, setOpen] = useControllableState({ value: open, defaultValue: defaultOpen, onChange: onOpenChange });
  const id = React.useId();
  const [hasTitle, setHasTitle] = React.useState(false);
  const [hasDescription, setHasDescription] = React.useState(false);
  const commandSeen = React.useRef(false);

  const value = React.useMemo<DialogContextValue>(
    () => ({
      open: isOpen,
      setOpen,
      contentId: `${id}-content`,
      titleId: `${id}-title`,
      descriptionId: `${id}-description`,
      hasTitle,
      hasDescription,
      setHasTitle,
      setHasDescription,
      commandSeen,
    }),
    [isOpen, setOpen, id, hasTitle, hasDescription]
  );

  return <DialogProvider value={value}>{children}</DialogProvider>;
}

/* ------------------------------------------------------------------ Trigger / Close */

interface ButtonLikeProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

export const DialogTrigger = React.forwardRef<HTMLButtonElement, ButtonLikeProps>(function DialogTrigger(
  { asChild, onClick, ...props },
  ref
) {
  const ctx = useDialog("DialogTrigger");
  const Comp: React.ElementType = asChild ? Slot : "button";
  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : "button"}
      aria-haspopup="dialog"
      aria-expanded={ctx.open}
      aria-controls={ctx.contentId}
      data-state={ctx.open ? "open" : "closed"}
      // declarative: works before React hydrates; the dialog's own `command` listener keeps state in sync
      {...({ command: "show-modal", commandfor: ctx.contentId } as object)}
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        // with invokers the browser opens it (and we hear about it via the `command` event): no second path
        if (!event.defaultPrevented && !viaInvoker(event.currentTarget)) ctx.setOpen(true);
      }}
      {...props}
    />
  );
});

export const DialogClose = React.forwardRef<HTMLButtonElement, ButtonLikeProps>(function DialogClose(
  { asChild, onClick, ...props },
  ref
) {
  const ctx = useDialog("DialogClose");
  const Comp: React.ElementType = asChild ? Slot : "button";
  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : "button"}
      {...({ command: "request-close", commandfor: ctx.contentId } as object)}
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (!viaInvoker(event.currentTarget)) return ctx.setOpen(false);
        // `commandForElement` (Chrome 135) shipped before the `request-close` command (Chrome 139): if no `command`
        // event reached the dialog, this browser ignored it, so close through state ourselves.
        ctx.commandSeen.current = false;
        setTimeout(() => { if (!ctx.commandSeen.current) ctx.setOpen(false); }, 0);
      }}
      {...props}
    />
  );
});

/* ------------------------------------------------------------------ Content */

export interface DialogContentProps extends React.DialogHTMLAttributes<HTMLDialogElement> {
  /** Use "alertdialog" for confirmations that need an explicit answer. */
  role?: "dialog" | "alertdialog";
  /** Render the built-in corner close button. Default: true. */
  showClose?: boolean;
  /** Accessible label of the built-in close button (translate it!). Default: "Close". */
  closeLabel?: string;
  /** Close when the backdrop is clicked. Default: true. */
  dismissOnBackdrop?: boolean;
}

const devMode = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env?.NODE_ENV === "development";

export const DialogContent = React.forwardRef<HTMLDialogElement, DialogContentProps>(function DialogContent(
  { children, showClose = true, closeLabel = "Close", dismissOnBackdrop = true, onPointerDown, onClick, onCancel, onClose, ...props },
  forwardedRef
) {
  const ctx = useDialog("DialogContent");
  const innerRef = React.useRef<HTMLDialogElement>(null);
  const ref = useComposedRefs(forwardedRef, innerRef);
  const mounted = usePresence(ctx.open, innerRef);
  const pressStartedOnBackdrop = React.useRef(false);
  const firstSync = React.useRef(true);

  // `closedby` gives native light dismiss. Without it (older browsers) we fall back to pointer handling below.
  const [nativeDismiss, setNativeDismiss] = React.useState(true);
  React.useEffect(() => {
    if (!("closedBy" in HTMLDialogElement.prototype)) setNativeDismiss(false);
  }, []);

  // State -> native dialog. (Closing immediately lets CSS `allow-discrete` run the exit animation.)
  React.useEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    // A trigger clicked before hydration already opened it natively: adopt that instead of closing it.
    if (firstSync.current) {
      firstSync.current = false;
      if (el.open && !ctx.open) return ctx.setOpen(true);
    }
    if (ctx.open && !el.open) el.showModal();
    else if (!ctx.open && el.open) el.close();
  }, [ctx.open, ctx.setOpen]);

  // Route `show-modal` through state, so a controlled dialog can refuse to open.
  React.useEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    const onCommand = (event: Event) => {
      const command = (event as Event & { command?: string }).command;
      if (command === "show-modal" || command === "request-close") {
        event.preventDefault();
        ctx.commandSeen.current = true;
        ctx.setOpen(command === "show-modal");
      }
    };
    el.addEventListener("command", onCommand);
    return () => el.removeEventListener("command", onCommand);
  }, [ctx.setOpen, ctx.commandSeen]);

  // Dev-only a11y check: a dialog needs an accessible name.
  React.useEffect(() => {
    if (!devMode || !ctx.open) return;
    const id = setTimeout(() => {
      const el = innerRef.current;
      if (el && !el.getAttribute("aria-labelledby") && !el.getAttribute("aria-label")) {
        console.warn("[@moeinmnia/ui] <DialogContent> has no accessible name. Add <DialogTitle> or aria-label.");
      }
    }, 0);
    return () => clearTimeout(id);
  }, [ctx.open]);

  return (
    <dialog
      ref={ref}
      data-ui="dialog"
      data-state={ctx.open ? "open" : "closed"}
      aria-labelledby={ctx.hasTitle ? ctx.titleId : undefined}
      aria-describedby={ctx.hasDescription ? ctx.descriptionId : undefined}
      {...({ closedby: dismissOnBackdrop ? "any" : "closerequest" } as object)}
      onCancel={(event) => {
        onCancel?.(event);
        // Escape: let state decide (works for controlled dialogs that refuse to close).
        event.preventDefault();
        ctx.setOpen(false);
      }}
      onClose={(event) => {
        onClose?.(event);
        // Closed natively (e.g. 2nd Escape press, <form method="dialog">): sync state.
        if (ctx.open) ctx.setOpen(false);
      }}
      // Only a press that STARTS and ENDS on the backdrop dismisses (drag-select out of an input won't).
      onPointerDown={(event) => {
        onPointerDown?.(event);
        pressStartedOnBackdrop.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        onClick?.(event);
        const onBackdrop = pressStartedOnBackdrop.current && event.target === event.currentTarget;
        pressStartedOnBackdrop.current = false;
        if (!nativeDismiss && dismissOnBackdrop && onBackdrop) ctx.setOpen(false);
      }}
      {...props}
      id={ctx.contentId} // managed: aria-controls and commandfor point here, so a user `id` must not replace it
    >
      {mounted && (
        <div data-ui="dialog-body">
          {children}
          {showClose && (
            <button type="button" data-ui="dialog-x" aria-label={closeLabel} onClick={() => ctx.setOpen(false)}>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          )}
        </div>
      )}
    </dialog>
  );
});

/* ------------------------------------------------------------------ Layout + text parts */

export const DialogHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  function DialogHeader(props, ref) {
    return <div ref={ref} data-ui="dialog-header" {...props} />;
  }
);

export const DialogFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  function DialogFooter(props, ref) {
    return <div ref={ref} data-ui="dialog-footer" {...props} />;
  }
);

export const DialogTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  function DialogTitle(props, ref) {
    const { titleId, setHasTitle } = useDialog("DialogTitle");
    React.useEffect(() => {
      setHasTitle(true);
      return () => setHasTitle(false);
    }, [setHasTitle]);
    return <h2 ref={ref} data-ui="dialog-title" {...props} id={titleId} />;
  }
);

export const DialogDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  function DialogDescription(props, ref) {
    const { descriptionId, setHasDescription } = useDialog("DialogDescription");
    React.useEffect(() => {
      setHasDescription(true);
      return () => setHasDescription(false);
    }, [setHasDescription]);
    return <p ref={ref} data-ui="dialog-description" {...props} id={descriptionId} />;
  }
);
