import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Toaster, toast } from "../../build/playground/components/ui/toast";
import { toastStore } from "../../build/playground/components/ui/toast-store";

const region = () => screen.getByRole("region", { name: "Notifications" });
const toasts = () => Array.from(document.querySelectorAll<HTMLElement>("[data-ui=toast]"));
const texts = () => toasts().map((t) => t.querySelector("[data-ui=toast-title]")?.textContent);
const tick = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

beforeEach(() => {
  vi.useFakeTimers();
  toastStore.clear();
});
afterEach(() => {
  vi.useRealTimers();
  delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
  delete (HTMLElement.prototype as Partial<HTMLElement>).hidePopover;
});

describe("Toaster — rendering and a11y", () => {
  it("is a labelled, persistent polite live region that exists before any toast", () => {
    render(<Toaster />);
    expect(region().getAttribute("aria-live")).toBe("polite");
    expect(toasts()).toHaveLength(0);
  });

  it("label and closeLabel are translatable props", () => {
    render(<Toaster label="اعلان‌ها" closeLabel="بستن" />);
    act(() => { toast("ذخیره شد"); });
    expect(screen.getByRole("region", { name: "اعلان‌ها" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "بستن" })).toBeTruthy();
  });

  it("shows title, description and variant; errors are role=alert, others ride the polite region", () => {
    render(<Toaster />);
    act(() => {
      toast("Saved", { description: "All changes stored" });
      toast.error("Failed");
    });
    const [saved, failed] = toasts();
    expect(saved!.textContent).toContain("All changes stored");
    expect(saved!.hasAttribute("role")).toBe(false);
    expect(failed!.getAttribute("role")).toBe("alert");
    expect(failed!.dataset.variant).toBe("error");
  });

  it("accepts an options object and ReactNode titles", () => {
    render(<Toaster />);
    act(() => {
      toast({ title: "Obj", description: "d", variant: "warning" });
      toast(<b data-testid="node">Rich</b>);
    });
    expect(texts()).toEqual(["Obj", "Rich"]);
    expect(toasts()[0]!.dataset.variant).toBe("warning");
    expect(screen.getByTestId("node")).toBeTruthy();
  });

  it("position decides DOM order: newest next to the screen edge", () => {
    const { rerender } = render(<Toaster position="bottom-end" />);
    act(() => { toast("one"); toast("two"); });
    expect(texts()).toEqual(["one", "two"]);
    rerender(<Toaster position="top-start" />);
    expect(texts()).toEqual(["two", "one"]);
    expect(region().dataset.position).toBe("top-start");
  });

  it("uses the Popover API when available and re-raises on a new toast", () => {
    const show = vi.fn();
    const hide = vi.fn();
    (HTMLElement.prototype as unknown as Record<string, unknown>).showPopover = show;
    (HTMLElement.prototype as unknown as Record<string, unknown>).hidePopover = hide;
    const { unmount } = render(<Toaster />);
    expect(region().getAttribute("popover")).toBe("manual");
    const before = show.mock.calls.length;
    act(() => { toast("a"); });
    expect(show.mock.calls.length).toBe(before + 1);
    unmount();
    expect(hide).toHaveBeenCalled();
  });
});

