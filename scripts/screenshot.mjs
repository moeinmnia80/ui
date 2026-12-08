// Visual check: renders demo/index.html for every skin x theme (and RTL) into ./shots.
// Needs the optional dev dependencies puppeteer-core + @sparticuz/chromium (a Chromium that ships inside the npm package).
import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(repo, "shots");
await mkdir(out, { recursive: true });

const browser = await puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: "shell" });
const skins = ["", "violet", "glass", "soft", "brutal", "paper"];
for (const skin of skins) {
  for (const scheme of ["light", "dark"]) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1360, height: 900, deviceScaleFactor: 1.5 });
    await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: scheme }]);
    await page.goto("file://" + path.join(repo, "demo", "index.html"));
    if (skin) await page.evaluate((s) => document.documentElement.setAttribute("data-ui-skin", s), skin);
    await new Promise((r) => setTimeout(r, 300));
    const file = path.join(out, `${skin || "default"}-${scheme}.png`);
    await page.screenshot({ path: file, fullPage: true });
    console.log("shot", path.relative(repo, file));
    await page.close();
  }
}
const rtl = await browser.newPage();
await rtl.setViewport({ width: 1360, height: 900, deviceScaleFactor: 1.5 });
await rtl.goto("file://" + path.join(repo, "demo", "index.html"));
await rtl.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
await rtl.screenshot({ path: path.join(out, "default-rtl.png"), fullPage: true });
await browser.close();
