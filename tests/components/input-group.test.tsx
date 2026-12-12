import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { InputGroup, InputGroupAddon } from "../../build/playground/components/ui/input-group";
import { Input } from "../../build/playground/components/ui/input";

describe("InputGroup", () => {
  it("clicking the addon's empty space focuses the input", () => {
    render(
      <InputGroup>
        <InputGroupAddon data-testid="addon">$</InputGroupAddon>
        <Input aria-label="Amount" />
      </InputGroup>
    );
    fireEvent.click(screen.getByTestId("addon"));
    expect(document.activeElement).toBe(screen.getByLabelText("Amount"));
  });

  it("does not steal clicks from buttons inside an addon", () => {
    const onClick = vi.fn();
    render(
      <InputGroup>
        <Input aria-label="Search" />
        <InputGroupAddon>
          <button type="button" onClick={onClick}>Go</button>
        </InputGroupAddon>
      </InputGroup>
    );
    fireEvent.click(screen.getByText("Go"));
    expect(onClick).toHaveBeenCalled();
    expect(document.activeElement).not.toBe(screen.getByLabelText("Search"));
  });
});
