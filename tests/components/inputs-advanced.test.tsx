import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { PasswordInput } from "../../build/playground/components/ui/password-input";
import { NumberInput, parseNumber } from "../../build/playground/components/ui/number-input";
import { Slider } from "../../build/playground/components/ui/slider";
import { Field, FieldDescription, FieldLabel } from "../../build/playground/components/ui/field";

describe("parseNumber", () => {
  it.each([
    ["12.5", 12.5],
    ["۱۲٫۵", 12.5],        // Persian digits + Arabic decimal separator
    ["١٢٫٥", 12.5],        // Arabic-Indic digits
    ["1,200.5", 1200.5],
    ["۱٬۲۰۰", 1200],       // Arabic thousands separator
    ["−3", -3],            // unicode minus
    [" 7 ", 7],
  ])("%s -> %s", (input, expected) => expect(parseNumber(input)).toBe(expected));
  it.each(["", "-", ".", "abc", "1.2.3"])("%j -> null", (input) => expect(parseNumber(input)).toBeNull());
});

describe("PasswordInput", () => {
  it("toggles visibility with a constant, translatable label and aria-pressed", () => {
    render(<PasswordInput aria-label="Password" toggleLabel="نمایش رمز" />);
    const input = screen.getByLabelText("Password") as HTMLInputElement;
    const toggle = screen.getByRole("button", { name: "نمایش رمز" });
    expect(input.type).toBe("password");
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(toggle);
    expect(input.type).toBe("text");
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(toggle.getAttribute("aria-label")).toBe("نمایش رمز"); // name unchanged
    expect(toggle.getAttribute("type")).toBe("button");
  });

  it("works inside Field and keeps autocomplete overridable", () => {
    render(
      <Field>
        <FieldLabel>New password</FieldLabel>
        <PasswordInput autoComplete="new-password" />
        <FieldDescription>8+ characters</FieldDescription>
      </Field>
    );
    const input = screen.getByLabelText("New password") as HTMLInputElement;
    expect(input.autocomplete).toBe("new-password");
    expect(input.getAttribute("aria-describedby")).toBeTruthy();
  });
});

