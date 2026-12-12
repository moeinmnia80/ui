import { describe, expect, it } from "vitest";
import { computePosition } from "../../build/playground/components/ui/primitives/use-position";
import { findTypeaheadMatch } from "../../build/playground/components/ui/primitives/use-typeahead";

const rect = (left: number, top: number, width: number, height: number) => ({ left, top, width, height, right: left + width, bottom: top + height });
const viewport = { width: 1000, height: 800 };
const base = { anchor: rect(100, 100, 100, 30), floating: { width: 150, height: 200 }, viewport };

describe("computePosition", () => {
  it("places below, start-aligned, with the offset", () => {
    expect(computePosition(base)).toMatchObject({ x: 100, y: 134, side: "bottom" });
  });

  it("reports the room on the chosen side as maxHeight", () => {
    expect(computePosition(base).maxHeight).toBe(800 - 130 - 4 - 8);
  });

  it("flips to the top when the bottom does not fit and the top has more room", () => {
    const r = computePosition({ ...base, anchor: rect(100, 700, 100, 30) });
    expect(r.side).toBe("top");
    expect(r.y).toBe(700 - 4 - 200);
  });

  it("does not flip when there is even less room on the other side, or when flip is off", () => {
    const tight = { ...base, viewport: { width: 1000, height: 300 }, anchor: rect(100, 20, 100, 30) };
    expect(computePosition(tight).side).toBe("bottom");
    expect(computePosition({ ...base, anchor: rect(100, 700, 100, 30), flip: false }).side).toBe("bottom");
  });

  it("clamps the height of a tall element to the available room (top side)", () => {
    const r = computePosition({ ...base, floating: { width: 150, height: 900 }, anchor: rect(100, 400, 100, 30), side: "top" });
    expect(r.side).toBe("top");
    expect(r.maxHeight).toBe(400 - 4 - 8);
    expect(r.y).toBe(400 - 4 - r.maxHeight); // top edge sits at the padding line
  });

  it("align end (LTR) lines up the right edges; align center centers", () => {
    expect(computePosition({ ...base, align: "end" }).x).toBe(200 - 150);
    expect(computePosition({ ...base, align: "center" }).x).toBe(100 + (100 - 150) / 2);
  });

  it("start/end are logical: they swap in RTL", () => {
    expect(computePosition({ ...base, dir: "rtl" }).x).toBe(200 - 150);
    expect(computePosition({ ...base, dir: "rtl", align: "end" }).x).toBe(100);
  });

  it("matchWidth uses the anchor width when it is wider than the floating element", () => {
    const wide = { ...base, anchor: rect(100, 100, 300, 30), floating: { width: 120, height: 100 } };
    expect(computePosition({ ...wide, align: "end", matchWidth: true }).x).toBe(400 - 300);
    expect(computePosition({ ...wide, align: "end" }).x).toBe(400 - 120);
  });

  it("shifts horizontally to stay inside the viewport padding", () => {
    expect(computePosition({ ...base, anchor: rect(990, 100, 10, 30) }).x).toBe(1000 - 150 - 8);
    expect(computePosition({ ...base, anchor: rect(-30, 100, 100, 30) }).x).toBe(8);
  });
});

describe("findTypeaheadMatch", () => {
  const labels = ["Apple", "Apricot", "Banana", "Blueberry", "Cherry"];
  it("finds the first label with the typed prefix", () => {
    expect(findTypeaheadMatch(labels, -1, "b")).toBe(2);
    expect(findTypeaheadMatch(labels, -1, "c")).toBe(4);
  });
  it("is case-insensitive and supports multi-character prefixes from the current item", () => {
    expect(findTypeaheadMatch(labels, 2, "BL")).toBe(3);
    expect(findTypeaheadMatch(labels, 0, "apr")).toBe(1);
  });
  it("repeating a letter cycles through matches, wrapping around", () => {
    expect(findTypeaheadMatch(labels, 0, "aa")).toBe(1);
    expect(findTypeaheadMatch(labels, 1, "aaa")).toBe(0);
  });
  it("returns -1 for no match or empty input", () => {
    expect(findTypeaheadMatch(labels, 0, "z")).toBe(-1);
    expect(findTypeaheadMatch(labels, 0, "")).toBe(-1);
    expect(findTypeaheadMatch([], 0, "a")).toBe(-1);
  });
});
