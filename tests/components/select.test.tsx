import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger,
} from "../../build/playground/components/ui/select";
import { Field, FieldDescription, FieldError, FieldLabel } from "../../build/playground/components/ui/field";

type RootProps = Partial<React.ComponentProps<typeof Select>>;

function Fruits({ trigger, ...root }: RootProps & { trigger?: Partial<React.ComponentProps<typeof SelectTrigger>> }) {
  return (
    <Select {...root}>
      <SelectTrigger placeholder="Pick a fruit" aria-label="Fruit" {...trigger} />
      <SelectContent aria-label="Fruits">
        <SelectItem value="apple">Apple</SelectItem>
        <SelectItem value="apricot" disabled>Apricot</SelectItem>
        <SelectItem value="banana">Banana</SelectItem>
        <SelectItem value="blueberry">Blueberry</SelectItem>
        <SelectItem value="cherry">Cherry</SelectItem>
      </SelectContent>
    </Select>
  );
}

const trigger = () => screen.getByRole("combobox") as HTMLButtonElement;
const listbox = () => document.querySelector("[role=listbox]") as HTMLElement;
const active = () => document.getElementById(trigger().getAttribute("aria-activedescendant") ?? "")?.textContent;
const key = (k: string, init: KeyboardEventInit = {}) => fireEvent.keyDown(trigger(), { key: k, ...init });
const isOpen = () => trigger().getAttribute("aria-expanded") === "true";

afterEach(() => {
  delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
  delete (HTMLElement.prototype as Partial<HTMLElement>).hidePopover;
});

describe("Select — structure and ARIA", () => {
  it("renders a combobox trigger that controls a listbox of options", () => {
    render(<Fruits />);
    expect(trigger().getAttribute("aria-haspopup")).toBe("listbox");
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
    expect(trigger().getAttribute("aria-controls")).toBe(listbox().id);
    expect(listbox().querySelectorAll("[role=option]")).toHaveLength(5);
    expect(listbox().getAttribute("data-state")).toBe("closed");
  });

  it("shows the placeholder, then the selected item's text", () => {
    const { unmount } = render(<Fruits />);
    expect(trigger().textContent).toBe("Pick a fruit");
    expect(trigger().querySelector("[data-placeholder]")).not.toBeNull();
    unmount();
    render(<Fruits defaultValue="banana" />);
    expect(trigger().textContent).toBe("Banana");
    expect(trigger().querySelector("[data-placeholder]")).toBeNull();
  });

  it("marks the selected option and disabled options", () => {
    render(<Fruits defaultValue="banana" />);
    const options = Array.from(listbox().querySelectorAll("[role=option]"));
    expect(options.map((o) => o.getAttribute("aria-selected"))).toEqual(["false", "false", "true", "false", "false"]);
    expect(options[1]!.getAttribute("aria-disabled")).toBe("true");
  });

  it("textValue overrides the label used by the trigger", () => {
    render(
      <Select defaultValue="us">
        <SelectTrigger aria-label="Country" />
        <SelectContent>
          <SelectItem value="us" textValue="United States"><b>🇺🇸</b> US</SelectItem>
        </SelectContent>
      </Select>
    );
    expect(trigger().textContent).toBe("United States");
  });
});

describe("Select — opening and highlighting", () => {
  it("opens on click, highlights the first enabled option and exposes it via aria-activedescendant", () => {
    render(<Fruits />);
    fireEvent.click(trigger());
    expect(isOpen()).toBe(true);
    expect(listbox().getAttribute("data-state")).toBe("open");
    expect(active()).toBe("Apple");
    fireEvent.click(trigger());
    expect(isOpen()).toBe(false);
  });

  it("opens with the selected option highlighted", () => {
    render(<Fruits defaultValue="blueberry" />);
    fireEvent.click(trigger());
    expect(active()).toBe("Blueberry");
  });

  it("does not open when disabled", () => {
    render(<Fruits disabled />);
    fireEvent.click(trigger());
    key("ArrowDown");
    expect(isOpen()).toBe(false);
  });

  it("calls showPopover/hidePopover when the Popover API exists", () => {
    const show = vi.fn();
    const hide = vi.fn();
    (HTMLElement.prototype as unknown as Record<string, unknown>).showPopover = show;
    (HTMLElement.prototype as unknown as Record<string, unknown>).hidePopover = hide;
    render(<Fruits />);
    expect(listbox().getAttribute("popover")).toBe("manual");
    fireEvent.click(trigger());
    expect(show).toHaveBeenCalledTimes(1);
    fireEvent.click(trigger());
    expect(hide).toHaveBeenCalled();
  });

  it("keeps focus on the trigger: pressing the list is default-prevented", () => {
    render(<Fruits />);
    fireEvent.click(trigger());
    expect(fireEvent.pointerDown(listbox())).toBe(false);
  });
});

