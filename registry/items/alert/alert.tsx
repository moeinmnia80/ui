import * as React from "react";

export type AlertVariant = "default" | "info" | "success" | "warning" | "destructive";

export interface AlertProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "role"> {
  variant?: AlertVariant;
  /**
   * Whether assistive tech should announce the alert:
   * - "off" (default): static message, read in page order (no live region, no surprise on page load)
   * - "polite": role=status, announced when it appears
   * - "assertive": role=alert, interrupts: only for errors that need immediate attention
   */
  live?: "off" | "polite" | "assertive";
  /** Custom icon, or `false` for none. Defaults to a built-in icon per variant. */
  icon?: React.ReactNode | false;
  /** Shows a dismiss button that calls this. */
  onDismiss?: () => void;
  /** Accessible name of the dismiss button (translate it!). */
  dismissLabel?: string;
}

const paths: Record<AlertVariant, string> = {
  default: "M12 8h.01M11 12h1v4h1M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
  info: "M12 8h.01M11 12h1v4h1M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
  success: "M8 12.5l3 3 5-6M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
  warning: "M12 9v4M12 17h.01M10.3 4.2 2.8 17.5A2 2 0 0 0 4.5 20.5h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z",
  destructive: "M12 8v5M12 16h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
};

const DefaultIcon = ({ variant }: { variant: AlertVariant }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[variant]} />
  </svg>
);

export const Alert = React.forwardRef<HTMLDivElement, AlertProps>(function Alert(
  { variant = "default", live = "off", icon, onDismiss, dismissLabel = "Dismiss", children, ...props },
  ref
) {
  const role = live === "assertive" ? "alert" : live === "polite" ? "status" : undefined;
  return (
    <div ref={ref} role={role} data-ui="alert" data-variant={variant} {...props}>
      {icon !== false && (
        <span data-ui="alert-icon" aria-hidden="true">
          {icon ?? <DefaultIcon variant={variant} />}
        </span>
      )}
      <div data-ui="alert-body">{children}</div>
      {onDismiss && (
        <button type="button" data-ui="alert-dismiss" aria-label={dismissLabel} onClick={onDismiss}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      )}
    </div>
  );
});

export const AlertTitle = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(function AlertTitle(props, ref) {
  return <div ref={ref} data-ui="alert-title" {...props} />;
});

export const AlertDescription = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(function AlertDescription(props, ref) {
  return <div ref={ref} data-ui="alert-description" {...props} />;
});
