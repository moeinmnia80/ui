import * as React from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Badge } from "../../build/playground/components/ui/badge";
import { Separator } from "../../build/playground/components/ui/separator";
import { Skeleton } from "../../build/playground/components/ui/skeleton";
import { Kbd } from "../../build/playground/components/ui/kbd";
import { Link } from "../../build/playground/components/ui/link";
import { ButtonGroup } from "../../build/playground/components/ui/button-group";
import { Button } from "../../build/playground/components/ui/button";
import { IconButton } from "../../build/playground/components/ui/icon-button";
import { VisuallyHidden } from "../../build/playground/components/ui/primitives/visually-hidden";

describe("Badge", () => {
  it("variants and asChild", () => {
    render(<Badge variant="destructive" asChild><a href="/x">Failed</a></Badge>);
    const a = screen.getByRole("link", { name: "Failed" });
    expect(a.dataset.ui).toBe("badge");
    expect(a.dataset.variant).toBe("destructive");
  });
});

describe("Separator", () => {
  it("is decorative by default (role=none)", () => {
    const { container } = render(<Separator />);
    expect(container.firstElementChild?.getAttribute("role")).toBe("none");
  });
  it("exposes role=separator and vertical orientation when not decorative", () => {
    render(<Separator decorative={false} orientation="vertical" />);
    const s = screen.getByRole("separator");
    expect(s.getAttribute("aria-orientation")).toBe("vertical");
  });
  it("horizontal separator omits aria-orientation (implicit default)", () => {
    render(<Separator decorative={false} />);
    expect(screen.getByRole("separator").hasAttribute("aria-orientation")).toBe(false);
  });
});

describe("Skeleton / Kbd", () => {
  it("skeleton is aria-hidden; circle sets shape", () => {
    const { container } = render(<Skeleton circle />);
    const el = container.firstElementChild as HTMLElement;
    expect(el.getAttribute("aria-hidden")).toBe("true");
    expect(el.dataset.shape).toBe("circle");
  });
  it("kbd renders a semantic <kbd>", () => {
    render(<Kbd>⌘K</Kbd>);
    expect(screen.getByText("⌘K").tagName).toBe("KBD");
  });
});

describe("Link", () => {
  it("external: safe rel/target and screen-reader text with a translatable label", () => {
    render(<Link href="https://x.dev" external externalLabel="(تب جدید)">Docs</Link>);
    const a = screen.getByRole("link");
    expect(a.getAttribute("target")).toBe("_blank");
    expect(a.getAttribute("rel")).toBe("noopener noreferrer");
    expect(a.textContent).toContain("(تب جدید)");
  });
  it("internal links have no target/rel and no extra text", () => {
    render(<Link href="/a">Home</Link>);
    const a = screen.getByRole("link");
    expect(a.hasAttribute("target")).toBe(false);
    expect(a.textContent).toBe("Home");
  });
  it("asChild decorates a router link without changing its element", () => {
    render(<Link asChild variant="muted"><a href="/r" className="router">Go</a></Link>);
    const a = screen.getByRole("link");
    expect(a.className).toBe("router");
    expect(a.dataset.variant).toBe("muted");
  });
});

describe("ButtonGroup / IconButton / Button sizes", () => {
  it("button group is a labelled group", () => {
    render(<ButtonGroup aria-label="Zoom"><Button>-</Button><Button>+</Button></ButtonGroup>);
    expect(screen.getByRole("group", { name: "Zoom" })).toBeTruthy();
  });
  it("icon button has an accessible name and a hidden icon", () => {
    render(<IconButton label="Search" icon={<svg data-testid="i" />} size="lg" />);
    const b = screen.getByRole("button", { name: "Search" });
    expect(b.dataset.size).toBe("icon-lg");
    expect(b.getAttribute("title")).toBe("Search");
    expect(screen.getByTestId("i").parentElement?.getAttribute("aria-hidden")).toBe("true");
  });
  it("visually hidden text is still in the accessibility tree", () => {
    render(<button><VisuallyHidden>Close</VisuallyHidden></button>);
    expect(screen.getByRole("button", { name: "Close" })).toBeTruthy();
  });
});
