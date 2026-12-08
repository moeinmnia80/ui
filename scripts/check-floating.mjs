// Real browser: popover / tooltip / dropdown-menu — top layer, placement, focus, WCAG 1.4.13, Escape vs Dialog.
import { build } from "esbuild";
import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
await build({
  entryPoints: [path.join(repo, "tests-browser/floating.tsx")], bundle: true, outfile: path.join(repo, "tests-browser/.dist/floating.js"),
  jsx: "automatic", format: "iife", target: "es2022", define: { "process.env.NODE_ENV": '"production"' }, logLevel: "error",
});

const browser = await puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: "shell" });
const page = await browser.newPage();
await page.setViewport({ width: 1100, height: 700 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.goto("file://" + path.join(repo, "tests-browser/floating.html"));
await page.addStyleTag({ content: "*,*::before,*::after{transition:none!important;animation:none!important}" });
await page.waitForSelector("#pop");

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = false;
const check = (name, ok, detail = "") => { failed ||= !ok; console.log(`${ok ? "ok  " : "FAIL"} ${name} ${detail}`); };
const $ = (sel, fn, ...a) => page.$eval(sel, fn, ...a);
const log = async () => JSON.parse(await $("#log", (e) => e.textContent));
const shown = (sel) => $(sel, (el) => el.matches(":popover-open"));
const activeId = () => page.evaluate(() => document.activeElement?.id || document.activeElement?.textContent?.trim() || document.activeElement?.tagName);
const rect = (sel) => $(sel, (el) => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; });

/* ───────── Popover ───────── */
await page.click("#pop"); await wait(60);
check("popover is in the top layer (:popover-open)", await shown("[data-testid=pop-content]"));
const pr = await rect("#pop"), pc = await rect("[data-testid=pop-content]");
check("popover sits under its trigger, centred", pc.t >= pr.b && Math.abs((pc.l + pc.r) / 2 - (pr.l + pr.r) / 2) < 2, `(gap ${Math.round(pc.t - pr.b)}px, centre off by ${Math.round((pc.l + pc.r) / 2 - (pr.l + pr.r) / 2)}px, popover ${Math.round(pc.w)}px wide)`);
check("focus moved into the popover", (await activeId()) === "pop-input", `(${await activeId()})`);
await page.keyboard.press("Escape"); await wait(60);
check("Escape closes it and focuses the trigger", !(await shown("[data-testid=pop-content]")) && (await activeId()) === "pop", `(${await activeId()})`);
await page.click("#pop"); await wait(60); await page.mouse.click(900, 400); await wait(60);
check("outside press closes it", !(await shown("[data-testid=pop-content]")));
await page.click("#pop"); await wait(60); await page.click("#pop-done"); await wait(60);
check("PopoverClose closes it and returns focus", !(await shown("[data-testid=pop-content]")) && (await activeId()) === "pop");
check("onOpenChange fired once per change", (await log()).filter((e) => e.startsWith("pop:")).join() === "pop:true,pop:false,pop:true,pop:false,pop:true,pop:false", JSON.stringify((await log()).filter((e) => e.startsWith("pop:"))));

/* ───────── Tooltip (WCAG 1.4.13) ───────── */
await page.hover("#tip"); await wait(60);
check("tooltip is hidden before its delay", !(await shown("[data-testid=tip-content]")));
await wait(150);
check("tooltip opens after the delay", await shown("[data-testid=tip-content]"));
const tr = await rect("#tip"), tc = await rect("[data-testid=tip-content]");
check("tooltip is above the trigger", tc.b <= tr.t, `(gap ${Math.round(tr.t - tc.b)}px)`);
await page.mouse.move(tc.l + tc.w / 2, tc.t + tc.h / 2); await wait(300);
check("HOVERABLE: stays open while the pointer is on the tooltip", await shown("[data-testid=tip-content]"));
await page.mouse.move(900, 500); await wait(300);
check("closes when the pointer leaves both", !(await shown("[data-testid=tip-content]")));
await page.hover("#tip"); await wait(300);
await page.keyboard.press("Escape"); await wait(60);
check("DISMISSIBLE: Escape hides it while the pointer is still on the trigger", !(await shown("[data-testid=tip-content]")));
await page.mouse.move(900, 500); await wait(100);
await page.focus("#pop"); await page.keyboard.press("Tab"); await wait(60);
check("keyboard focus opens it immediately", (await activeId()) === "tip" && (await shown("[data-testid=tip-content]")), `(${await activeId()})`);
check("trigger is described by the tooltip", await page.evaluate(() => document.getElementById("tip").parentElement.getAttribute("aria-describedby") === document.querySelector("[data-testid=tip-content]").id || document.getElementById("tip").getAttribute("aria-describedby") === document.querySelector("[data-testid=tip-content]").id));
await page.keyboard.press("Tab"); await wait(60);
check("blur hides it", !(await shown("[data-testid=tip-content]")));
// touch: no hover tooltip
await page.mouse.move(900, 500);
const tipBox = await rect("#tip");
const cdp = await page.createCDPSession();
await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: tipBox.l + 4, y: tipBox.t + 4 }] });
await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
await wait(300);
check("touch does not open a hover tooltip", !(await shown("[data-testid=tip-content]")));
await page.mouse.click(900, 500);