describe("Toaster — closing", () => {
  it("auto-closes after the duration", () => {
    render(<Toaster duration={3000} />);
    act(() => { toast("bye"); });
    tick(2999);
    expect(toasts()).toHaveLength(1);
    tick(2);
    expect(toasts()).toHaveLength(0);
  });

  it("per-toast duration, Infinity keeps it, errors last longer than the default", () => {
    render(<Toaster duration={1000} />);
    act(() => {
      toast("short", { duration: 500 });
      toast("forever", { duration: Infinity });
      toast.error("error");
    });
    tick(600);
    expect(texts()).toEqual(["forever", "error"]);
    tick(2000);
    expect(texts()).toEqual(["forever", "error"]); // error: 8000
    tick(6000);
    expect(texts()).toEqual(["forever"]);
  });

  it("close button, dismissible={false}, and toast.dismiss()", () => {
    render(<Toaster />);
    act(() => { toast("a", { id: "a" }); toast("b", { dismissible: false }); });
    expect(screen.getAllByRole("button", { name: "Close" })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(texts()).toEqual(["b"]);
    act(() => { toast.dismiss(); });
    expect(toasts()).toHaveLength(0);
  });

  it("action runs its handler and dismisses", () => {
    const onClick = vi.fn();
    render(<Toaster />);
    act(() => { toast("Deleted", { action: { label: "Undo", onClick } }); });
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(toasts()).toHaveLength(0);
  });

  it("Escape on a focused toast dismisses it", () => {
    render(<Toaster />);
    act(() => { toast("esc"); });
    fireEvent.keyDown(screen.getByRole("button", { name: "Close" }), { key: "Escape" });
    expect(toasts()).toHaveLength(0);
  });

  it("keeps only `visibleToasts`: the oldest make room (new toasts never wait in a queue)", () => {
    render(<Toaster visibleToasts={2} />);
    act(() => { toast("1"); toast("2"); toast("3"); });
    expect(texts()).toEqual(["2", "3"]);
  });

  it("keeps the toast until its exit animation has finished", () => {
    const real = window.getComputedStyle.bind(window);
    vi.spyOn(window, "getComputedStyle").mockImplementation((el: Element) =>
      new Proxy(real(el), { get: (t, k) => (k === "transitionDuration" ? "200ms" : (t as never)[k]) })
    );
    render(<Toaster />);
    act(() => { toast("anim"); });
    act(() => { toast.dismiss(); });
    expect(toasts()[0]!.dataset.state).toBe("closed");
    tick(300);
    expect(toasts()).toHaveLength(0);
  });
});

describe("Toaster — time to read (pause behaviour)", () => {
  it("pauses while hovered and resumes with the remaining time", () => {
    render(<Toaster duration={4000} />);
    act(() => { toast("hover"); });
    tick(3000);
    fireEvent.pointerEnter(region());
    tick(10_000);
    expect(toasts()).toHaveLength(1);
    fireEvent.pointerLeave(region());
    tick(900);
    expect(toasts()).toHaveLength(1); // ~1000ms were left
    tick(200);
    expect(toasts()).toHaveLength(0);
  });

  it("pauses while focus is inside, resumes when it leaves", () => {
    render(<Toaster duration={2000} />);
    act(() => { toast("focus"); });
    const close = screen.getByRole("button", { name: "Close" });
    act(() => close.focus());
    tick(10_000);
    expect(toasts()).toHaveLength(1);
    act(() => close.blur());
    tick(2100);
    expect(toasts()).toHaveLength(0);
  });

  it("pauses while the tab is hidden", () => {
    let hidden = false;
    Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
    render(<Toaster duration={2000} />);
    act(() => { toast("tab"); });
    hidden = true;
    act(() => { document.dispatchEvent(new Event("visibilitychange")); });
    tick(10_000);
    expect(toasts()).toHaveLength(1);
    hidden = false;
    act(() => { document.dispatchEvent(new Event("visibilitychange")); });
    tick(2100);
    expect(toasts()).toHaveLength(0);
    delete (document as unknown as Record<string, unknown>).hidden;
  });
});

describe("Toaster — updates and promises", () => {
  it("reusing an id updates in place and restarts the clock", () => {
    render(<Toaster duration={2000} />);
    act(() => { toast("v1", { id: "u" }); });
    tick(1500);
    act(() => { toast("v2", { id: "u", variant: "success" }); });
    expect(texts()).toEqual(["v2"]);
    tick(1500);
    expect(toasts()).toHaveLength(1); // clock restarted at the update
    tick(600);
    expect(toasts()).toHaveLength(0);
  });

  it("toast.loading is persistent; toast.promise follows resolve", async () => {
    render(<Toaster duration={1000} />);
    let resolve!: (v: string) => void;
    const p = new Promise<string>((r) => (resolve = r));
    act(() => { void toast.promise(p, { loading: "Saving…", success: (v) => `Saved ${v}`, error: "Nope" }); });
    expect(toasts()[0]!.dataset.variant).toBe("loading");
    tick(60_000);
    expect(texts()).toEqual(["Saving…"]); // loading never times out
    await act(async () => { resolve("doc"); await p; });
    expect(texts()).toEqual(["Saved doc"]);
    expect(toasts()[0]!.dataset.variant).toBe("success");
    tick(1100);
    expect(toasts()).toHaveLength(0); // success uses the normal duration again
  });

  it("toast.promise reports failure and returns the original promise", async () => {
    render(<Toaster />);
    const p = Promise.reject(new Error("boom"));
    const returned = toast.promise(p, { loading: "…", success: "ok", error: (e) => `Failed: ${(e as Error).message}` });
    expect(returned).toBe(p);
    await act(async () => { await p.catch(() => {}); });
    expect(texts()).toEqual(["Failed: boom"]);
    expect(toasts()[0]!.getAttribute("role")).toBe("alert");
  });
});

describe("Toaster — hotkey", () => {
  it("Alt+T moves focus into the notifications; Escape returns it", () => {
    render(<><button>outside</button><Toaster /></>);
    act(() => { toast("hk"); });
    const outside = screen.getByText("outside");
    outside.focus();
    fireEvent.keyDown(document, { key: "t", code: "KeyT", altKey: true });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Close" }));
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(document.activeElement).toBe(outside);
  });

  it("hotkey={false} disables it", () => {
    render(<Toaster hotkey={false} />);
    act(() => { toast("x"); });
    fireEvent.keyDown(document, { key: "t", code: "KeyT", altKey: true });
    expect(document.activeElement).toBe(document.body);
  });
});
