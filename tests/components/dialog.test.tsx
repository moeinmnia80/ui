import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "../../build/playground/components/ui/dialog";

const dialogEl = (c: HTMLElement) => c.querySelector("dialog") as HTMLDialogElement;

function Example(props: Partial<React.ComponentProps<typeof Dialog>> & { description?: boolean; content?: Partial<React.ComponentProps<typeof DialogContent>> }) {
  const { description = true, content, ...root } = props;
  return (
    <Dialog {...root}>
      <DialogTrigger>Open</DialogTrigger>
      <DialogContent {...content}>
        <DialogHeader>
          <DialogTitle>Delete project</DialogTitle>
          {description && <DialogDescription>This cannot be undone.</DialogDescription>}
        </DialogHeader>
        <input aria-label="name" />
        <DialogFooter>
          <DialogClose>Cancel</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

afterEach(() => vi.useRealTimers());

describe("Dialog", () => {
  it("is closed and renders no body until opened", () => {
    const { container } = render(<Example />);
    expect(dialogEl(container).open).toBe(false);
    expect(container.querySelector("[data-ui=dialog-body]")).toBeNull();
  });

  it("opens via the trigger and wires ARIA", () => {
    const { container } = render(<Example />);
    const trigger = screen.getByText("Open");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(trigger);

    const d = dialogEl(container);
    expect(d.open).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.getAttribute("aria-controls")).toBe(d.id);
    expect(document.getElementById(d.getAttribute("aria-labelledby")!)?.textContent).toBe("Delete project");
    expect(document.getElementById(d.getAttribute("aria-describedby")!)?.textContent).toBe("This cannot be undone.");
  });

  it("omits aria-describedby when there is no description", () => {
    const { container } = render(<Example description={false} />);
    fireEvent.click(screen.getByText("Open"));
    expect(dialogEl(container).hasAttribute("aria-describedby")).toBe(false);
  });

  it("supports role=alertdialog", () => {
    const { container } = render(<Example content={{ role: "alertdialog" }} />);
    expect(dialogEl(container).getAttribute("role")).toBe("alertdialog");
  });

  it("reports open changes in uncontrolled mode", () => {
    const onOpenChange = vi.fn();
    render(<Example onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByText("Open"));
    fireEvent.click(screen.getByText("Cancel"));
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it("Escape (cancel event) closes, and is cancelled so state stays in charge", () => {
    const { container } = render(<Example />);
    fireEvent.click(screen.getByText("Open"));
    const cancel = new Event("cancel", { cancelable: true });
    act(() => { dialogEl(container).dispatchEvent(cancel); });
    expect(cancel.defaultPrevented).toBe(true);
    expect(dialogEl(container).open).toBe(false);
  });

  it("controlled dialogs can refuse to close", () => {
    const onOpenChange = vi.fn();
    const { container } = render(<Example open onOpenChange={onOpenChange} />);
    expect(dialogEl(container).open).toBe(true);
    act(() => { dialogEl(container).dispatchEvent(new Event("cancel", { cancelable: true })); });
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(dialogEl(container).open).toBe(true);
  });

  it("backdrop: needs press start AND end on the backdrop", () => {
    const { container } = render(<Example />);
    fireEvent.click(screen.getByText("Open"));
    const d = dialogEl(container);

    fireEvent.click(d); // click without a backdrop press start (e.g. drag from input) -> stays open
    expect(d.open).toBe(true);

    fireEvent.pointerDown(screen.getByLabelText("name"));
    fireEvent.click(d);
    expect(d.open).toBe(true);

    fireEvent.pointerDown(d);
    fireEvent.click(d);
    expect(d.open).toBe(false);
  });

  it("dismissOnBackdrop={false} keeps it open", () => {
    const { container } = render(<Example content={{ dismissOnBackdrop: false }} />);
    fireEvent.click(screen.getByText("Open"));
    const d = dialogEl(container);
    fireEvent.pointerDown(d);
    fireEvent.click(d);
    expect(d.open).toBe(true);
  });

  it("built-in close button has a translatable label", () => {
    render(<Example content={{ closeLabel: "بستن" }} />);
    fireEvent.click(screen.getByText("Open"));
    fireEvent.click(screen.getByLabelText("بستن"));
    expect(screen.queryByLabelText("بستن")).toBeNull();
  });

  it("showClose={false} removes the built-in close button", () => {
    render(<Example content={{ showClose: false }} />);
    fireEvent.click(screen.getByText("Open"));
    expect(document.querySelector("[data-ui=dialog-x]")).toBeNull();
  });

  it("keeps content mounted while the CSS exit animation runs, then unmounts", () => {
    vi.useFakeTimers();
    const real = window.getComputedStyle.bind(window);
    vi.spyOn(window, "getComputedStyle").mockImplementation((el: Element) => {
      const style = real(el);
      return new Proxy(style, {
        get: (t, k) => (k === "transitionDuration" ? "200ms" : (t as never)[k]),
      });
    });
    const { container } = render(<Example />);
    fireEvent.click(screen.getByText("Open"));
    fireEvent.click(screen.getByText("Cancel"));

    expect(dialogEl(container).open).toBe(false);
    expect(container.querySelector("[data-ui=dialog-body]")).not.toBeNull();
    act(() => { vi.advanceTimersByTime(300); });
    expect(container.querySelector("[data-ui=dialog-body]")).toBeNull();
  });

  it("throws a readable error when a part is used outside <Dialog>", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<DialogTitle>x</DialogTitle>)).toThrow("<DialogTitle> must be used inside <Dialog>.");
  });
});
