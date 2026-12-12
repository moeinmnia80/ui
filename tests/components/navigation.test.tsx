import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../build/playground/components/ui/tabs";
import { Breadcrumb, BreadcrumbEllipsis, BreadcrumbItem, BreadcrumbLink, BreadcrumbPage, BreadcrumbSeparator } from "../../build/playground/components/ui/breadcrumb";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNav, getPaginationRange } from "../../build/playground/components/ui/pagination";

/* ------------------------------------------------------------------ tabs */
const Demo = (props: Partial<React.ComponentProps<typeof Tabs>> & { variant?: "pill" | "line"; unmount?: boolean } = {}) => {
  const { variant, unmount, ...root } = props;
  return (
    <Tabs {...root}>
      <TabsList aria-label="Account" variant={variant}>
        <TabsTrigger value="profile">Profile</TabsTrigger>
        <TabsTrigger value="billing" disabled>Billing</TabsTrigger>
        <TabsTrigger value="team">Team</TabsTrigger>
        <TabsTrigger value="api keys">API keys</TabsTrigger>
      </TabsList>
      <TabsContent value="profile" unmountOnHide={unmount}><button>profile action</button></TabsContent>
      <TabsContent value="billing">billing</TabsContent>
      <TabsContent value="team" unmountOnHide={unmount}>team body</TabsContent>
      <TabsContent value="api keys">keys body</TabsContent>
    </Tabs>
  );
};
const tab = (name: string) => screen.getByRole("tab", { name }) as HTMLButtonElement;
const panelOf = (name: string) => document.getElementById(tab(name).getAttribute("aria-controls")!) as HTMLElement;
const tabStops = () => screen.getAllByRole("tab").filter((t) => t.tabIndex === 0).map((t) => t.textContent);
const key = (el: HTMLElement, k: string) => fireEvent.keyDown(el, { key: k });

describe("Tabs — structure and ARIA", () => {
  it("tablist / tab / tabpanel wired both ways", () => {
    render(<Demo defaultValue="profile" />);
    expect(screen.getByRole("tablist", { name: "Account" })).toBeTruthy();
    const p = panelOf("Profile");
    expect(p.getAttribute("role")).toBe("tabpanel");
    expect(p.getAttribute("aria-labelledby")).toBe(tab("Profile").id);
    expect(tab("Profile").getAttribute("aria-selected")).toBe("true");
    expect(tab("Team").getAttribute("aria-selected")).toBe("false");
  });

  it("values with spaces still produce valid ids", () => {
    render(<Demo defaultValue="api keys" />);
    expect(tab("API keys").id).not.toMatch(/\s/);
    expect(panelOf("API keys").hidden).toBe(false);
  });

  it("only the selected panel is visible; panels always exist so aria-controls never dangles", () => {
    render(<Demo defaultValue="team" />);
    expect(panelOf("Team").hidden).toBe(false);
    expect(panelOf("Profile").hidden).toBe(true);
    expect(document.getElementById(tab("Profile").getAttribute("aria-controls")!)).toBeTruthy();
  });

  it("unmountOnHide drops the children but keeps the panel", () => {
    render(<Demo defaultValue="profile" unmount />);
    expect(screen.getByText("profile action")).toBeTruthy();
    expect(screen.queryByText("team body")).toBeNull();
    expect(panelOf("Team")).toBeTruthy();
    fireEvent.click(tab("Team"));
    expect(screen.getByText("team body")).toBeTruthy();
    expect(screen.queryByText("profile action")).toBeNull();
  });

  it("no value at all: the first enabled tab is selected", () => {
    render(<Demo />);
    expect(tab("Profile").getAttribute("aria-selected")).toBe("true");
  });

  it("vertical orientation is announced", () => {
    render(<Demo defaultValue="profile" orientation="vertical" />);
    expect(screen.getByRole("tablist").getAttribute("aria-orientation")).toBe("vertical");
  });

  it("throws a readable error outside <Tabs>", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<TabsTrigger value="x">x</TabsTrigger>)).toThrow("<TabsTrigger> must be used inside <Tabs>.");
  });
});

describe("Tabs — selection", () => {
  it("click selects and reports; disabled tabs cannot be selected", () => {
    const onValueChange = vi.fn();
    render(<Demo defaultValue="profile" onValueChange={onValueChange} />);
    fireEvent.click(tab("Team"));
    expect(onValueChange).toHaveBeenCalledWith("team");
    tab("Billing").click();
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("controlled: the value prop decides", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Demo value="profile" onValueChange={onValueChange} />);
    fireEvent.click(tab("Team"));
    expect(onValueChange).toHaveBeenCalledWith("team");
    expect(tab("Profile").getAttribute("aria-selected")).toBe("true");
    rerender(<Demo value="team" onValueChange={onValueChange} />);
    expect(tab("Team").getAttribute("aria-selected")).toBe("true");
  });
});