describe("Select — keyboard", () => {
  it("ArrowDown/Up open the list; Alt+ArrowDown too", () => {
    const { unmount } = render(<Fruits />);
    key("ArrowDown");
    expect(isOpen()).toBe(true);
    unmount();
    render(<Fruits />);
    key("ArrowUp");
    expect(isOpen()).toBe(true);
  });

  it("arrows move the highlight, skip disabled options and stop at the ends (no wrap)", () => {
    render(<Fruits />);
    key("ArrowDown"); // open on Apple
    key("ArrowDown");
    expect(active()).toBe("Banana"); // Apricot is disabled
    key("ArrowDown");
    key("ArrowDown");
    expect(active()).toBe("Cherry");
    key("ArrowDown");
    expect(active()).toBe("Cherry");
    key("ArrowUp");
    expect(active()).toBe("Blueberry");
  });

  it("Home/End highlight first/last when open, and open at first/last when closed", () => {
    render(<Fruits />);
    key("End");
    expect(isOpen()).toBe(true);
    expect(active()).toBe("Cherry");
    key("Home");
    expect(active()).toBe("Apple");
    key("Escape");
    key("Home");
    expect(active()).toBe("Apple");
  });

  it("Enter selects the highlighted option and closes; reports the value", () => {
    const onValueChange = vi.fn();
    render(<Fruits onValueChange={onValueChange} />);
    key("ArrowDown");
    key("ArrowDown");
    key("Enter");
    expect(isOpen()).toBe(false);
    expect(trigger().textContent).toBe("Banana");
    expect(onValueChange).toHaveBeenCalledWith("banana");
  });

  it("Space opens when closed and selects when open", () => {
    render(<Fruits />);
    key(" ");
    expect(isOpen()).toBe(true);
    key("ArrowDown");
    key(" ");
    expect(isOpen()).toBe(false);
    expect(trigger().textContent).toBe("Banana");
  });

  it("Escape closes without selecting, and is consumed (a surrounding dialog must not close)", () => {
    render(<Fruits />);
    key("ArrowDown");
    key("ArrowDown");
    const notPrevented = key("Escape");
    expect(notPrevented).toBe(false);
    expect(isOpen()).toBe(false);
    expect(trigger().textContent).toBe("Pick a fruit");
  });

  it("Escape when closed is left alone", () => {
    render(<Fruits />);
    expect(key("Escape")).toBe(true);
  });

  it("Tab commits the highlighted option and does not trap focus", () => {
    render(<Fruits />);
    key("ArrowDown");
    key("ArrowDown");
    expect(key("Tab")).toBe(true); // default not prevented: focus moves on
    expect(trigger().textContent).toBe("Banana");
    expect(isOpen()).toBe(false);
  });

  it("Alt+ArrowUp selects the highlighted option and closes", () => {
    render(<Fruits />);
    key("ArrowDown");
    key("ArrowDown", {});
    key("ArrowUp", { altKey: true });
    expect(isOpen()).toBe(false);
    expect(trigger().textContent).toBe("Banana");
  });

  it("type-to-find opens the list and highlights a match; longer prefixes refine it", () => {
    render(<Fruits />);
    key("b");
    expect(isOpen()).toBe(true);
    expect(active()).toBe("Banana");
    key("l");
    expect(active()).toBe("Blueberry");
  });

  it("repeating a letter cycles between matches", () => {
    render(<Fruits />);
    key("ArrowDown"); // Apple highlighted
    key("b");
    expect(active()).toBe("Banana");
    key("b");
    expect(active()).toBe("Blueberry");
  });

  it("Space inside an ongoing search is part of the search, not a selection", () => {
    render(
      <Select>
        <SelectTrigger aria-label="City" />
        <SelectContent>
          <SelectItem value="ny">New York</SelectItem>
          <SelectItem value="nj">New Jersey</SelectItem>
        </SelectContent>
      </Select>
    );
    key("n");
    key("e");
    key("w");
    key(" ");
    key("j");
    expect(isOpen()).toBe(true);
    expect(active()).toBe("New Jersey");
  });
});

