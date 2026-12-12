// Real-browser check: the contrast mode really strengthens control borders, in every skin.
import { launchBrowser } from "../lib/browser.mjs";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { P } from "../lib/paths.mjs";

const browser = await launchBrowser();
const page = await browser.newPage();
await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "light" }]);
await page.goto(pathToFileURL(path.join(P.demo, "index.html")).href);
await page.addStyleTag({ content: "*,*::before,*::after{transition:none!important;animation:none!important}" }); // read final colours, not mid-transition ones

// relative luminance of the computed input border colour against white (light theme)
const probe = () => page.evaluate(() => {
  const el = document.querySelector('#t1');
  const c = document.createElement("canvas").getContext("2d");
  c.fillStyle = getComputedStyle(el).borderTopColor;
  c.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = c.getImageData(0, 0, 1, 1).data;
  const lin = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const L = (R, G, B) => 0.2126 * lin(R) + 0.7152 * lin(G) + 0.0722 * lin(B);
  const bg = [255, 255, 255]; // composite over white
  const mix = [r, g, b].map((v, i) => v * (a / 255) + bg[i] * (1 - a / 255));
  const l1 = L(...bg) + 0.05, l2 = L(...mix) + 0.05;
  return Math.max(l1, l2) / Math.min(l1, l2);
});

let failed = false;
for (const skin of ["", "violet", "soft", "paper"]) { // glass/brutal use translucent or custom borders: checked visually
  await page.evaluate((s) => {
    const r = document.documentElement; r.removeAttribute("data-ui-contrast");
    s ? r.setAttribute("data-ui-skin", s) : r.removeAttribute("data-ui-skin");
  }, skin);
  const normal = await probe();
  await page.evaluate(() => document.documentElement.setAttribute("data-ui-contrast", "more"));
  const more = await probe();
  const ok = more >= 3 && more >= normal; // already-strong skins (violet, paper) may stay as they are
  failed ||= !ok;
  console.log(`${(skin || "default").padEnd(8)} input border contrast: ${normal.toFixed(2)}:1 -> ${more.toFixed(2)}:1 ${ok ? "ok" : "FAIL (needs >= 3:1 and never weaker)"}`);
}
await browser.close();
if (failed) process.exit(1);
