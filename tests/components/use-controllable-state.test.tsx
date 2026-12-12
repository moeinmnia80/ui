import { describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useControllableState } from "../../build/playground/components/ui/primitives/use-controllable-state";

describe("useControllableState", () => {
  it("uncontrolled: owns the value and reports changes", () => {
    const onChange = vi.fn();
    const { result } = renderHook(() => useControllableState({ value: undefined, defaultValue: false, onChange }));
    act(() => result.current[1](true));
    expect(result.current[0]).toBe(true);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("controlled: only requests changes, value follows the prop", () => {
    const onChange = vi.fn();
    const { result, rerender } = renderHook(({ v }) => useControllableState({ value: v, defaultValue: false, onChange }), {
      initialProps: { v: false },
    });
    act(() => result.current[1](true));
    expect(onChange).toHaveBeenCalledWith(true);
    expect(result.current[0]).toBe(false);
    rerender({ v: true });
    expect(result.current[0]).toBe(true);
  });

  it("skips no-op updates and keeps a stable setter", () => {
    const onChange = vi.fn();
    const { result, rerender } = renderHook(() => useControllableState({ value: undefined, defaultValue: 1, onChange }));
    const setter = result.current[1];
    act(() => setter(1));
    expect(onChange).not.toHaveBeenCalled();
    act(() => setter((n) => n + 1));
    rerender();
    expect(result.current[1]).toBe(setter);
    expect(result.current[0]).toBe(2);
  });
});