describe("Tabs — keyboard", () => {
  it("the selected tab is the single tab stop, and it follows the selection", () => {
    const { rerender } = render(<Demo value="profile" />);
    expect(tabStops()).toEqual(["Profile"]);
    rerender(<Demo value="team" />);
    expect(tabStops()).toEqual(["Team"]);
  });

  it("automatic: arrows move focus AND select, skipping disabled tabs, wrapping", () => {
    render(<Demo defaultValue="profile" />);
    act(() => tab("Profile").focus());
    key(tab("Profile"), "ArrowRight");
    expect(document.activeElement).toBe(tab("Team")); // Billing is disabled
    expect(tab("Team").getAttribute("aria-selected")).toBe("true");
    key(tab("Team"), "ArrowRight");
    key(tab("API keys"), "ArrowRight");
    expect(document.activeElement).toBe(tab("Profile")); // wrapped
    key(tab("Profile"), "ArrowLeft");
    expect(document.activeElement).toBe(tab("API keys"));
  });

  it("Home/End", () => {
    render(<Demo defaultValue="team" />);
    act(() => tab("Team").focus());
    key(tab("Team"), "End");
    expect(tab("API keys").getAttribute("aria-selected")).toBe("true");
    key(tab("API keys"), "Home");
    expect(tab("Profile").getAttribute("aria-selected")).toBe("true");
  });

  it("manual: arrows only move focus; Enter/click selects", () => {
    const onValueChange = vi.fn();
    render(<Demo defaultValue="profile" activationMode="manual" onValueChange={onValueChange} />);
    act(() => tab("Profile").focus());
    key(tab("Profile"), "ArrowRight");
    expect(document.activeElement).toBe(tab("Team"));
    expect(tab("Team").getAttribute("aria-selected")).toBe("false");
    expect(onValueChange).not.toHaveBeenCalled();
    fireEvent.click(tab("Team")); // what Enter/Space do on a button
    expect(tab("Team").getAttribute("aria-selected")).toBe("true");
  });

  it("RTL flips the horizontal arrows", () => {
    render(<div dir="rtl"><Demo defaultValue="profile" /></div>);
    act(() => tab("Profile").focus());
    key(tab("Profile"), "ArrowLeft");
    expect(document.activeElement).toBe(tab("Team"));
  });

  it("vertical uses Up/Down and ignores Left/Right", () => {
    render(<Demo defaultValue="profile" orientation="vertical" />);
    act(() => tab("Profile").focus());
    key(tab("Profile"), "ArrowRight");
    expect(document.activeElement).toBe(tab("Profile"));
    key(tab("Profile"), "ArrowDown");
    expect(document.activeElement).toBe(tab("Team"));
  });
});

/* ------------------------------------------------------------------ breadcrumb */
describe("Breadcrumb", () => {
  const Trail = () => (
    <Breadcrumb label="Navigationspfad">
      <BreadcrumbItem><BreadcrumbLink href="/">Home</BreadcrumbLink></BreadcrumbItem>
      <BreadcrumbSeparator />
      <BreadcrumbItem><BreadcrumbEllipsis label="Mehr" /></BreadcrumbItem>
      <BreadcrumbSeparator />
      <BreadcrumbItem><BreadcrumbLink asChild><a href="/docs" className="router">Docs</a></BreadcrumbLink></BreadcrumbItem>
      <BreadcrumbSeparator />
      <BreadcrumbItem><BreadcrumbPage>Buttons</BreadcrumbPage></BreadcrumbItem>
    </Breadcrumb>
  );

  it("is a labelled nav containing an ordered list", () => {
    render(<Trail />);
    const nav = screen.getByRole("navigation", { name: "Navigationspfad" });
    expect(nav.querySelector("ol")).toBeTruthy();
  });

  it("marks the current page and keeps links as links", () => {
    render(<Trail />);
    const page = screen.getByText("Buttons");
    expect(page.getAttribute("aria-current")).toBe("page");
    expect(page.tagName).toBe("SPAN");
    expect(screen.getByRole("link", { name: "Home" })).toBeTruthy();
  });

  it("separators are hidden from assistive tech, so the list reads cleanly", () => {
    render(<Trail />);
    document.querySelectorAll("[data-ui=breadcrumb-separator]").forEach((s) => {
      expect(s.getAttribute("aria-hidden")).toBe("true");
      expect(s.getAttribute("role")).toBe("presentation");
    });
  });

  it("asChild decorates a router link; ellipsis has a translatable screen-reader label", () => {
    render(<Trail />);
    const link = screen.getByRole("link", { name: "Docs" });
    expect(link.className).toBe("router");
    expect(link.dataset.ui).toBe("breadcrumb-link");
    expect(screen.getByText("Mehr")).toBeTruthy();
  });
});

