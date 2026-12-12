import * as React from "react";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Popover, PopoverClose, PopoverContent, PopoverTitle, PopoverTrigger } from "../../build/playground/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../build/playground/components/ui/tooltip";
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup,
  DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "../../build/playground/components/ui/dropdown-menu";

const trigger = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;

/* ───────────────────────────── Popover ───────────────────────────── */
describe("Popover", () => {
  const Demo = (p: Partial<React.ComponentProps<typeof Popover>>) => (
    <Popover {...p}>
      <PopoverTrigger id="mine">Settings</PopoverTrigger>
      <PopoverContent id="mine-too">
        <PopoverTitle>Dimensions</PopoverTitle>
        <input aria-label="Width" />
        <PopoverClose>Done</PopoverClose>
      </PopoverContent>
    </Popover>
  );

  it("wires the trigger to a labelled non-modal dialog (user ids cannot break it)", () => {
    render(<Demo defaultOpen />);
    const t = trigger("Settings");
    const dialog = screen.getByRole("dialog");
    expect(t.getAttribute("aria-haspopup")).toBe("dialog");
    expect(t.getAttribute("aria-expanded")).toBe("true");
    expect(t.getAttribute("aria-controls")).toBe(dialog.id);
    expect(dialog.id).not.toBe("mine-too");
    expect(dialog.getAttribute("aria-labelledby")).toBe(screen.getByText("Dimensions").id);
  });

  it("opens on click, moves focus inside, Escape closes and returns focus (once)", () => {
    const onOpenChange = vi.fn();
    render(<Demo onOpenChange={onOpenChange} />);
    expect(screen.queryByLabelText("Width")).toBeNull(); // children are not mounted while closed
    fireEvent.click(trigger("Settings"));
    expect(document.activeElement).toBe(screen.getByLabelText("Width"));
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(trigger("Settings").getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger("Settings"));
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it("closes on outside press and via PopoverClose; a controlled popover can refuse", () => {
    const { rerender } = render(<Demo />);
    fireEvent.click(trigger("Settings"));
    fireEvent.pointerDown(document.body);
    expect(trigger("Settings").getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(trigger("Settings"));
    fireEvent.click(trigger("Done"));
    expect(trigger("Settings").getAttribute("aria-expanded")).toBe("false");

    const onOpenChange = vi.fn();
    rerender(<Demo open onOpenChange={onOpenChange} />);
    fireEvent.pointerDown(document.body);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(trigger("Settings").getAttribute("aria-expanded")).toBe("true");
  });
});

/* ───────────────────────────── Tooltip ───────────────────────────── */
describe("Tooltip", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const Demo = () => (
    <Tooltip delayDuration={300} closeDelay={100}>
      <TooltipTrigger><button>Save</button></TooltipTrigger>
      <TooltipContent>Save the document</TooltipContent>
    </Tooltip>
  );
  const state = () => screen.getByRole("tooltip", { hidden: true }).getAttribute("data-state");

  it("describes the trigger (aria-describedby) even before it is shown", () => {
    render(<Demo />);
    expect(trigger("Save").getAttribute("aria-describedby")).toBe(screen.getByRole("tooltip", { hidden: true }).id);
    expect(state()).toBe("closed");
  });

  it("opens after the hover delay, not on touch, and stays while the pointer is on the tooltip (hoverable)", () => {
    render(<Demo />);
    fireEvent.pointerEnter(trigger("Save"), { pointerType: "touch" });
    act(() => { vi.advanceTimersByTime(1000); });
    expect(state()).toBe("closed");

    fireEvent.pointerEnter(trigger("Save"), { pointerType: "mouse" });
    act(() => { vi.advanceTimersByTime(250); });
    expect(state()).toBe("closed");
    act(() => { vi.advanceTimersByTime(100); });
    expect(state()).toBe("open");

    fireEvent.pointerLeave(trigger("Save"));
    fireEvent.pointerEnter(screen.getByRole("tooltip"));
    act(() => { vi.advanceTimersByTime(1000); });
    expect(state()).toBe("open");
    fireEvent.pointerLeave(screen.getByRole("tooltip"));
    act(() => { vi.advanceTimersByTime(150); });
    expect(state()).toBe("closed");
  });

  it("is dismissible with Escape, which is consumed (a surrounding Dialog stays open)", () => {
    const outer = vi.fn();
    document.addEventListener("keydown", outer);
    render(<Demo />);
    fireEvent.pointerEnter(trigger("Save"), { pointerType: "mouse" });
    act(() => { vi.advanceTimersByTime(400); });
    expect(state()).toBe("open");
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(state()).toBe("closed");
    expect(outer).not.toHaveBeenCalled();
    document.removeEventListener("keydown", outer);
  });

  it("pressing the trigger hides it", () => {
    render(<Demo />);
    fireEvent.pointerEnter(trigger("Save"), { pointerType: "mouse" });
    act(() => { vi.advanceTimersByTime(400); });
    fireEvent.pointerDown(trigger("Save"));
    expect(state()).toBe("closed");
  });
});

/* ───────────────────────────── DropdownMenu ───────────────────────────── */
describe("DropdownMenu", () => {
  const onSelect = vi.fn();
  const Demo = (p: Partial<React.ComponentProps<typeof DropdownMenu>>) => {
    const [bold, setBold] = React.useState(false);
    const [size, setSize] = React.useState("m");
    return (
      <DropdownMenu {...p}>
        <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={onSelect}>Edit</DropdownMenuItem>
          <DropdownMenuItem disabled>Archive</DropdownMenuItem>
          <DropdownMenuItem>Duplicate</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem checked={bold} onCheckedChange={setBold}>Bold</DropdownMenuCheckboxItem>
          <DropdownMenuRadioGroup value={size} onValueChange={setSize} aria-label="Size">
            <DropdownMenuRadioItem value="s">Small</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="m">Medium</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuItem destructive>Delete</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };
  // jsdom has no UA stylesheet for [popover], so a closed menu is still "visible": read the trigger instead
  const isOpen = () => trigger("Actions").getAttribute("aria-expanded") === "true";
  const focused = () => document.activeElement?.textContent;
  const press = (k: string) => fireEvent.keyDown(document.activeElement!, { key: k });

  beforeEach(() => onSelect.mockClear());

  it("is a menu button: trigger ARIA, labelled menu, roles for every item kind", () => {
    render(<Demo />);
    expect(trigger("Actions").getAttribute("aria-haspopup")).toBe("menu");
    expect(trigger("Actions").getAttribute("aria-controls")).toBeNull();
    fireEvent.click(trigger("Actions"));
    const menu = screen.getByRole("menu");
    expect(trigger("Actions").getAttribute("aria-controls")).toBe(menu.id);
    expect(menu.getAttribute("aria-labelledby")).toBe(trigger("Actions").id);
    expect(screen.getByRole("menuitemcheckbox", { name: "Bold" }).getAttribute("aria-checked")).toBe("false");
    expect(screen.getByRole("menuitemradio", { name: "Medium" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("menuitem", { name: "Archive" }).getAttribute("aria-disabled")).toBe("true");
  });

  it("ArrowDown / ArrowUp on the trigger open on the first / last enabled item", () => {
    const { unmount } = render(<Demo />);
    trigger("Actions").focus();
    fireEvent.keyDown(trigger("Actions"), { key: "ArrowDown" });
    expect(focused()).toBe("Edit");
    unmount();
    render(<Demo />);
    fireEvent.keyDown(trigger("Actions"), { key: "ArrowUp" });
    expect(focused()).toBe("Delete");
  });

  it("arrows wrap and skip disabled items; Home/End jump", () => {
    render(<Demo />);
    fireEvent.click(trigger("Actions"));
    expect(focused()).toBe("Edit");
    press("ArrowDown"); expect(focused()).toBe("Duplicate"); // Archive is disabled
    press("End"); expect(focused()).toBe("Delete");
    press("ArrowDown"); expect(focused()).toBe("Edit");
    press("ArrowUp"); expect(focused()).toBe("Delete");
    press("Home"); expect(focused()).toBe("Edit");
  });

  it("type-to-find moves focus", () => {
    render(<Demo />);
    fireEvent.click(trigger("Actions"));
    press("d"); expect(focused()).toBe("Duplicate");
    press("d"); expect(focused()).toBe("Delete");
  });

  it("Enter / click selects, closes and returns focus; preventDefault keeps it open", () => {
    render(<Demo />);
    fireEvent.click(trigger("Actions"));
    press("Enter");
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger("Actions"));

    onSelect.mockImplementationOnce((e: Event) => e.preventDefault());
    fireEvent.click(trigger("Actions"));
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit" }));
    expect(isOpen()).toBe(true);
  });

  it("checkbox and radio items change state and keep the menu open", () => {
    render(<Demo />);
    fireEvent.click(trigger("Actions"));
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Bold" }));
    expect(screen.getByRole("menuitemcheckbox", { name: "Bold" }).getAttribute("aria-checked")).toBe("true");
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Small" }));
    expect(screen.getByRole("menuitemradio", { name: "Small" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("menuitemradio", { name: "Medium" }).getAttribute("aria-checked")).toBe("false");
    expect(isOpen()).toBe(true);
  });

  it("disabled items do nothing; Escape and Tab close and focus the trigger; outside press closes", () => {
    render(<Demo />);
    fireEvent.click(trigger("Actions"));
    fireEvent.click(screen.getByRole("menuitem", { name: "Archive" }));
    expect(isOpen()).toBe(true);
    press("Escape");
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger("Actions"));
    fireEvent.click(trigger("Actions")); press("Tab");
    expect(isOpen()).toBe(false);
    fireEvent.click(trigger("Actions")); fireEvent.pointerDown(document.body);
    expect(isOpen()).toBe(false);
  });
});
