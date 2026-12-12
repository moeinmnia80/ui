// Client script for the docs site: mounts each Quickstart live and wires the skin/theme/dir/shape toolbar.
// No inline code, no eval, no innerHTML: attributes are set with setAttribute only.
import * as React from "react";
import { createRoot } from "react-dom/client";
import { quickstarts } from "../build/quickstarts";

// The toolbar styles only the live demo (.stage), never the docs chrome: this also proves scoped skins work on overlays.
const stage = document.querySelector<HTMLElement>(".stage");

for (const el of document.querySelectorAll<HTMLElement>("[data-quickstart]")) {
  const name = el.dataset.quickstart ?? "";
  if (!Object.hasOwn(quickstarts, name)) continue;
  const Quickstart = (quickstarts as Record<string, React.ComponentType>)[name]!;
  createRoot(el).render(<Quickstart />);
}

const toolbar = document.querySelector<HTMLElement>("[data-toolbar]");
if (toolbar && stage) {
  toolbar.hidden = false;
  toolbar.addEventListener("click", (event) => {
    const btn = (event.target as Element).closest<HTMLButtonElement>("button[data-attr]");
    if (!btn) return;
    const attr = btn.dataset.attr!, value = btn.dataset.value!;
    const reset = value === "default" || value === "auto" || (attr === "dir" && value === "ltr");
    if (reset) stage.removeAttribute(attr); else stage.setAttribute(attr, value);
    for (const sibling of btn.parentElement!.querySelectorAll("button")) sibling.setAttribute("aria-pressed", String(sibling === btn));
  });
}
