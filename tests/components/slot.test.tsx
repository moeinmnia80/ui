import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render } from "@testing-library/react";
import { Slot } from "../../build/playground/components/ui/primitives/slot";

describe("Slot", () => {
  it("merges className and style, child props win otherwise", () => {
    const { getByTestId } = render(
      <Slot className="from-slot" style={{ color: "red", margin: 1 }} title="slot">
        <a data-testid="a" className="from-child" style={{ color: "blue" }} title="child" />
      </Slot>
    );
    const a = getByTestId("a");
    expect(a.className).toBe("from-slot from-child");
    expect(a.style.color).toBe("blue");
    expect(a.style.margin).toBe("1px");
    expect(a.getAttribute("title")).toBe("child");
  });

  it("chains handlers: child first, then slot", () => {
    const calls: string[] = [];
    const { getByTestId } = render(
      <Slot onClick={() => calls.push("slot")}>
        <button data-testid="b" onClick={() => calls.push("child")} />
      </Slot>
    );
    fireEvent.click(getByTestId("b"));
    expect(calls).toEqual(["child", "slot"]);
  });

  it("forwards both the Slot ref and the child's own ref", () => {
    const outer = React.createRef<HTMLElement>();
    const inner = vi.fn();
    const { getByTestId } = render(
      <Slot ref={outer}>
        <span data-testid="s" ref={inner} />
      </Slot>
    );
    expect(outer.current).toBe(getByTestId("s"));
    expect(inner).toHaveBeenCalledWith(getByTestId("s"));
  });

  it("keeps a stable ref across re-renders (no detach/attach churn)", () => {
    const refFn = vi.fn();
    const ui = (n: number) => (
      <Slot ref={refFn}>
        <span>{n}</span>
      </Slot>
    );
    const { rerender } = render(ui(1));
    rerender(ui(2));
    rerender(ui(3));
    expect(refFn).toHaveBeenCalledTimes(1);
  });
});