describe("Select — pointer", () => {
  it("clicking an option selects it and closes", () => {
    const onValueChange = vi.fn();
    render(<Fruits onValueChange={onValueChange} />);
    fireEvent.click(trigger());
    fireEvent.click(screen.getByText("Cherry"));
    expect(onValueChange).toHaveBeenCalledWith("cherry");
    expect(trigger().textContent).toBe("Cherry");
    expect(isOpen()).toBe(false);
  });

  it("clicking a disabled option does nothing", () => {
    const onValueChange = vi.fn();
    render(<Fruits onValueChange={onValueChange} />);
    fireEvent.click(trigger());
    fireEvent.click(screen.getByText("Apricot"));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(isOpen()).toBe(true);
  });

  it("hovering moves the highlight (and disabled options are ignored)", () => {
    render(<Fruits />);
    fireEvent.click(trigger());
    fireEvent.pointerMove(screen.getByText("Cherry"));
    expect(active()).toBe("Cherry");
    fireEvent.pointerMove(screen.getByText("Apricot"));
    expect(active()).toBe("Cherry");
  });

  it("pressing outside closes; pressing the trigger or the list does not", () => {
    render(<Fruits />);
    fireEvent.click(trigger());
    fireEvent.pointerDown(listbox());
    fireEvent.pointerDown(trigger());
    expect(isOpen()).toBe(true);
    fireEvent.pointerDown(document.body);
    expect(isOpen()).toBe(false);
  });
});

describe("Select — state and forms", () => {
  it("controlled: the value prop decides; null shows the placeholder", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Fruits value={null} onValueChange={onValueChange} />);
    expect(trigger().textContent).toBe("Pick a fruit");
    fireEvent.click(trigger());
    fireEvent.click(screen.getByText("Banana"));
    expect(onValueChange).toHaveBeenCalledWith("banana");
    expect(trigger().textContent).toBe("Pick a fruit");
    rerender(<Fruits value="banana" onValueChange={onValueChange} />);
    expect(trigger().textContent).toBe("Banana");
  });

  it("controlled open state", () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Fruits open={false} onOpenChange={onOpenChange} />);
    fireEvent.click(trigger());
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(isOpen()).toBe(false);
    rerender(<Fruits open onOpenChange={onOpenChange} />);
    expect(isOpen()).toBe(true);
  });

  it("posts the value with a form (hidden input), and not when disabled", () => {
    const { container, rerender } = render(<form><Fruits name="fruit" defaultValue="cherry" /></form>);
    const data = () => Object.fromEntries(new FormData(container.querySelector("form")!).entries());
    expect(data()).toEqual({ fruit: "cherry" });
    rerender(<form><Fruits name="fruit" defaultValue="cherry" disabled /></form>);
    expect(data()).toEqual({});
  });

  it("required is exposed as aria-required", () => {
    render(<Fruits required />);
    expect(trigger().getAttribute("aria-required")).toBe("true");
    expect(trigger().hasAttribute("required")).toBe(false); // not valid on a button
  });
});

describe("Select — Field, groups", () => {
  it("is named by the Field label and wired to description, error and invalid", () => {
    render(
      <Field invalid>
        <FieldLabel>Favourite fruit</FieldLabel>
        <Select>
          <SelectTrigger />
          <SelectContent>
            <SelectItem value="apple">Apple</SelectItem>
          </SelectContent>
        </Select>
        <FieldDescription>Pick one</FieldDescription>
        <FieldError>Required</FieldError>
      </Field>
    );
    expect(screen.getByRole("combobox", { name: "Favourite fruit" })).toBe(trigger());
    expect(trigger().getAttribute("aria-invalid")).toBe("true");
    const described = trigger().getAttribute("aria-describedby")!.split(" ").map((id) => document.getElementById(id)?.textContent);
    expect(described).toEqual(["Pick one", "Required"]);
    expect(listbox().getAttribute("aria-labelledby")).toBe(screen.getByText("Favourite fruit").id);
  });

  it("groups are labelled and separators are hidden from assistive tech", () => {
    render(
      <Select>
        <SelectTrigger aria-label="Food" />
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Fruits</SelectLabel>
            <SelectItem value="apple">Apple</SelectItem>
          </SelectGroup>
          <SelectSeparator data-testid="sep" />
          <SelectGroup>
            <SelectLabel>Veg</SelectLabel>
            <SelectItem value="kale">Kale</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    );
    expect(document.querySelector("[role=group][aria-labelledby]")?.getAttribute("aria-labelledby")).toBe(screen.getByText("Fruits").id);
    expect(screen.getByTestId("sep").getAttribute("aria-hidden")).toBe("true");
  });

  it("keyboard navigation crosses groups", () => {
    render(
      <Select>
        <SelectTrigger aria-label="Food" />
        <SelectContent>
          <SelectGroup><SelectLabel>Fruits</SelectLabel><SelectItem value="apple">Apple</SelectItem></SelectGroup>
          <SelectGroup><SelectLabel>Veg</SelectLabel><SelectItem value="kale">Kale</SelectItem></SelectGroup>
        </SelectContent>
      </Select>
    );
    key("ArrowDown");
    key("ArrowDown");
    expect(active()).toBe("Kale");
  });

  it("throws a readable error for parts used outside <Select>", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<SelectItem value="x">x</SelectItem>)).toThrow("<SelectItem> must be used inside <Select>.");
  });
});
