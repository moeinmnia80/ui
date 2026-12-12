import { describe, expect, it } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "../../build/playground/components/ui/dialog";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger } from "../../build/playground/components/ui/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../../build/playground/components/ui/collapsible";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../build/playground/components/ui/tabs";
import { Field, FieldDescription, FieldError, FieldLabel } from "../../build/playground/components/ui/field";
import { Input } from "../../build/playground/components/ui/input";

// A user-supplied `id` must never break the ARIA wiring: every aria-controls / labelledby / describedby has to resolve.
const resolves = (attr: string | null) => !!attr && attr.split(" ").every((id) => !!document.getElementById(id));

describe("user-supplied ids cannot break ARIA wiring", () => {
  it("Dialog: trigger aria-controls, title and description still resolve", () => {
    const { container } = render(
      <Dialog defaultOpen>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent id="mine">
          <DialogTitle id="my-title">T</DialogTitle>
          <DialogDescription id="my-desc">D</DialogDescription>
        </DialogContent>
      </Dialog>
    );
    const dialog = container.querySelector("dialog")!;
    expect(resolves(screen.getByText("Open").getAttribute("aria-controls"))).toBe(true);
    expect(screen.getByText("Open").getAttribute("commandfor")).toBe(dialog.id);
    expect(resolves(dialog.getAttribute("aria-labelledby"))).toBe(true);
    expect(resolves(dialog.getAttribute("aria-describedby"))).toBe(true);
  });

  it("Select: trigger aria-controls and aria-activedescendant resolve", () => {
    render(
      <Select>
        <SelectTrigger aria-label="Fruit" />
        <SelectContent id="my-list" aria-label="Fruits">
          <SelectGroup><SelectLabel id="my-group">G</SelectLabel>
            <SelectItem id="my-item" value="a">Apple</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    );
    const trigger = screen.getByRole("combobox");
    fireEvent.click(trigger);
    expect(resolves(trigger.getAttribute("aria-controls"))).toBe(true);
    expect(resolves(trigger.getAttribute("aria-activedescendant"))).toBe(true);
    expect(resolves(document.querySelector("[role=group]")!.getAttribute("aria-labelledby"))).toBe(true);
  });

  it("Collapsible: aria-controls resolves", () => {
    render(
      <Collapsible>
        <CollapsibleTrigger>More</CollapsibleTrigger>
        <CollapsibleContent id="my-content">x</CollapsibleContent>
      </Collapsible>
    );
    expect(resolves(screen.getByText("More").getAttribute("aria-controls"))).toBe(true);
  });

  it("Tabs: tab <-> panel wiring resolves both ways", () => {
    render(
      <Tabs defaultValue="a">
        <TabsList aria-label="x"><TabsTrigger value="a" id="my-tab">A</TabsTrigger></TabsList>
        <TabsContent value="a" id="my-panel">body</TabsContent>
      </Tabs>
    );
    const tab = screen.getByRole("tab");
    const panel = screen.getByRole("tabpanel");
    expect(resolves(tab.getAttribute("aria-controls"))).toBe(true);
    expect(resolves(panel.getAttribute("aria-labelledby"))).toBe(true);
  });

  it("Field: label, description and error ids still resolve from the control", () => {
    render(
      <Field invalid>
        <FieldLabel id="my-label">Name</FieldLabel>
        <Input />
        <FieldDescription id="my-help">Help</FieldDescription>
        <FieldError id="my-error">Bad</FieldError>
      </Field>
    );
    const input = screen.getByLabelText("Name");
    expect(resolves(input.getAttribute("aria-describedby"))).toBe(true);
    expect(input.getAttribute("aria-describedby")!.split(" ")).toHaveLength(2);
  });
});