describe("NumberInput", () => {
  const setup = (props: React.ComponentProps<typeof NumberInput> = {}) => {
    const onValueChange = vi.fn();
    render(<NumberInput aria-label="Qty" onValueChange={onValueChange} {...props} />);
    return { input: screen.getByRole("spinbutton", { name: "Qty" }) as HTMLInputElement, onValueChange };
  };

  it("is a spinbutton with aria-value attributes", () => {
    const { input } = setup({ defaultValue: 5, min: 0, max: 10 });
    expect(input.getAttribute("aria-valuenow")).toBe("5");
    expect(input.getAttribute("aria-valuemin")).toBe("0");
    expect(input.getAttribute("aria-valuemax")).toBe("10");
    expect(input.inputMode).toBe("decimal");
  });

  it("arrow keys step; Shift and PageUp/PageDown use x10", () => {
    const { input, onValueChange } = setup({ defaultValue: 5 });
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(input.value).toBe("6");
    fireEvent.keyDown(input, { key: "ArrowDown", shiftKey: true });
    expect(input.value).toBe("-4");
    fireEvent.keyDown(input, { key: "PageUp" });
    expect(input.value).toBe("6");
    expect(onValueChange).toHaveBeenLastCalledWith(6);
  });

  it("Home/End jump to min/max when defined", () => {
    const { input } = setup({ defaultValue: 5, min: 1, max: 9 });
    fireEvent.keyDown(input, { key: "End" });
    expect(input.value).toBe("9");
    fireEvent.keyDown(input, { key: "Home" });
    expect(input.value).toBe("1");
  });

  it("clamps to min/max when stepping and when committing typed text", () => {
    const { input, onValueChange } = setup({ defaultValue: 9, min: 0, max: 10 });
    fireEvent.keyDown(input, { key: "ArrowUp", shiftKey: true });
    expect(input.value).toBe("10");
    fireEvent.change(input, { target: { value: "99" } });
    fireEvent.blur(input);
    expect(input.value).toBe("10");
    expect(onValueChange).toHaveBeenLastCalledWith(10);
  });

  it("commits Persian digits on blur as a normal number", () => {
    const { input, onValueChange } = setup();
    fireEvent.change(input, { target: { value: "۱۲٫۵" } });
    expect(onValueChange).not.toHaveBeenCalled(); // typing does not commit
    fireEvent.blur(input);
    expect(input.value).toBe("12.5");
    expect(onValueChange).toHaveBeenCalledWith(12.5);
  });

  it("rounds to the step's precision (no 0.1+0.2 artefacts)", () => {
    const { input } = setup({ defaultValue: 0.1, step: 0.1 });
    fireEvent.keyDown(input, { key: "ArrowUp" });
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(input.value).toBe("0.3");
  });

  it("precision={0} makes the field integer-only", () => {
    const { input } = setup({ precision: 0 });
    fireEvent.change(input, { target: { value: "12.5" } });
    fireEvent.blur(input);
    expect(input.value).toBe("13");
  });

  it("empty input commits null", () => {
    const { input, onValueChange } = setup({ defaultValue: 4 });
    fireEvent.change(input, { target: { value: "" } });
    fireEvent.blur(input);
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(input.hasAttribute("aria-valuenow")).toBe(false);
  });

  it("steppers work, have translatable labels and disable at the bounds", () => {
    const { input } = setup({ defaultValue: 9, max: 10, incrementLabel: "افزایش", decrementLabel: "کاهش" });
    fireEvent.click(screen.getByRole("button", { name: "افزایش" }));
    expect(input.value).toBe("10");
    expect((screen.getByRole("button", { name: "افزایش" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "کاهش" }));
    expect(input.value).toBe("9");
  });

  it("hideSteppers removes the buttons; disabled blocks keys", () => {
    const { input } = setup({ defaultValue: 1, hideSteppers: true, disabled: true });
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(input.value).toBe("1");
  });

  it("controlled: the value prop drives the text", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<NumberInput aria-label="Qty" value={3} onValueChange={onValueChange} />);
    const input = screen.getByRole("spinbutton") as HTMLInputElement;
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(onValueChange).toHaveBeenCalledWith(4);
    rerender(<NumberInput aria-label="Qty" value={10} onValueChange={onValueChange} />);
    expect(input.value).toBe("10");
  });
});

describe("Slider", () => {
  it("is a native range, fills proportionally, and reports numbers", () => {
    const onValueChange = vi.fn();
    render(<Slider aria-label="Volume" defaultValue={25} onValueChange={onValueChange} />);
    const s = screen.getByRole("slider", { name: "Volume" }) as HTMLInputElement;
    expect(s.type).toBe("range");
    expect(s.style.getPropertyValue("--_pct")).toBe("25%");
    fireEvent.change(s, { target: { value: "80" } });
    expect(s.style.getPropertyValue("--_pct")).toBe("80%");
    expect(onValueChange).toHaveBeenCalledWith(80);
  });

  it("respects min/max for the fill; controlled value wins", () => {
    const { rerender } = render(<Slider aria-label="v" min={10} max={20} value={15} onValueChange={() => {}} />);
    const s = screen.getByRole("slider") as HTMLInputElement;
    expect(s.style.getPropertyValue("--_pct")).toBe("50%");
    rerender(<Slider aria-label="v" min={10} max={20} value={20} onValueChange={() => {}} />);
    expect(s.style.getPropertyValue("--_pct")).toBe("100%");
  });

  it("is wired to Field", () => {
    render(
      <Field>
        <FieldLabel>Volume</FieldLabel>
        <Slider />
        <FieldDescription>0-100</FieldDescription>
      </Field>
    );
    expect(screen.getByLabelText("Volume").getAttribute("aria-describedby")).toBeTruthy();
  });
});
