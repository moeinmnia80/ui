// Visual check: renders build/demo/index.html for every skin x theme (and RTL) into build/shots.
// Needs the optional dev dependencies puppeteer-core + @sparticuz/chromium (or your installed Chrome/Edge, see tooling/lib/browser.mjs).
import { launchBrowser } from "../lib/browser.mjs";
import { pathToFileURL } from "node:url";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { P } from "../lib/paths.mjs";

const out = P.shots;
await mkdir(out, { recursive: true });

const browser = await launchBrowser();
const skins = ["", "violet", "glass", "soft", "brutal", "paper"];
for (const skin of skins) {
  for (const scheme of ["light", "dark"]) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1360, height: 900, deviceScaleFactor: 1.5 });
    await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: scheme }]);
    await page.goto(pathToFileURL(path.join(P.demo, "index.html")).href);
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
await rtl.goto(pathToFileURL(path.join(P.demo, "index.html")).href);
await rtl.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
await rtl.screenshot({ path: path.join(out, "default-rtl.png"), fullPage: true });
await browser.close();
