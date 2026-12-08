import * as React from "react";

export interface ProgressProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "role"> {
  /** Current value; `null` (or omitted) = indeterminate. */
  value?: number | null;
  max?: number;
  size?: "sm" | "md" | "lg";
  /** Text alternative announced instead of the raw number, e.g. (v, max) => `${v} of ${max} files`. */
  getValueLabel?: (value: number, max: number) => string;
}

/** role=progressbar. It needs a name: pass aria-label or aria-labelledby. */
export const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(function Progress(
  { value = null, max = 100, size = "md", getValueLabel, style, ...props },
  ref
) {
  const determinate = value !== null && Number.isFinite(value);
  const clamped = determinate ? Math.min(max, Math.max(0, value)) : 0;
  const pct = max > 0 ? (clamped / max) * 100 : 0;

  return (
    <div
      ref={ref}
      role="progressbar"
      data-ui="progress"
      data-size={size}
      data-state={!determinate ? "indeterminate" : clamped >= max ? "complete" : "loading"}
      aria-valuemin={0}
      aria-valuemax={max}
      // omitted while indeterminate, as the ARIA spec requires
      aria-valuenow={determinate ? clamped : undefined}
      aria-valuetext={determinate && getValueLabel ? getValueLabel(clamped, max) : undefined}
      style={{ ["--_pct" as string]: `${pct}%`, ...style }}
      {...props}
    >
      <div data-ui="progress-bar" />
    </div>
  );
});
