import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { RadioGroup, RadioGroupItem } from "../../build/playground/components/ui/radio-group";
import { Field, FieldDescription, FieldError, FieldLabel } from "../../build/playground/components/ui/field";
import { Label } from "../../build/playground/components/ui/label";

const Plans = (props: Partial<React.ComponentProps<typeof RadioGroup>>) => (
  <RadioGroup aria-label="Plan" {...props}>
    <div><RadioGroupItem value="free" id="free" /><Label htmlFor="free">Free</Label></div>
    <div><RadioGroupItem value="pro" id="pro" /><Label htmlFor="pro">Pro</Label></div>
    <div><RadioGroupItem value="team" id="team" disabled /><Label htmlFor="team">Team</Label></div>
  </RadioGroup>
);

describe("RadioGroup", () => {
  it("renders a radiogroup of native radios that share one name", () => {
    render(<Plans />);
    expect(screen.getByRole("radiogroup", { name: "Plan" })).toBeTruthy();
    const radios = screen.getAllByRole("radio") as HTMLInputElement[];
    expect(new Set(radios.map((r) => r.name)).size).toBe(1);
    expect(radios[0]!.name).not.toBe("");
  });

  it("uncontrolled: defaultValue selects, clicking changes and reports", () => {
    const onValueChange = vi.fn();
    render(<Plans defaultValue="free" onValueChange={onValueChange} />);
    expect((screen.getByLabelText("Free") as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByLabelText("Pro"));
    expect((screen.getByLabelText("Pro") as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText("Free") as HTMLInputElement).checked).toBe(false);
    expect(onValueChange).toHaveBeenCalledWith("pro");
  });

  it("controlled: only the value prop decides", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Plans value="free" onValueChange={onValueChange} />);
    fireEvent.click(screen.getByLabelText("Pro"));
    expect(onValueChange).toHaveBeenCalledWith("pro");
    expect((screen.getByLabelText("Free") as HTMLInputElement).checked).toBe(true);
    rerender(<Plans value="pro" onValueChange={onValueChange} />);
    expect((screen.getByLabelText("Pro") as HTMLInputElement).checked).toBe(true);
  });

  it("disabled items stay disabled; group disabled disables all", () => {
    const { rerender } = render(<Plans />);
    expect((screen.getByLabelText("Team") as HTMLInputElement).disabled).toBe(true);
    rerender(<Plans disabled />);
    screen.getAllByRole("radio").forEach((r) => expect((r as HTMLInputElement).disabled).toBe(true));
  });

  it("posts the selected value with the form under the group's name", () => {
    const { container } = render(
      <form>
        <Plans name="plan" defaultValue="pro" />
      </form>
    );
    expect(Object.fromEntries(new FormData(container.querySelector("form")!).entries())).toEqual({ plan: "pro" });
  });

  it("inside a Field: the label names the group (aria-labelledby), description/error and invalid are wired", () => {
    render(
      <Field invalid required>
        <FieldLabel>Plan</FieldLabel>
        <RadioGroup>
          <RadioGroupItem value="a" aria-label="A" />
          <RadioGroupItem value="b" aria-label="B" />
        </RadioGroup>
        <FieldDescription>Pick one</FieldDescription>
        <FieldError>Choose a plan</FieldError>
      </Field>
    );
    const group = screen.getByRole("radiogroup", { name: "Plan" });
    expect(group.getAttribute("aria-invalid")).toBe("true");
    expect(group.getAttribute("aria-required")).toBe("true");
    const described = group.getAttribute("aria-describedby")!.split(" ").map((id) => document.getElementById(id)?.textContent);
    expect(described).toEqual(["Pick one", "Choose a plan"]);
    expect(screen.getByText("Plan").hasAttribute("for")).toBe(false); // label does not point at a div
    screen.getAllByRole("radio").forEach((r) => expect((r as HTMLInputElement).required).toBe(true));
  });

  it("throws a readable error when an item is used outside a group", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<RadioGroupItem value="x" />)).toThrow("<RadioGroupItem> must be used inside <RadioGroup>.");
  });
});
