import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Field, FieldContent, FieldDescription, FieldError, FieldLabel } from "../../build/playground/components/ui/field";
import { Input } from "../../build/playground/components/ui/input";
import { Textarea } from "../../build/playground/components/ui/textarea";
import { Checkbox } from "../../build/playground/components/ui/checkbox";

const describedBy = (el: HTMLElement) =>
  (el.getAttribute("aria-describedby") ?? "").split(" ").filter(Boolean).map((id) => document.getElementById(id)?.textContent);

describe("Field wiring", () => {
  it("associates label and control without any ids from the user", () => {
    render(
      <Field>
        <FieldLabel>Email</FieldLabel>
        <Input />
      </Field>
    );
    expect(screen.getByLabelText("Email").tagName).toBe("INPUT");
  });

  it("aria-describedby lists only the parts that exist, in order: description, error", () => {
    const { rerender } = render(
      <Field invalid>
        <FieldLabel>Email</FieldLabel>
        <Input />
        <FieldDescription>We never share it.</FieldDescription>
        <FieldError>Invalid email</FieldError>
      </Field>
    );
    const input = screen.getByLabelText("Email");
    expect(describedBy(input)).toEqual(["We never share it.", "Invalid email"]);

    rerender(
      <Field>
        <FieldLabel>Email</FieldLabel>
        <Input />
        <FieldDescription>We never share it.</FieldDescription>
        <FieldError>Invalid email</FieldError>
      </Field>
    );
    expect(describedBy(screen.getByLabelText("Email"))).toEqual(["We never share it."]);
    expect(screen.queryByText("Invalid email")).toBeNull();
  });

  it("no description or error -> no aria-describedby at all", () => {
    render(<Field><FieldLabel>Name</FieldLabel><Input /></Field>);
    expect(screen.getByLabelText("Name").hasAttribute("aria-describedby")).toBe(false);
  });

  it("invalid -> aria-invalid, and the error is a role=alert", () => {
    render(
      <Field invalid>
        <FieldLabel>Email</FieldLabel>
        <Input />
        <FieldError>Required</FieldError>
      </Field>
    );
    expect(screen.getByLabelText("Email").getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByRole("alert").textContent).toBe("Required");
  });

  it("FieldError renders nothing when invalid but empty", () => {
    render(<Field invalid><FieldLabel>x</FieldLabel><Input /><FieldError>{""}</FieldError></Field>);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByLabelText("x").hasAttribute("aria-describedby")).toBe(false);
  });

  it("disabled and required propagate; label shows the required marker via data attribute", () => {
    render(
      <Field disabled required>
        <FieldLabel>Name</FieldLabel>
        <Input />
      </Field>
    );
    const input = screen.getByLabelText("Name") as HTMLInputElement;
    expect(input.disabled).toBe(true);
    expect(input.required).toBe(true);
    expect(screen.getByText("Name").hasAttribute("data-required")).toBe(true);
  });

  it("props on the control win, and aria-describedby is merged", () => {
    render(
      <Field>
        <FieldLabel>Name</FieldLabel>
        <Input aria-describedby="extra" disabled={false} />
        <FieldDescription>Help</FieldDescription>
        <p id="extra">Extra</p>
      </Field>
    );
    const input = screen.getByLabelText("Name") as HTMLInputElement;
    expect(describedBy(input)).toEqual(["Extra", "Help"]);
    expect(input.disabled).toBe(false);
  });

  it("a custom Field id becomes the control id", () => {
    render(<Field id="email"><FieldLabel>Email</FieldLabel><Input /></Field>);
    expect(screen.getByLabelText("Email").id).toBe("email");
  });

  it("works for Textarea and horizontal Checkbox", () => {
    render(
      <>
        <Field><FieldLabel>Bio</FieldLabel><Textarea /></Field>
        <Field orientation="horizontal">
          <Checkbox />
          <FieldContent>
            <FieldLabel>Accept terms</FieldLabel>
            <FieldDescription>Required to continue</FieldDescription>
          </FieldContent>
        </Field>
      </>
    );
    expect(screen.getByLabelText("Bio").tagName).toBe("TEXTAREA");
    const box = screen.getByLabelText("Accept terms");
    expect((box as HTMLInputElement).type).toBe("checkbox");
    expect(describedBy(box)).toEqual(["Required to continue"]);
  });

  it("throws a readable error for parts used outside <Field>", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<FieldLabel>x</FieldLabel>)).toThrow("<FieldLabel> must be used inside <Field>.");
  });
});

describe("Controls outside a Field", () => {
  it("Input behaves like a plain input and forwards props/ref", () => {
    const onChange = vi.fn();
    render(<Input placeholder="p" data-testid="i" onChange={onChange} size="lg" />);
    const el = screen.getByTestId("i");
    fireEvent.change(el, { target: { value: "a" } });
    expect(onChange).toHaveBeenCalled();
    expect(el.dataset.size).toBe("lg");
    expect(el.hasAttribute("aria-describedby")).toBe(false);
  });

  it("Textarea autoResize is a data attribute (CSS does the work)", () => {
    render(<Textarea autoResize data-testid="t" />);
    expect(screen.getByTestId("t").hasAttribute("data-auto-resize")).toBe(true);
  });
});
