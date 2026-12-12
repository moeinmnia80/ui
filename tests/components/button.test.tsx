import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { Button } from "../../build/playground/components/ui/button";

describe("Button", () => {
  it("renders a type=button with default variant/size data attributes", () => {
    render(<Button>Save</Button>);
    const b = screen.getByRole("button", { name: "Save" });
    expect(b.getAttribute("type")).toBe("button");
    expect(b.dataset.variant).toBe("default");
    expect(b.dataset.size).toBe("md");
  });

  it("allows type=submit and forwards the ref", () => {
    const ref = React.createRef<HTMLButtonElement>();
    render(<Button ref={ref} type="submit">Go</Button>);
    expect(ref.current?.type).toBe("submit");
  });

  it("native disabled blocks clicks", () => {
    const onClick = vi.fn();
    render(<Button disabled onClick={onClick}>X</Button>);
    fireEvent.click(screen.getByRole("button"));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("loading: blocks click, announces busy, and stays focusable", () => {
    const onClick = vi.fn();
    render(<Button loading onClick={onClick}>Pay</Button>);
    const b = screen.getByRole("button");
    expect(b.getAttribute("aria-busy")).toBe("true");
    expect(b.getAttribute("aria-disabled")).toBe("true");
    expect((b as HTMLButtonElement).disabled).toBe(false);
    b.focus();
    expect(document.activeElement).toBe(b);
    fireEvent.click(b);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("asChild renders the child element with button behavior and no type attr", () => {
    const onClick = vi.fn((e: React.MouseEvent) => e.preventDefault()); // jsdom can't navigate
    render(
      <Button asChild variant="outline" onClick={onClick}>
        <a href="/docs">Docs</a>
      </Button>
    );
    const link = screen.getByRole("link", { name: "Docs" });
    expect(link.tagName).toBe("A");
    expect(link.hasAttribute("type")).toBe(false);
    expect(link.dataset.variant).toBe("outline");
    fireEvent.click(link);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("asChild + disabled blocks the click and prevents navigation", () => {
    const onClick = vi.fn();
    render(
      <Button asChild disabled onClick={onClick}>
        <a href="/docs">Docs</a>
      </Button>
    );
    const link = screen.getByRole("link");
    expect(link.getAttribute("aria-disabled")).toBe("true");
    const notPrevented = fireEvent.click(link);
    expect(notPrevented).toBe(false); // preventDefault was called
    expect(onClick).not.toHaveBeenCalled();
  });
});