/* ───────── DropdownMenu ───────── */
await page.focus("#menu"); await page.keyboard.press("ArrowDown"); await wait(80);
check("ArrowDown opens the menu in the top layer on the first item", (await shown("[data-testid=menu-content]")) && (await activeId()) === "Edit", `(${await activeId()})`);
const mr = await rect("#menu"), mc = await rect("[data-testid=menu-content]");
check("menu sits under the trigger, start-aligned", mc.t >= mr.b && Math.abs(mc.l - mr.l) < 2);
await page.keyboard.press("ArrowDown"); await page.keyboard.press("ArrowDown");
check("arrows move real focus", (await activeId()) === "Bold", `(${await activeId()})`);
await page.keyboard.press("Space"); await wait(60);
check("Space toggles a checkbox item and keeps the menu open", (await shown("[data-testid=menu-content]")) && (await $("[role=menuitemcheckbox]", (e) => e.getAttribute("aria-checked"))) === "true");
await page.keyboard.type("del"); await wait(40);
check("type-to-find reaches Delete", (await activeId()) === "Delete", `(${await activeId()})`);
await page.keyboard.press("Home"); await page.keyboard.press("Enter"); await wait(80);
check("Enter selects, closes and returns focus to the trigger", !(await shown("[data-testid=menu-content]")) && (await activeId()) === "menu" && (await log()).includes("edit"), `(${await activeId()})`);
await page.click("#menu"); await wait(60); await page.hover("[data-testid=menu-content] [role=menuitem]:nth-of-type(2)"); await wait(40);
check("hover moves focus like a native menu", (await activeId()) === "Duplicate", `(${await activeId()})`);
await page.keyboard.press("Tab"); await wait(60);
check("Tab closes the menu and keeps focus on the trigger", !(await shown("[data-testid=menu-content]")) && (await activeId()) === "menu", `(${await activeId()})`);
await page.click("#menu-low"); await wait(80);
const lr = await rect("#menu-low"), lc = await rect("[data-testid=menu-low-content]");
check("near the bottom edge the menu flips ABOVE the trigger", lc.b <= lr.t && (await $("[data-testid=menu-low-content]", (e) => e.dataset.side)) === "top", `(side=${await $("[data-testid=menu-low-content]", (e) => e.dataset.side)})`);
check("flipped menu stays inside the viewport", lc.t >= 0 && lc.b <= 700);
await page.keyboard.press("Escape"); await wait(60);

/* ───────── inside a modal Dialog ───────── */
await page.click("#dlg"); await wait(100);
await page.click("#dlg-pop"); await wait(80);
const nested = await shown("[data-testid=dlg-pop-content]");
const nr = await rect("[data-testid=dlg-pop-content]");
check("a popover opened inside a modal dialog is visible (top layer above the dialog)", nested && nr.w > 0 && (await page.evaluate(() => { const el = document.querySelector("[data-testid=dlg-pop-content]"); const r = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); })));
await page.keyboard.press("Escape"); await wait(80);
check("Escape closes ONLY the popover; the dialog stays open", !(await shown("[data-testid=dlg-pop-content]")) && (await $("[data-testid=dlg-content]", (d) => d.open)));
await page.keyboard.press("Escape"); await wait(80);
check("second Escape closes the dialog", !(await $("[data-testid=dlg-content]", (d) => d.open)));

check("no console errors", errors.length === 0, errors.join(" | "));
await browser.close();
process.exit(failed ? 1 : 0);
