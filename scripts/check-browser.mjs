// Integration test: the REAL React components in a REAL browser (jsdom cannot do focus trapping, top layer, layout...).
import { build } from "esbuild";
import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
await build({
  entryPoints: [path.join(repo, "tests-browser/app.tsx")], bundle: true, outfile: path.join(repo, "tests-browser/.dist/app.js"),
  jsx: "automatic", format: "iife", target: "es2022", define: { "process.env.NODE_ENV": '"production"' }, logLevel: "error",
});

const browser = await puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: "shell" });
const page = await browser.newPage();
await page.setViewport({ width: 1100, height: 760 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.goto("file://" + path.join(repo, "tests-browser/index.html"));
await page.addStyleTag({ content: "*,*::before,*::after{transition:none!important;animation:none!important}" });
await page.waitForSelector("#dlg-open");

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = false;
const check = (name, ok, detail = "") => { failed ||= !ok; console.log(`${ok ? "ok  " : "FAIL"} ${name} ${detail}`); };
const $ = (sel, fn, ...a) => page.$eval(sel, fn, ...a);
const log = async () => JSON.parse(await $("#log", (e) => e.textContent));
const inDialog = () => page.evaluate(() => !!document.activeElement?.closest("[data-testid=dlg]"));
const isOpen = (sel) => $(sel, (el) => el.matches(":popover-open") || (el instanceof HTMLDialogElement && el.open));

/* ───────── Dialog ───────── */
const count = async (entry) => (await log()).filter((e) => e === entry).length;
// "trapped" = focus only ever lands inside the dialog or leaves the page (browser UI => body); never on the inert page behind it
const behindDialog = () => page.evaluate(() => { const a = document.activeElement; return !!a && a !== document.body && a !== document.documentElement && !a.closest("[data-testid=dlg]"); });

await page.click("#dlg-open"); await wait(80);
check("dialog opens (native modal)", await $("[data-testid=dlg]", (d) => d.open && d.matches(":modal")));
check("trigger carries the declarative invoker attributes", await $("#dlg-open", (b) => b.getAttribute("command") === "show-modal" && b.getAttribute("commandfor") === document.querySelector("[data-testid=dlg]").id));
check("onOpenChange(true) fired exactly once", (await count("dialog:true")) === 1, `(${await count("dialog:true")}x)`);
check("focus moved into the dialog", await inDialog());
let leaked = 0;
for (let i = 0; i < 10; i++) { await page.keyboard.press("Tab"); if (await behindDialog()) leaked++; }
check("focus is trapped (10 Tabs never reach the page behind)", leaked === 0);
await page.keyboard.press("Escape"); await wait(80);
check("Escape closes it, onOpenChange(false) once", !(await $("[data-testid=dlg]", (d) => d.open)) && (await count("dialog:false")) === 1);
check("focus returns to the trigger", await page.evaluate(() => document.activeElement?.id === "dlg-open"));

// light dismiss: native closedby="any"
check("dialog has closedby=any (native light dismiss)", await $("[data-testid=dlg]", (d) => d.getAttribute("closedby") === "any"));
await page.click("#dlg-open"); await wait(80);
await page.mouse.click(8, 8); await wait(80);
check("click on the backdrop closes it, once", !(await $("[data-testid=dlg]", (d) => d.open)) && (await count("dialog:false")) === 2);

// close via the declarative request-close button
await page.click("#dlg-open"); await wait(80);
check("close button has request-close", await $("#dlg-cancel", (b) => b.getAttribute("command") === "request-close"));
await page.click("#dlg-cancel"); await wait(80);
check("close button closes it, once", !(await $("[data-testid=dlg]", (d) => d.open)) && (await count("dialog:false")) === 3);

// works WITHOUT any React listener on the trigger (what happens before hydration)
await page.evaluate(() => { const b = document.querySelector("#dlg-open"); const c = b.cloneNode(true); c.id = "dlg-open-clone"; b.replaceWith(c); });
const trueBefore = await count("dialog:true");
await page.click("#dlg-open-clone"); await wait(100);
check("opens via invoker alone (no React click handler)", await $("[data-testid=dlg]", (d) => d.open));
check("React state followed the native open (onOpenChange fired once)", (await count("dialog:true")) === trueBefore + 1);
await page.keyboard.press("Escape"); await wait(80);
check("state stays in sync afterwards (closes cleanly)", !(await $("[data-testid=dlg]", (d) => d.open)));

// controlled dialog that refuses: the invoker must not open it behind React's back
await page.click("#ctrl-open"); await wait(100);
check("controlled dialog that refuses stays closed", !(await $("[data-testid=ctrl-dlg]", (d) => d.open)));
check("...and was still asked (onOpenChange(true))", (await count("ctrl:true")) >= 1);

// scroll behind a modal
await page.evaluate(() => window.scrollTo(0, 0));
await page.click("#dlg-open-clone"); await wait(80);
const before = await page.evaluate(() => ({ y: scrollY, w: document.documentElement.clientWidth }));
await page.mouse.move(8, 400); await page.mouse.wheel({ deltaY: 600 }); await wait(150);
const after = await page.evaluate(() => ({ y: scrollY, w: document.documentElement.clientWidth }));
check("wheel over the backdrop does not scroll the page", after.y === before.y, `(scrollY ${before.y} -> ${after.y})`);
check("opening does not shift the layout", after.w === before.w, `(viewport width ${before.w} -> ${after.w})`);
await page.keyboard.press("Escape"); await wait(80);

/* ───────── readable text on any accent (contrast-color) ───────── */
const textColors = {};
for (const skin of ["", "soft", "glass", "violet", "brutal", "paper"]) {
  await page.evaluate((k) => { const r = document.documentElement; k ? r.setAttribute("data-ui-skin", k) : r.removeAttribute("data-ui-skin"); }, skin);
  textColors[skin || "default"] = await $("#toast-btn", () => { const b = document.createElement("button"); b.setAttribute("data-ui", "button"); b.setAttribute("data-variant", "default"); document.body.append(b); const c = getComputedStyle(b).color; b.remove(); return c; });
}
check("default-variant buttons get a resolved text colour in every skin", Object.values(textColors).every((c) => /^rgb/.test(c)), JSON.stringify(textColors));
await page.evaluate(() => document.documentElement.removeAttribute("data-ui-skin"));

/* ───────── Select ───────── */
await page.evaluate(() => window.scrollTo(0, 0));
await page.click("#sel-top"); await wait(120);
check("select list is a popover in the top layer", await isOpen("[data-testid=sel-top-list]"));
const geo = await page.evaluate(() => { const t = document.querySelector("#sel-top").getBoundingClientRect(), l = document.querySelector("[data-testid=sel-top-list]").getBoundingClientRect(); return { tb: t.bottom, lt: l.top, tw: t.width, lw: l.width, tl: t.left, ll: l.left }; });
check("list sits right below the trigger", Math.abs(geo.lt - (geo.tb + 4)) <= 1.5, `(gap ${(geo.lt - geo.tb).toFixed(1)}px)`);
check("list is at least as wide as the trigger and aligned", geo.lw >= geo.tw - 1 && Math.abs(geo.ll - geo.tl) <= 1.5);
await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter"); await wait(80);
check("keyboard selects an option (and closes)", (await log()).includes("select:banana") && !(await isOpen("[data-testid=sel-top-list]")));
check("focus stays on the trigger", await page.evaluate(() => document.activeElement?.id === "sel-top"));

await page.click("#sel-bottom"); await wait(120);
const flip = await page.evaluate(() => { const t = document.querySelector("#sel-bottom").getBoundingClientRect(), l = document.querySelector("[data-testid=sel-bottom-list]"); const r = l.getBoundingClientRect(); return { side: l.dataset.side, above: r.bottom <= t.top + 1, top: Math.round(r.top), vh: innerHeight, bottom: Math.round(r.bottom) }; });
check("list flips above when there is no room below", flip.above, `(side=${flip.side}, ${flip.top}..${flip.bottom} of ${flip.vh})`);
check("list stays inside the viewport", flip.top >= 0 && flip.bottom <= flip.vh);
await page.keyboard.press("Escape"); await wait(60);
await page.mouse.click(900, 300); // outside press
await wait(60);

/* ───────── Toast ───────── */
await page.click("#toast-btn"); await wait(120);
check("toast is shown in the top layer", await page.evaluate(() => !!document.querySelector("[data-ui=toast]") && document.querySelector("[data-ui=toaster]").matches(":popover-open")));
check("toast is announced politely", await page.evaluate(() => document.querySelector("[data-ui=toaster]").getAttribute("aria-live") === "polite"));

check("no console errors", errors.length === 0, errors.length ? `(${errors[0]})` : "");
await browser.close();
if (failed) process.exit(1);
