import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../../build/playground/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../../build/playground/components/ui/collapsible";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../../build/playground/components/ui/accordion";

describe("Card", () => {
  it("composes its parts; the title level is configurable (div by default)", () => {
    const { rerender } = render(
      <Card data-testid="card">
        <CardHeader>
          <CardTitle>Plan</CardTitle>
          <CardDescription>Billed monthly</CardDescription>
          <CardAction><button>Edit</button></CardAction>
        </CardHeader>
        <CardContent>Body</CardContent>
        <CardFooter>Footer</CardFooter>
      </Card>
    );
    expect(screen.getByTestId("card").dataset.ui).toBe("card");
    expect(screen.getByText("Plan").tagName).toBe("DIV");
    expect(screen.queryByRole("heading")).toBeNull();
    rerender(<Card><CardHeader><CardTitle as="h2">Plan</CardTitle></CardHeader></Card>);
    expect(screen.getByRole("heading", { level: 2, name: "Plan" })).toBeTruthy();
  });
});

describe("Collapsible", () => {
  const Demo = (props: Partial<React.ComponentProps<typeof Collapsible>>) => (
    <Collapsible {...props}>
      <CollapsibleTrigger>More</CollapsibleTrigger>
      <CollapsibleContent><a href="#x">Inside link</a></CollapsibleContent>
    </Collapsible>
  );
  const trigger = () => screen.getByRole("button", { name: "More" });
  const content = () => document.querySelector("[data-ui=collapsible-content]") as HTMLElement;

  it("is closed by default and wires aria-expanded to aria-controls", () => {
    render(<Demo />);
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
    expect(trigger().getAttribute("aria-controls")).toBe(content().id);
    expect(content().dataset.state).toBe("closed");
  });

  it("toggles on click, reports changes, and keeps the content mounted", () => {
    const onOpenChange = vi.fn();
    render(<Demo onOpenChange={onOpenChange} />);
    expect(screen.getByText("Inside link")).toBeTruthy(); // mounted while closed (CSS hides it)
    fireEvent.click(trigger());
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
    expect(content().dataset.state).toBe("open");
    fireEvent.click(trigger());
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it("defaultOpen and controlled open", () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Demo defaultOpen />);
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
    rerender(<Demo open={false} onOpenChange={onOpenChange} />);
    fireEvent.click(trigger());
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(trigger().getAttribute("aria-expanded")).toBe("false"); // parent decides
    rerender(<Demo open onOpenChange={onOpenChange} />);
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
  });

  it("disabled blocks toggling", () => {
    const onOpenChange = vi.fn();
    render(<Demo disabled onOpenChange={onOpenChange} />);
    expect((trigger() as HTMLButtonElement).disabled).toBe(true);
    trigger().click();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("the trigger can live anywhere inside the root and can be any element (asChild)", () => {
    const onOpenChange = vi.fn();
    render(
      <Collapsible onOpenChange={onOpenChange}>
        <CollapsibleContent>Text</CollapsibleContent>
        <footer>
          <CollapsibleTrigger asChild><a href="#more">Show more</a></CollapsibleTrigger>
        </footer>
      </Collapsible>
    );
    const link = screen.getByRole("link", { name: "Show more" });
    expect(link.hasAttribute("type")).toBe(false);
    expect(link.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(link);
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it("asChild + disabled blocks the click and sets aria-disabled", () => {
    const onOpenChange = vi.fn();
    render(
      <Collapsible disabled onOpenChange={onOpenChange}>
        <CollapsibleTrigger asChild><a href="#more">Show more</a></CollapsibleTrigger>
        <CollapsibleContent>x</CollapsibleContent>
      </Collapsible>
    );
    const link = screen.getByRole("link");
    expect(link.getAttribute("aria-disabled")).toBe("true");
    expect(fireEvent.click(link)).toBe(false); // default prevented: no navigation
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("throws a readable error outside a root", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<CollapsibleTrigger>x</CollapsibleTrigger>)).toThrow("<CollapsibleTrigger> must be used inside <Collapsible>.");
  });
});

describe("Accordion", () => {
  const Faq = (props: Partial<React.ComponentProps<typeof Accordion>> & { type?: "single" | "multiple" }) => {
    const { type = "single", ...rest } = props as { type?: "single" | "multiple" };
    return (
      <Accordion type={type as "single"} {...(rest as object)}>
        <AccordionItem value="a"><AccordionTrigger>Alpha</AccordionTrigger><AccordionContent>Body A</AccordionContent></AccordionItem>
        <AccordionItem value="b" disabled><AccordionTrigger>Beta</AccordionTrigger><AccordionContent>Body B</AccordionContent></AccordionItem>
        <AccordionItem value="c"><AccordionTrigger>Gamma</AccordionTrigger><AccordionContent>Body C</AccordionContent></AccordionItem>
        <AccordionItem value="d"><AccordionTrigger>Delta</AccordionTrigger><AccordionContent>Body D</AccordionContent></AccordionItem>
      </Accordion>
    );
  };
  const t = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
  const expanded = (name: string) => t(name).getAttribute("aria-expanded");

  it("each trigger is a button inside a heading (level configurable) wired to its panel", () => {
    const { rerender } = render(<Faq />);
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(4);
    const id = t("Alpha").getAttribute("aria-controls")!;
    expect(document.getElementById(id)?.textContent).toBe("Body A");
    rerender(<Faq headingLevel={2} />);
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(4);
  });

  it("single: opening one closes the other; a non-collapsible item cannot be closed", () => {
    render(<Faq type="single" defaultValue="a" />);
    expect(expanded("Alpha")).toBe("true");
    fireEvent.click(t("Gamma"));
    expect(expanded("Gamma")).toBe("true");
    expect(expanded("Alpha")).toBe("false");
    fireEvent.click(t("Gamma"));
    expect(expanded("Gamma")).toBe("true"); // stays open
  });

  it("single + collapsible: the open item can be closed; onValueChange reports '' when none", () => {
    const onValueChange = vi.fn();
    render(<Faq type="single" collapsible onValueChange={onValueChange} />);
    fireEvent.click(t("Alpha"));
    fireEvent.click(t("Alpha"));
    expect(onValueChange.mock.calls).toEqual([["a"], [""]]);
  });

  it("multiple: independent items, value is an array", () => {
    const onValueChange = vi.fn();
    render(<Faq type="multiple" onValueChange={onValueChange} />);
    fireEvent.click(t("Alpha"));
    fireEvent.click(t("Delta"));
    fireEvent.click(t("Alpha"));
    expect(onValueChange.mock.calls).toEqual([[["a"]], [["a", "d"]], [["d"]]]);
    expect(expanded("Delta")).toBe("true");
  });

  it("controlled: only the value prop decides", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Faq type="single" value="a" onValueChange={onValueChange} />);
    fireEvent.click(t("Gamma"));
    expect(onValueChange).toHaveBeenCalledWith("c");
    expect(expanded("Alpha")).toBe("true");
    rerender(<Faq type="single" value="c" onValueChange={onValueChange} />);
    expect(expanded("Gamma")).toBe("true");
  });

  it("disabled items (and a disabled accordion) cannot be toggled", () => {
    const { rerender } = render(<Faq type="multiple" />);
    expect(t("Beta").disabled).toBe(true);
    rerender(<Faq type="multiple" disabled />);
    ["Alpha", "Beta", "Gamma", "Delta"].forEach((n) => expect(t(n).disabled).toBe(true));
  });

  it("keyboard: Down/Up move between headers (wrapping, skipping disabled), Home/End jump", () => {
    render(<Faq />);
    t("Alpha").focus();
    fireEvent.keyDown(t("Alpha"), { key: "ArrowDown" });
    expect(document.activeElement).toBe(t("Gamma")); // Beta is disabled
    fireEvent.keyDown(t("Gamma"), { key: "ArrowDown" });
    expect(document.activeElement).toBe(t("Delta"));
    fireEvent.keyDown(t("Delta"), { key: "ArrowDown" });
    expect(document.activeElement).toBe(t("Alpha")); // wrapped
    fireEvent.keyDown(t("Alpha"), { key: "ArrowUp" });
    expect(document.activeElement).toBe(t("Delta"));
    fireEvent.keyDown(t("Delta"), { key: "Home" });
    expect(document.activeElement).toBe(t("Alpha"));
    fireEvent.keyDown(t("Alpha"), { key: "End" });
    expect(document.activeElement).toBe(t("Delta"));
  });

  it("arrow keys do not hijack other elements inside a panel", () => {
    render(
      <Accordion type="single" defaultValue="a">
        <AccordionItem value="a"><AccordionTrigger>Alpha</AccordionTrigger><AccordionContent><input aria-label="field" /></AccordionContent></AccordionItem>
        <AccordionItem value="b"><AccordionTrigger>Beta</AccordionTrigger><AccordionContent>x</AccordionContent></AccordionItem>
      </Accordion>
    );
    const input = screen.getByLabelText("field");
    input.focus();
    expect(fireEvent.keyDown(input, { key: "ArrowDown" })).toBe(true); // not prevented
    expect(document.activeElement).toBe(input);
  });

  it("throws a readable error outside an accordion", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<AccordionItem value="x">x</AccordionItem>)).toThrow("<AccordionItem> must be used inside <Accordion>.");
  });
});
