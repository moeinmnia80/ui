// Real-browser check of the collapsible/accordion CSS: height really animates 0 -> auto, and closed content is unreachable.
import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const browser = await puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: "shell" });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const h = (sel) => page.$eval(sel, (el) => Math.round(el.getBoundingClientRect().height));
const vis = (sel) => page.$eval(sel, (el) => getComputedStyle(el).visibility);

let failed = false;
const check = (name, ok, detail = "") => { failed ||= !ok; console.log(`${ok ? "ok  " : "FAIL"} ${name} ${detail}`); };

// The mechanism animates. Measured FIRST, on a MINIMAL page and before the demo is opened: the full demo (dozens of blurs and shadows on software rendering)
// renders a handful of frames per second, which would make any frame-sampling test a race.
const lite = await browser.newPage();
await lite.setViewport({ width: 600, height: 400 });
await lite.goto("file://" + path.join(repo, "tests-browser", "collapsible.html"));
await lite.addStyleTag({ content: '[data-ui="collapsible-content"]{transition-duration:1s,0s!important}' }); // slow it down: stable sampling
await wait(200);
const frames = await lite.evaluate(() => new Promise((resolve) => {
  const el = document.querySelector("#c1"); const heights = []; const t0 = performance.now();
  document.querySelector("#t").click();
  (function tick() {
    heights.push(Math.round(el.getBoundingClientRect().height));
    if (performance.now() - t0 < 1300) requestAnimationFrame(tick); else resolve(heights);
  })();
}));
await lite.close();
const end = frames[frames.length - 1];
const inBetween = frames.filter((v) => v > 0 && v < end).length;
check("opening animates through intermediate heights", inBetween >= 8 && end >= 60, `(${inBetween} in-between frames, ends at ${end}px)`);
check("height grows smoothly (never jumps back)", frames.every((v, i) => i === 0 || v >= frames[i - 1]));

const page = await browser.newPage();
await page.setViewport({ width: 1360, height: 1000 });
await page.goto("file://" + path.join(repo, "demo", "index.html"));
await wait(400);
check("open item has real height", (await h("#fa1")) > 20, `(${await h("#fa1")}px)`);
check("closed item has zero height", (await h("#fa2")) === 0);
check("closed content is visibility:hidden", (await vis("#fa2")) === "hidden");

// focus cannot enter closed content
await page.evaluate(() => document.querySelector("#hidden-link").focus());
check("link inside closed panel cannot take focus", await page.evaluate(() => document.activeElement?.id !== "hidden-link"));

// the real transition is configured (duration > 0 on the grid rows)
const realDuration = await page.$eval("#fa2", (el) => getComputedStyle(el).transitionDuration.split(",").map((v) => parseFloat(v) * (v.trim().endsWith("ms") ? 1 : 1000)));
check("height transition has a real duration", realDuration[0] > 100, `(${realDuration[0]}ms)`);

// the demo accordion itself: clicking really switches panels (single mode)
await page.click('[aria-controls="fa2"]');
await wait(900);
check("previous item closed (single mode)", (await h("#fa1")) === 0);
await page.evaluate(() => document.querySelector("#hidden-link").focus());
check("link inside open panel can take focus", await page.evaluate(() => document.activeElement?.id === "hidden-link"));

// reduced motion: no animation, immediate
await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
await page.click('[aria-controls="fa3"]');
await wait(40);
check("reduced motion: opens immediately", (await h("#fa3")) > 20, `(${await h("#fa3")}px after 40ms)`);

// collapsible outside an accordion
await page.click("[data-collapsible-trigger]");
await wait(60);
check("collapsible opens", (await h("#advc")) > 10);
// stepper: connector after a completed step is accent-coloured, after the current one it is not
const conn = await page.evaluate(() => [...document.querySelectorAll("[data-ui=stepper] > [data-ui=stepper-item]")].slice(0, 2).map((li) => getComputedStyle(li, "::after").backgroundColor));
check("stepper: connector after a completed step differs from the pending one", conn[0] !== conn[1], `(${conn[0]} vs ${conn[1]})`);

// aspect-ratio really keeps 16:9
const ar = await page.$eval("#ar1", (el) => { const r = el.getBoundingClientRect(); return r.width / r.height; });
check("aspect-ratio keeps 16:9", Math.abs(ar - 16 / 9) < 0.02, `(${ar.toFixed(3)})`);

// scroll-area: keyboard reachable + scroll-driven edge fades
check("scroll-area is focusable", await page.$eval("#sa1", (el) => el.tabIndex === 0));
check("scroll-area really scrolls", await page.$eval("#sa1", (el) => el.scrollHeight > el.clientHeight));
const fade = () => page.$eval("#sa1", (el) => { const c = getComputedStyle(el); return [c.getPropertyValue("--ui-fade-start").trim(), c.getPropertyValue("--ui-fade-end").trim()]; });
const scrollTo = async (where) => { await page.$eval("#sa1", (el, w) => { el.scrollTop = w === "top" ? 0 : w === "bottom" ? el.scrollHeight : (el.scrollHeight - el.clientHeight) / 2; }, where); await wait(120); };
if (await page.evaluate(() => CSS.supports("animation-timeline: scroll()"))) {
  await scrollTo("top"); let [a, b] = await fade();
  check("fade: nothing faded at the start edge, end edge faded", a === "0px" && b === "32px", `(start ${a}, end ${b})`);
  await scrollTo("middle"); [a, b] = await fade();
  check("fade: both edges faded in the middle", a === "32px" && b === "32px", `(start ${a}, end ${b})`);
  await scrollTo("bottom"); [a, b] = await fade();
  check("fade: end edge clear at the bottom", a === "32px" && b === "0px", `(start ${a}, end ${b})`);
} else console.log("skip scroll-driven fade (not supported by this browser): content simply scrolls");

await browser.close();
if (failed) process.exit(1);
