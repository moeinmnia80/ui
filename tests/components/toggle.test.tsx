import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { Toggle } from "../../build/playground/components/ui/toggle";

describe("Toggle", () => {
  it("uncontrolled: flips aria-pressed and data-state, reports changes", () => {
    const onPressedChange = vi.fn();
    render(<Toggle onPressedChange={onPressedChange}>Bold</Toggle>);
    const t = screen.getByRole("button", { name: "Bold" });
    expect(t.getAttribute("aria-pressed")).toBe("false");
    expect(t.dataset.state).toBe("off");
    fireEvent.click(t);
    expect(t.getAttribute("aria-pressed")).toBe("true");
    expect(t.dataset.state).toBe("on");
    expect(onPressedChange).toHaveBeenCalledWith(true);
  });

  it("controlled: follows the prop, only requests changes", () => {
    const onPressedChange = vi.fn();
    const { rerender } = render(<Toggle pressed={false} onPressedChange={onPressedChange}>B</Toggle>);
    fireEvent.click(screen.getByRole("button"));
    expect(onPressedChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole("button").getAttribute("aria-pressed")).toBe("false");
    rerender(<Toggle pressed onPressedChange={onPressedChange}>B</Toggle>);
    expect(screen.getByRole("button").getAttribute("aria-pressed")).toBe("true");
  });

  it("disabled does not toggle; type defaults to button", () => {
    render(<Toggle disabled>B</Toggle>);
    const t = screen.getByRole("button");
    fireEvent.click(t);
    expect(t.getAttribute("aria-pressed")).toBe("false");
    expect(t.getAttribute("type")).toBe("button");
  });
});
