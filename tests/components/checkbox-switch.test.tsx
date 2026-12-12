import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { Checkbox } from "../../build/playground/components/ui/checkbox";
import { Switch } from "../../build/playground/components/ui/switch";

const formData = (form: HTMLFormElement) => Object.fromEntries(new FormData(form).entries());

describe("Checkbox", () => {
  it("is a native checkbox; uncontrolled toggling reports onCheckedChange", () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox aria-label="a" onCheckedChange={onCheckedChange} />);
    const box = screen.getByRole("checkbox") as HTMLInputElement;
    fireEvent.click(box);
    expect(box.checked).toBe(true);
    fireEvent.click(box);
    expect(onCheckedChange.mock.calls).toEqual([[true], [false]]);
  });

  it("controlled: DOM follows the prop, change is only requested", () => {
    const onCheckedChange = vi.fn();
    const { rerender } = render(<Checkbox aria-label="a" checked={false} onCheckedChange={onCheckedChange} />);
    const box = screen.getByRole("checkbox") as HTMLInputElement;
    fireEvent.click(box);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(box.checked).toBe(false);
    rerender(<Checkbox aria-label="a" checked onCheckedChange={onCheckedChange} />);
    expect(box.checked).toBe(true);
  });

  it("indeterminate: set as a DOM property, cleared by a click, restored by the controlled prop", () => {
    const onCheckedChange = vi.fn();
    const { rerender } = render(<Checkbox aria-label="a" checked="indeterminate" onCheckedChange={onCheckedChange} />);
    const box = screen.getByRole("checkbox") as HTMLInputElement;
    expect(box.indeterminate).toBe(true);
    expect(box.checked).toBe(false);
    fireEvent.click(box);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    // parent did not change the prop -> still indeterminate (re-synced after render)
    rerender(<Checkbox aria-label="a" checked="indeterminate" onCheckedChange={onCheckedChange} />);
    expect(box.indeterminate).toBe(true);
    rerender(<Checkbox aria-label="a" checked onCheckedChange={onCheckedChange} />);
    expect(box.indeterminate).toBe(false);
    expect(box.checked).toBe(true);
  });

  it("defaultChecked='indeterminate' starts indeterminate (uncontrolled)", () => {
    render(<Checkbox aria-label="a" defaultChecked="indeterminate" />);
    expect((screen.getByRole("checkbox") as HTMLInputElement).indeterminate).toBe(true);
  });

  it("posts with a form: name/value, only when checked", () => {
    const { container } = render(
      <form>
        <Checkbox aria-label="a" name="terms" value="yes" defaultChecked />
        <Checkbox aria-label="b" name="news" />
      </form>
    );
    expect(formData(container.querySelector("form")!)).toEqual({ terms: "yes" });
  });

  it("native uncontrolled mode keeps working with imperative writers (react-hook-form style)", () => {
    const onChange = vi.fn();
    const ref = React.createRef<HTMLInputElement>();
    render(<Checkbox aria-label="a" ref={ref} onChange={onChange} />);
    ref.current!.checked = true; // what RHF does for defaultValues / reset
    fireEvent.click(ref.current!);
    expect(ref.current!.checked).toBe(false);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("disabled blocks interaction", () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox aria-label="a" disabled onCheckedChange={onCheckedChange} />);
    // element.click() honours `disabled` like a real user click (fireEvent force-dispatches, which browsers never do)
    screen.getByRole("checkbox").click();
    expect(onCheckedChange).not.toHaveBeenCalled();
    expect((screen.getByRole("checkbox") as HTMLInputElement).checked).toBe(false);
  });
});

describe("Switch", () => {
  it("has role=switch on a real checkbox and toggles", () => {
    const onCheckedChange = vi.fn();
    render(<Switch aria-label="Wi-Fi" onCheckedChange={onCheckedChange} />);
    const sw = screen.getByRole("switch", { name: "Wi-Fi" }) as HTMLInputElement;
    expect(sw.type).toBe("checkbox");
    fireEvent.click(sw);
    expect(sw.checked).toBe(true);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it("controlled + size + form posting", () => {
    const { container, rerender } = render(
      <form>
        <Switch aria-label="s" name="notify" checked={false} onCheckedChange={() => {}} size="sm" />
      </form>
    );
    const sw = screen.getByRole("switch") as HTMLInputElement;
    expect(sw.dataset.size).toBe("sm");
    expect(formData(container.querySelector("form")!)).toEqual({});
    rerender(
      <form>
        <Switch aria-label="s" name="notify" checked onCheckedChange={() => {}} size="sm" />
      </form>
    );
    expect(formData(container.querySelector("form")!)).toEqual({ notify: "on" });
  });
});
