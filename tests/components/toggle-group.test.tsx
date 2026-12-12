import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { ToggleGroup, ToggleGroupItem } from "../../build/playground/components/ui/toggle-group";

const tabStops = () => screen.getAllByRole("button").filter((b) => b.tabIndex === 0).map((b) => b.textContent);
const press = (el: HTMLElement, key: string) => fireEvent.keyDown(el, { key });

function Group(props: Partial<React.ComponentProps<typeof ToggleGroup>> & { type?: "single" | "multiple" } = {}) {
  const { type = "single", ...rest } = props as { type?: "single" | "multiple" };
  return (
    <ToggleGroup type={type as "single"} aria-label="Align" {...(rest as object)}>
      <ToggleGroupItem value="left">Left</ToggleGroupItem>
      <ToggleGroupItem value="center" disabled>Center</ToggleGroupItem>
      <ToggleGroupItem value="right">Right</ToggleGroupItem>
      <ToggleGroupItem value="justify">Justify</ToggleGroupItem>
    </ToggleGroup>
  );
}

describe("ToggleGroup selection", () => {
  it("single: selects one at a time, clicking the selected item clears it", () => {
    const onValueChange = vi.fn();
    render(<Group type="single" onValueChange={onValueChange} />);
    fireEvent.click(screen.getByText("Left"));
    fireEvent.click(screen.getByText("Right"));
    expect(screen.getByText("Left").getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByText("Right").getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByText("Right"));
    expect(onValueChange.mock.calls).toEqual([["left"], ["right"], [""]]);
  });

  it("multiple: independent toggles, value is an array", () => {
    const onValueChange = vi.fn();
    render(<Group type="multiple" onValueChange={onValueChange} />);
    fireEvent.click(screen.getByText("Left"));
    fireEvent.click(screen.getByText("Right"));
    fireEvent.click(screen.getByText("Left"));
    expect(onValueChange.mock.calls).toEqual([[["left"]], [["left", "right"]], [["right"]]]);
  });

  it("controlled single value", () => {
    const { rerender } = render(<Group type="single" value="right" />);
    expect(screen.getByText("Right").getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByText("Justify"));
    expect(screen.getByText("Right").getAttribute("aria-pressed")).toBe("true"); // parent didn't update
    rerender(<Group type="single" value="justify" />);
    expect(screen.getByText("Justify").getAttribute("aria-pressed")).toBe("true");
  });

  it("group-level disabled disables every item; has role=group", () => {
    render(<Group type="single" disabled />);
    expect(screen.getByRole("group", { name: "Align" })).toBeTruthy();
    screen.getAllByRole("button").forEach((b) => expect((b as HTMLButtonElement).disabled).toBe(true));
  });
});

describe("ToggleGroup roving focus", () => {
  it("has exactly one tab stop: the first enabled item, or the selected one", () => {
    const { unmount } = render(<Group type="single" />);
    expect(tabStops()).toEqual(["Left"]);
    unmount();
    render(<Group type="single" defaultValue="justify" />);
    expect(tabStops()).toEqual(["Justify"]);
  });

  it("arrows move focus, skip disabled items, and wrap", () => {
    render(<Group type="single" />);
    const left = screen.getByText("Left");
    left.focus();
    press(left, "ArrowRight");
    expect(document.activeElement?.textContent).toBe("Right"); // skipped disabled "Center"
    expect(tabStops()).toEqual(["Right"]);
    press(document.activeElement as HTMLElement, "ArrowRight");
    expect(document.activeElement?.textContent).toBe("Justify");
    press(document.activeElement as HTMLElement, "ArrowRight");
    expect(document.activeElement?.textContent).toBe("Left"); // wrapped
    press(document.activeElement as HTMLElement, "ArrowLeft");
    expect(document.activeElement?.textContent).toBe("Justify");
  });

  it("Home/End jump to the first/last enabled item", () => {
    render(<Group type="single" />);
    const left = screen.getByText("Left");
    left.focus();
    press(left, "End");
    expect(document.activeElement?.textContent).toBe("Justify");
    press(document.activeElement as HTMLElement, "Home");
    expect(document.activeElement?.textContent).toBe("Left");
  });

  it("loop={false} stops at the ends", () => {
    render(<Group type="single" loop={false} />);
    const left = screen.getByText("Left");
    left.focus();
    press(left, "ArrowLeft");
    expect(document.activeElement?.textContent).toBe("Left");
  });

  it("the tab stop follows focus", () => {
    render(<Group type="single" />);
    act(() => screen.getByText("Right").focus());
    expect(tabStops()).toEqual(["Right"]);
  });

  it("RTL flips horizontal arrows", () => {
    render(
      <div dir="rtl">
        <Group type="single" />
      </div>
    );
    const left = screen.getByText("Left");
    left.focus();
    press(left, "ArrowLeft");
    expect(document.activeElement?.textContent).toBe("Right"); // ArrowLeft = next in RTL
  });

  it("vertical orientation uses Up/Down and ignores Left/Right", () => {
    render(<Group type="single" orientation="vertical" />);
    const left = screen.getByText("Left");
    left.focus();
    press(left, "ArrowRight");
    expect(document.activeElement?.textContent).toBe("Left");
    press(left, "ArrowDown");
    expect(document.activeElement?.textContent).toBe("Right");
  });

  it("repairs the tab stop when the tabbable item becomes disabled", () => {
    const { rerender } = render(
      <ToggleGroup type="single" aria-label="x">
        <ToggleGroupItem value="a">A</ToggleGroupItem>
        <ToggleGroupItem value="b">B</ToggleGroupItem>
      </ToggleGroup>
    );
    expect(tabStops()).toEqual(["A"]);
    rerender(
      <ToggleGroup type="single" aria-label="x">
        <ToggleGroupItem value="a" disabled>A</ToggleGroupItem>
        <ToggleGroupItem value="b">B</ToggleGroupItem>
      </ToggleGroup>
    );
    expect(tabStops()).toEqual(["B"]);
  });

  it("throws a readable error when an item is used outside a group", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ToggleGroupItem value="x">x</ToggleGroupItem>)).toThrow("<ToggleGroupItem> must be used inside <ToggleGroup>.");
  });
});
