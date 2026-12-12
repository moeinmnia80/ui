import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ScrollArea } from "../../build/playground/components/ui/scroll-area";
import { AspectRatio } from "../../build/playground/components/ui/aspect-ratio";
import { Stepper, StepperItem } from "../../build/playground/components/ui/stepper";

describe("ScrollArea", () => {
  it("is keyboard-reachable by default so people can scroll it with the keyboard", () => {
    render(<ScrollArea data-testid="s">x</ScrollArea>);
    expect(screen.getByTestId("s").tabIndex).toBe(0);
  });
  it("focusable={false} removes the tab stop", () => {
    render(<ScrollArea data-testid="s" focusable={false}>x</ScrollArea>);
    expect(screen.getByTestId("s").hasAttribute("tabindex")).toBe(false);
  });
  it("a label makes it a named region; without one it is not a landmark", () => {
    const { rerender } = render(<ScrollArea data-testid="s" label="Changelog">x</ScrollArea>);
    expect(screen.getByRole("region", { name: "Changelog" })).toBeTruthy();
    rerender(<ScrollArea data-testid="s">x</ScrollArea>);
    expect(screen.queryByRole("region")).toBeNull();
  });
  it("orientation and fade are data attributes (CSS does the work); both axes never fade", () => {
    const { rerender } = render(<ScrollArea data-testid="s" orientation="horizontal" fade>x</ScrollArea>);
    expect(screen.getByTestId("s").dataset.orientation).toBe("horizontal");
    expect(screen.getByTestId("s").hasAttribute("data-fade")).toBe(true);
    rerender(<ScrollArea data-testid="s" orientation="both" fade>x</ScrollArea>);
    expect(screen.getByTestId("s").hasAttribute("data-fade")).toBe(false);
  });
});

describe("AspectRatio", () => {
  it("sets the native aspect-ratio (16/9 by default) and merges user styles", () => {
    const { rerender } = render(<AspectRatio data-testid="a" style={{ maxWidth: 300 }}>x</AspectRatio>);
    expect(screen.getByTestId("a").style.aspectRatio).toBe(String(16 / 9));
    expect(screen.getByTestId("a").style.maxWidth).toBe("300px");
    rerender(<AspectRatio data-testid="a" ratio={1} fit="contain">x</AspectRatio>);
    expect(screen.getByTestId("a").style.aspectRatio).toBe("1");
    expect(screen.getByTestId("a").dataset.fit).toBe("contain");
  });
});

describe("Stepper", () => {
  const Steps = (props: Partial<React.ComponentProps<typeof Stepper>> = {}) => (
    <Stepper current={2} aria-label="Checkout" {...props}>
      <StepperItem step={1} title="Account" description="Your details" />
      <StepperItem step={2} title="Shipping" />
      <StepperItem step={3} title="Payment" />
    </Stepper>
  );

  it("is a real ordered list of steps", () => {
    render(<Steps />);
    expect(screen.getByRole("list", { name: "Checkout" }).tagName).toBe("OL");
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("derives complete / current / upcoming and marks only the current step with aria-current", () => {
    render(<Steps />);
    const items = screen.getAllByRole("listitem");
    expect(items.map((i) => i.dataset.status)).toEqual(["complete", "current", "upcoming"]);
    expect(items.map((i) => i.getAttribute("aria-current"))).toEqual([null, "step", null]);
  });

  it("every step has screen-reader status text, and it is translatable", () => {
    const { rerender } = render(<Steps />);
    expect(screen.getByText(", completed")).toBeTruthy();
    expect(screen.getByText(", current step")).toBeTruthy();
    expect(screen.getByText(", not started")).toBeTruthy();
    rerender(<Steps labels={{ completed: "انجام شد", current: "مرحلهٔ جاری", upcoming: "شروع نشده" }} />);
    expect(screen.getByText(", انجام شد")).toBeTruthy();
  });

  it("markers are decorative: a check for complete steps, the number otherwise", () => {
    render(<Steps />);
    const markers = Array.from(document.querySelectorAll("[data-ui=stepper-marker]"));
    markers.forEach((m) => expect(m.getAttribute("aria-hidden")).toBe("true"));
    expect(markers[0]!.querySelector("svg")).toBeTruthy();
    expect(markers[1]!.textContent).toBe("2");
    expect(markers[2]!.textContent).toBe("3");
  });

  it("no buttons unless onStepClick is given; then only COMPLETED steps are buttons", () => {
    const { rerender } = render(<Steps />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    const onStepClick = vi.fn();
    rerender(<Steps onStepClick={onStepClick} />);
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(1);
    expect(buttons[0]!.textContent).toContain("Account");
    fireEvent.click(buttons[0]!);
    expect(onStepClick).toHaveBeenCalledWith(1);
  });

  it("orientation is a data attribute; parts outside a Stepper throw a readable error", () => {
    render(<Steps orientation="vertical" />);
    expect(screen.getByRole("list").getAttribute("data-orientation")).toBe("vertical");
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<StepperItem step={1} title="x" />)).toThrow("<StepperItem> must be used inside <Stepper>.");
  });
});
