// Real-browser check: data-ui-shape="sharp" squares the corners on EVERY skin (and when the skin sits on a descendant).
import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const browser = await puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: "shell" });
const page = await browser.newPage();
await page.setViewport({ width: 1360, height: 1000 });
await page.goto("file://" + path.join(repo, "demo", "index.html"));
await page.addStyleTag({ content: "*,*::before,*::after{transition:none!important;animation:none!important}" });

// [label, selector]: things that must become square
const SQUARE = [
  ["button", '[data-ui="button"][data-variant="default"]'], ["input", "#e2"], ["textarea", "#t1"], ["input group", '[data-ui="input-group"]'],
  ["badge", '[data-ui="badge"]'], ["avatar", '[data-ui="avatar"]'], ["switch", '[data-ui="switch"]'], ["checkbox", '[data-ui="checkbox"]'],
  ["progress", '[data-ui="progress"]'], ["card", '[data-ui="card"]'], ["alert", '[data-ui="alert"]'], ["toast", '[data-ui="toast"]'],
  ["select trigger", '[data-ui="select-trigger"]'], ["select list", '[data-ui="select-content"]'], ["tabs list", '[data-ui="tabs-list"]'],
  ["tab", '[data-ui="tabs-trigger"]'], ["pagination link", '[data-ui="pagination-link"]'], ["empty state", '[data-ui="empty-state"]'],
];
const radii = (sel) => page.$eval(sel, (el) => { const s = getComputedStyle(el); return [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomLeftRadius, s.borderBottomRightRadius]; });

let failed = false;
const report = (name, ok, detail = "") => { failed ||= !ok; console.log(`${ok ? "ok  " : "FAIL"} ${name} ${detail}`); };

for (const skin of ["", "violet", "glass", "soft", "brutal", "paper"]) {
  await page.evaluate((s) => {
    const r = document.documentElement; r.setAttribute("data-ui-shape", "sharp");
    s ? r.setAttribute("data-ui-skin", s) : r.removeAttribute("data-ui-skin");
  }, skin);
  const bad = [];
  for (const [label, sel] of SQUARE) {
    const r = await radii(sel);
    if (!r.every((v) => v === "0px")) bad.push(`${label}=${r[0]}`);
  }
  report(`sharp + ${skin || "default"}`.padEnd(16), bad.length === 0, bad.length ? `not square: ${bad.join(", ")}` : `(${SQUARE.length} components square)`);
}

// without the attribute the default corners are rounded again
await page.evaluate(() => { const r = document.documentElement; r.removeAttribute("data-ui-shape"); r.removeAttribute("data-ui-skin"); });
const normal = await radii('[data-ui="button"][data-variant="default"]');
report("default is rounded", normal[0] !== "0px", `(${normal[0]})`);

// radios stay round on purpose: a square radio would look like a checkbox
await page.evaluate(() => document.documentElement.setAttribute("data-ui-shape", "sharp"));
const radio = await radii('[data-ui="radio"]');
report("radio stays round", radio[0] !== "0px", `(${radio[0]})`);

// skin set on a descendant of a sharp container is still square
await page.evaluate(() => { document.documentElement.removeAttribute("data-ui-skin"); document.querySelector(".grid").setAttribute("data-ui-skin", "soft"); });
const nested = await radii('[data-ui="button"][data-variant="default"]');
report("skin on a descendant", nested.every((v) => v === "0px"), `(${nested[0]})`);

await browser.close();
if (failed) process.exit(1);
