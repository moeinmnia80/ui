import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { Alert, AlertDescription, AlertTitle } from "../../build/playground/components/ui/alert";
import { Progress } from "../../build/playground/components/ui/progress";
import { Spinner } from "../../build/playground/components/ui/spinner";
import {
  EmptyState, EmptyStateActions, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle,
} from "../../build/playground/components/ui/empty-state";

describe("Alert", () => {
  it("is static by default: no live-region role, so it is not announced on page load", () => {
    const { container } = render(<Alert><AlertTitle>Heads up</AlertTitle><AlertDescription>Body</AlertDescription></Alert>);
    const el = container.firstElementChild as HTMLElement;
    expect(el.hasAttribute("role")).toBe(false);
    expect(el.dataset.variant).toBe("default");
    expect(el.textContent).toBe("Heads upBody");
  });

  it("live maps to the right role", () => {
    const { rerender } = render(<Alert live="polite">x</Alert>);
    expect(screen.getByRole("status")).toBeTruthy();
    rerender(<Alert live="assertive">x</Alert>);
    expect(screen.getByRole("alert")).toBeTruthy();
  });

  it("variants, built-in icon is decorative, custom icon and icon={false}", () => {
    const { container, rerender } = render(<Alert variant="warning">x</Alert>);
    const el = () => container.firstElementChild as HTMLElement;
    expect(el().dataset.variant).toBe("warning");
    expect(el().querySelector("[data-ui=alert-icon]")?.getAttribute("aria-hidden")).toBe("true");
    rerender(<Alert icon={<i data-testid="mine" />}>x</Alert>);
    expect(screen.getByTestId("mine")).toBeTruthy();
    rerender(<Alert icon={false}>x</Alert>);
    expect(el().querySelector("[data-ui=alert-icon]")).toBeNull();
  });

  it("dismiss button appears only with onDismiss and has a translatable name", () => {
    const onDismiss = vi.fn();
    const { rerender } = render(<Alert>x</Alert>);
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<Alert onDismiss={onDismiss} dismissLabel="بستن">x</Alert>);
    fireEvent.click(screen.getByRole("button", { name: "بستن" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});

describe("Progress", () => {
  const bar = () => screen.getByRole("progressbar");

  it("exposes value, min and max, and the fill percentage", () => {
    render(<Progress aria-label="Upload" value={30} />);
    expect(bar().getAttribute("aria-valuenow")).toBe("30");
    expect(bar().getAttribute("aria-valuemin")).toBe("0");
    expect(bar().getAttribute("aria-valuemax")).toBe("100");
    expect(bar().style.getPropertyValue("--_pct")).toBe("30%");
    expect(bar().dataset.state).toBe("loading");
  });

  it("respects a custom max and clamps out-of-range values", () => {
    const { rerender } = render(<Progress aria-label="x" value={5} max={20} />);
    expect(bar().style.getPropertyValue("--_pct")).toBe("25%");
    rerender(<Progress aria-label="x" value={999} max={20} />);
    expect(bar().getAttribute("aria-valuenow")).toBe("20");
    expect(bar().dataset.state).toBe("complete");
    rerender(<Progress aria-label="x" value={-5} />);
    expect(bar().getAttribute("aria-valuenow")).toBe("0");
  });

  it("indeterminate (null/omitted) omits aria-valuenow, as ARIA requires", () => {
    const { rerender } = render(<Progress aria-label="x" />);
    expect(bar().hasAttribute("aria-valuenow")).toBe(false);
    expect(bar().dataset.state).toBe("indeterminate");
    rerender(<Progress aria-label="x" value={null} />);
    expect(bar().dataset.state).toBe("indeterminate");
  });

  it("getValueLabel becomes aria-valuetext only while determinate", () => {
    const label = (v: number, max: number) => `${v} of ${max} files`;
    const { rerender } = render(<Progress aria-label="x" value={3} max={10} getValueLabel={label} />);
    expect(bar().getAttribute("aria-valuetext")).toBe("3 of 10 files");
    rerender(<Progress aria-label="x" getValueLabel={label} />);
    expect(bar().hasAttribute("aria-valuetext")).toBe(false);
  });
});

describe("Spinner", () => {
  it("is a status with a translatable hidden label", () => {
    render(<Spinner label="در حال بارگذاری" size="lg" />);
    // role=status is not named from content: the hidden text is the live-region content that gets announced
    const s = screen.getByRole("status");
    expect(s.textContent).toBe("در حال بارگذاری");
    expect(s.dataset.size).toBe("lg");
  });

  it("decorative removes it from the accessibility tree", () => {
    const { container } = render(<Spinner decorative />);
    const s = container.firstElementChild as HTMLElement;
    expect(s.getAttribute("aria-hidden")).toBe("true");
    expect(s.hasAttribute("role")).toBe(false);
    expect(s.textContent).toBe("");
  });
});

describe("EmptyState", () => {
  it("composes parts; title level is configurable", () => {
    render(
      <EmptyState>
        <EmptyStateIcon><svg data-testid="i" /></EmptyStateIcon>
        <EmptyStateTitle as="h2">No projects</EmptyStateTitle>
        <EmptyStateDescription>Create your first one.</EmptyStateDescription>
        <EmptyStateActions><button>New</button></EmptyStateActions>
      </EmptyState>
    );
    expect(screen.getByRole("heading", { level: 2, name: "No projects" })).toBeTruthy();
    expect(screen.getByTestId("i").parentElement?.getAttribute("aria-hidden")).toBe("true");
    expect(screen.getByRole("button", { name: "New" })).toBeTruthy();
  });

  it("defaults to h3", () => {
    render(<EmptyStateTitle>Nothing</EmptyStateTitle>);
    expect(screen.getByRole("heading", { level: 3 })).toBeTruthy();
  });
});