/* ------------------------------------------------------------------ pagination */
describe("getPaginationRange", () => {
  it.each([
    [1, 10, [1, 2, 3, 4, 5, "end-ellipsis", 10]],
    [5, 10, [1, "start-ellipsis", 4, 5, 6, "end-ellipsis", 10]],
    [10, 10, [1, "start-ellipsis", 6, 7, 8, 9, 10]],
    [4, 10, [1, 2, 3, 4, 5, "end-ellipsis", 10]],
    [3, 5, [1, 2, 3, 4, 5]],
    [1, 1, [1]],
    [1, 0, []],
  ])("page %i of %i", (page, count, expected) => expect(getPaginationRange(page, count)).toEqual(expected));

  it("always yields the same number of slots once there are enough pages (the control does not jump)", () => {
    const lengths = new Set(Array.from({ length: 20 }, (_, i) => getPaginationRange(i + 1, 20).length));
    expect(lengths.size).toBe(1);
  });

  it("honours siblingCount and boundaryCount", () => {
    expect(getPaginationRange(10, 20, 2, 2)).toEqual([1, 2, "start-ellipsis", 8, 9, 10, 11, 12, "end-ellipsis", 19, 20]);
  });

  it("never emits a page outside 1..count or a duplicate", () => {
    for (const count of [2, 3, 7, 12, 50]) for (let page = 1; page <= count; page++) {
      const nums = getPaginationRange(page, count).filter((x): x is number => typeof x === "number");
      expect(nums.every((n) => n >= 1 && n <= count)).toBe(true);
      expect(new Set(nums).size).toBe(nums.length);
      expect(nums).toContain(page);
    }
  });
});

describe("Pagination", () => {
  it("composable parts: labelled nav, aria-current on the active link", () => {
    render(
      <Pagination label="Seiten">
        <PaginationContent>
          <PaginationItem><PaginationLink href="?p=1">1</PaginationLink></PaginationItem>
          <PaginationItem><PaginationLink href="?p=2" isActive>2</PaginationLink></PaginationItem>
        </PaginationContent>
      </Pagination>
    );
    expect(screen.getByRole("navigation", { name: "Seiten" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "2" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "1" }).hasAttribute("aria-current")).toBe(false);
  });

  it("PaginationNav with buttons: reports page changes and disables Previous/Next at the ends", () => {
    const onPageChange = vi.fn();
    const { rerender } = render(<PaginationNav page={1} pageCount={10} onPageChange={onPageChange} />);
    expect((screen.getByRole("button", { name: "Previous" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Page 4" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onPageChange.mock.calls).toEqual([[4], [2]]);
    expect(screen.getByRole("button", { name: "Page 1" }).getAttribute("aria-current")).toBe("page");
    rerender(<PaginationNav page={10} pageCount={10} onPageChange={onPageChange} />);
    expect((screen.getByRole("button", { name: "Next" }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Previous" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("clicking a disabled Previous does nothing", () => {
    const onPageChange = vi.fn();
    render(<PaginationNav page={1} pageCount={3} onPageChange={onPageChange} />);
    screen.getByRole("button", { name: "Previous" }).click();
    expect(onPageChange).not.toHaveBeenCalled();
  });

  it("renderHref produces real links; a disabled step has no href", () => {
    render(<PaginationNav page={1} pageCount={5} renderHref={(p) => `/items?page=${p}`} />);
    expect(screen.getByRole("link", { name: "Page 3" }).getAttribute("href")).toBe("/items?page=3");
    expect(screen.getByRole("link", { name: "Next" }).getAttribute("href")).toBe("/items?page=2");
    const prev = screen.getByRole("link", { name: "Previous" });
    expect(prev.hasAttribute("href")).toBe(false);
    expect(prev.getAttribute("aria-disabled")).toBe("true");
  });

  it("all text is translatable", () => {
    render(
      <PaginationNav page={5} pageCount={20} label="صفحه‌بندی"
        labels={{ previous: "قبلی", next: "بعدی", page: (n) => `صفحه ${n}`, ellipsis: "صفحات بیشتر" }} />
    );
    expect(screen.getByRole("navigation", { name: "صفحه‌بندی" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "قبلی" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "صفحه 5" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getAllByText("صفحات بیشتر")).toHaveLength(2);
  });
});
