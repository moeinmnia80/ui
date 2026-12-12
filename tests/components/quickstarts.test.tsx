import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { quickstarts } from "../../build/quickstarts";

// Every documented Quickstart must render with zero extra props and without React warnings.
describe.each(Object.entries(quickstarts))("quickstart: %s", (name, Quickstart) => {
  it("renders cleanly", () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const warns = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container } = render(<Quickstart />);
    expect(container.firstElementChild, `${name} rendered nothing`).not.toBeNull();
    expect(errors.mock.calls, `${name} logged console.error`).toEqual([]);
    expect(warns.mock.calls, `${name} logged console.warn`).toEqual([]);
  });
});

it("covers the 10 core items", () => {
  expect(Object.keys(quickstarts).sort()).toEqual(
    ["button", "checkbox", "dialog", "dropdown-menu", "input", "popover", "select", "tabs", "toast", "tooltip"]
  );
});
