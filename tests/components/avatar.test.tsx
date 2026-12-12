import { act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from "../../build/playground/components/ui/avatar";

// jsdom never loads images: simulate the browser deciding by URL.
class FakeImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  referrerPolicy = "";
  crossOrigin: string | null = null;
  set src(value: string) {
    queueMicrotask(() => (value.includes("broken") ? this.onerror?.() : this.onload?.()));
  }
}

beforeEach(() => vi.stubGlobal("Image", FakeImage));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });

describe("Avatar", () => {
  it("shows the fallback first, then swaps to the image once loaded", async () => {
    const { container } = render(
      <Avatar>
        <AvatarImage src="/me.png" alt="Moein" />
        <AvatarFallback>MM</AvatarFallback>
      </Avatar>
    );
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toBe("MM");
    await flush();
    const img = container.querySelector("img")!;
    expect(img.getAttribute("alt")).toBe("Moein");
    expect(container.textContent).toBe("");
  });

  it("keeps the fallback when the image fails or src is missing", async () => {
    const { container, rerender } = render(
      <Avatar>
        <AvatarImage src="/broken.png" alt="x" />
        <AvatarFallback>MM</AvatarFallback>
      </Avatar>
    );
    await flush();
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toBe("MM");
    rerender(
      <Avatar>
        <AvatarImage alt="x" />
        <AvatarFallback>MM</AvatarFallback>
      </Avatar>
    );
    await flush();
    expect(container.textContent).toBe("MM");
  });

  it("delayMs hides the fallback until the delay passes", () => {
    vi.useFakeTimers();
    const { container } = render(
      <Avatar>
        <AvatarFallback delayMs={300}>MM</AvatarFallback>
      </Avatar>
    );
    expect(container.textContent).toBe("");
    act(() => { vi.advanceTimersByTime(300); });
    expect(container.textContent).toBe("MM");
  });

  it("group has role=group and size is a data attribute", () => {
    const { container } = render(
      <AvatarGroup aria-label="Team">
        <Avatar size="lg"><AvatarFallback>A</AvatarFallback></Avatar>
      </AvatarGroup>
    );
    expect(container.querySelector("[role=group]")?.getAttribute("aria-label")).toBe("Team");
    expect(container.querySelector<HTMLElement>("[data-ui=avatar]")?.dataset.size).toBe("lg");
  });
});
