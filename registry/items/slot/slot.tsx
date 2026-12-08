import * as React from "react";
import { useComposedRefs } from "./compose-refs";

type AnyProps = Record<string, unknown>;

const isReact19 = parseInt(React.version, 10) >= 19;

/** Child props win, except: handlers are chained, className is joined, style is merged. */
function mergeProps(slotProps: AnyProps, childProps: AnyProps): AnyProps {
  const merged: AnyProps = { ...slotProps, ...childProps };

  for (const key of Object.keys(slotProps)) {
    const slotVal = slotProps[key];
    const childVal = childProps[key];
    if (/^on[A-Z]/.test(key) && typeof slotVal === "function" && typeof childVal === "function") {
      merged[key] = (...args: unknown[]) => {
        (childVal as (...a: unknown[]) => void)(...args);
        (slotVal as (...a: unknown[]) => void)(...args);
      };
    }
  }
  if (slotProps.className || childProps.className) {
    merged.className = [slotProps.className, childProps.className].filter(Boolean).join(" ");
  }
  if (slotProps.style || childProps.style) {
    merged.style = { ...(slotProps.style as object), ...(childProps.style as object) };
  }
  return merged;
}

/**
 * Renders its single child element with the Slot's props merged in.
 * This powers the `asChild` pattern: <Button asChild><a href="/x" /></Button>
 */
export const Slot = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(
  function Slot({ children, ...slotProps }, forwardedRef) {
    const child = React.isValidElement(children) ? (children as React.ReactElement<AnyProps>) : null;
    const childRef = child
      ? isReact19
        ? (child.props.ref as React.Ref<HTMLElement> | undefined)
        : (child as unknown as { ref?: React.Ref<HTMLElement> }).ref
      : undefined;
    const ref = useComposedRefs(forwardedRef, childRef);

    if (!child) return null;
    return React.cloneElement(child, { ...mergeProps(slotProps as AnyProps, child.props), ref } as AnyProps);
  }
);
