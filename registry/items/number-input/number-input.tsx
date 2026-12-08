import * as React from "react";
import { useControllableState } from "./primitives/use-controllable-state";
import { Input, type InputProps } from "./input";
import { InputGroup, InputGroupAddon, InputGroupButton } from "./input-group";

/**
 * Parse what a person types, in any of: 12.5 · ۱۲٫۵ · ١٢٫٥ · 1,200.5 (comma = thousands separator).
 * Returns null for empty / not-a-number.
 */
export function parseNumber(text: string): number | null {
  const ascii = text
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0)) // Persian digits
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)) // Arabic-Indic digits
    .replace(/[٬,\s]/g, "")
    .replace(/٫/g, ".")
    .replace(/[−–]/g, "-");
  if (ascii === "" || ascii === "-" || ascii === ".") return null;
  const n = Number(ascii);
  return Number.isFinite(n) ? n : null;
}

const decimalsOf = (n: number) => (String(n).split(".")[1] ?? "").length;
const format = (n: number | null) => (n === null ? "" : String(n));

export interface NumberInputProps
  extends Omit<InputProps, "value" | "defaultValue" | "onChange" | "type" | "size" | "min" | "max" | "step"> {
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Fixed number of decimals (0 = integers only). Default: whatever the typed value / step needs. */
  precision?: number;
  hideSteppers?: boolean;
  incrementLabel?: string;
  decrementLabel?: string;
}

const Icon = ({ plus }: { plus: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d={plus ? "M12 5v14M5 12h14" : "M5 12h14"} />
  </svg>
);

/**
 * role=spinbutton text field. Arrow keys step (Shift/PageUp/PageDown = x10, Home/End = min/max),
 * the value commits on blur/Enter, is clamped and rounded to the step precision.
 */
export const NumberInput = React.forwardRef<HTMLInputElement, NumberInputProps>(function NumberInput(
  { value, defaultValue = null, onValueChange, min, max, step = 1, precision, hideSteppers = false, incrementLabel = "Increase", decrementLabel = "Decrease", onBlur, onKeyDown, disabled, readOnly, ...props },
  ref
) {
  const [num, setNum] = useControllableState<number | null>({ value, defaultValue, onChange: onValueChange });
  const [text, setText] = React.useState(format(num));

  // external changes (controlled value, form reset by parent) -> displayed text
  React.useEffect(() => setText(format(num)), [num]);

  // Rounding only removes float artefacts (0.1 + 0.2) or applies an explicit `precision`;
  // it never discards digits the person typed.
  const clamp = (n: number, decimals: number) => {
    let out = Number(n.toFixed(precision ?? decimals));
    if (min !== undefined) out = Math.max(min, out);
    if (max !== undefined) out = Math.min(max, out);
    return out;
  };
  const commit = (next: number | null, decimals = next === null ? 0 : decimalsOf(next)) => {
    const clamped = next === null ? null : clamp(next, decimals);
    setNum(clamped);
    setText(format(clamped));
  };
  const stepBy = (direction: 1 | -1, multiplier = 1) => {
    const base = parseNumber(text) ?? 0;
    commit(base + direction * step * multiplier, Math.max(decimalsOf(step), decimalsOf(base)));
  };

  const parsed = parseNumber(text);
  const atMin = min !== undefined && parsed !== null && parsed <= min;
  const atMax = max !== undefined && parsed !== null && parsed >= max;
  const inactive = disabled || readOnly;

  return (
    <InputGroup>
      {!hideSteppers && (
        <InputGroupAddon>
          <InputGroupButton
            tabIndex={-1}
            aria-label={decrementLabel}
            disabled={inactive || atMin}
            onMouseDown={(e) => e.preventDefault() /* keep focus in the input */}
            onClick={() => stepBy(-1)}
          >
            <Icon plus={false} />
          </InputGroupButton>
        </InputGroupAddon>
      )}
      <Input
        ref={ref}
        type="text"
        inputMode="decimal"
        role="spinbutton"
        autoComplete="off"
        aria-valuenow={num ?? undefined}
        aria-valuemin={min}
        aria-valuemax={max}
        disabled={disabled}
        readOnly={readOnly}
        {...props}
        value={text}
        style={{ textAlign: "center", ...props.style }}
        onChange={(event) => setText(event.currentTarget.value)}
        onBlur={(event) => {
          onBlur?.(event);
          commit(parseNumber(text));
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || inactive) return;
          const bump = (direction: 1 | -1, multiplier = 1) => {
            event.preventDefault();
            stepBy(direction, multiplier);
          };
          switch (event.key) {
            case "ArrowUp": return bump(1, event.shiftKey ? 10 : 1);
            case "ArrowDown": return bump(-1, event.shiftKey ? 10 : 1);
            case "PageUp": return bump(1, 10);
            case "PageDown": return bump(-1, 10);
            case "Home": if (min !== undefined) { event.preventDefault(); commit(min); } return;
            case "End": if (max !== undefined) { event.preventDefault(); commit(max); } return;
            case "Enter": return commit(parseNumber(text));
          }
        }}
      />
      {!hideSteppers && (
        <InputGroupAddon>
          <InputGroupButton
            tabIndex={-1}
            aria-label={incrementLabel}
            disabled={inactive || atMax}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => stepBy(1)}
          >
            <Icon plus />
          </InputGroupButton>
        </InputGroupAddon>
      )}
    </InputGroup>
  );
});
