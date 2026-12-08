// Real browser check of the static docs site, served with a strict CSP (what a locked-down host would send).
import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";
import http from "node:http";
import { readFile, readdir, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const site = path.join(repo, "docs", "site");
const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; object-src 'none'";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };

const server = http.createServer(async (req, res) => {
  try {
    const name = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, "") || "index.html";
    const file = path.resolve(site, name);
    if (!file.startsWith(site + path.sep)) { res.writeHead(403).end(); return; } // no traversal out of docs/site
    res.writeHead(200, { "content-type": (TYPES[path.extname(file)] ?? "text/plain") + "; charset=utf-8", "content-security-policy": CSP });
    res.end(await readFile(file));
  } catch { res.writeHead(404).end(); }
}).listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: "shell" });
const page = await browser.newPage();
await page.setViewport({ width: 1100, height: 760 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => ["error", "warning"].includes(m.type()) && errors.push(m.text()));

let failed = false;
const check = (name, ok, detail = "") => { failed ||= !ok; console.log(`${ok ? "ok  " : "FAIL"} ${name} ${detail}`); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// 1) every documented page mounts its Quickstart with no console errors / CSP violations
const documented = [];
for (const d of await readdir(path.join(repo, "registry", "items"))) {
  const meta = JSON.parse(await readFile(path.join(repo, "registry", "items", d, "meta.json"), "utf8"));
  if (meta.usage) documented.push(meta.name);
}
for (const name of documented) {
  errors.length = 0;
  await page.goto(`${base}${name}.html`, { waitUntil: "load" });
  await wait(120);
  const kids = await page.$eval(`[data-quickstart="${name}"]`, (el) => el.children.length);
  check(`${name}: Quickstart mounted, no errors/CSP violations`, kids > 0 && errors.length === 0, errors.length ? `(${errors[0].slice(0, 140)})` : `(${kids} nodes)`);
}

// 2) interactions on the popover page: real top layer, toolbar changes the real document
errors.length = 0;
await page.goto(`${base}popover.html`, { waitUntil: "load" });
await page.waitForSelector('[data-quickstart="popover"] button');
check("toolbar revealed by JS", await page.$eval("[data-toolbar]", (el) => !el.hidden));
await page.click('[data-quickstart="popover"] button'); await wait(120);
check("popover opens in the top layer", await page.evaluate(() => !!document.querySelector(":popover-open")));
await page.keyboard.press("Escape"); await wait(120);
check("Escape closes it", await page.evaluate(() => !document.querySelector(":popover-open")));
for (const [attr, value] of [["data-ui-skin", "brutal"], ["data-ui-theme", "dark"], ["dir", "rtl"], ["data-ui-shape", "sharp"]]) {
  await page.click(`button[data-attr="${attr}"][data-value="${value}"]`);
  check(`toolbar sets ${attr}=${value} on the stage`, (await page.$eval(".stage", (h, a) => h.getAttribute(a), attr)) === value);
}
check("docs chrome (<html>) is untouched by the toolbar", await page.$eval("html", (h) => !h.hasAttribute("dir") && !h.hasAttribute("data-ui-skin")));
// scoped skin must reach a top-layer overlay: open the popover inside the dark/brutal/rtl stage and read its real computed style
await page.click('[data-quickstart="popover"] button'); await wait(150);
const overlay = await page.evaluate(() => { const el = document.querySelector(":popover-open"); if (!el) return null; const c = getComputedStyle(el); return { dir: c.direction, scheme: c.colorScheme, radius: c.borderTopLeftRadius }; });
check("popover in top layer inherits stage dir/theme/shape", overlay && overlay.dir === "rtl" && overlay.scheme.includes("dark") && overlay.radius === "0px", JSON.stringify(overlay));
await page.keyboard.press("Escape"); await wait(100);
await page.click('button[data-attr="dir"][data-value="ltr"]');
check("ltr removes the dir attribute again", (await page.$eval(".stage", (h) => h.getAttribute("dir"))) === null);
check("no console errors on the popover page", errors.length === 0, errors[0] ?? "");

// 3) screenshots to LOOK at (light/default and dark+brutal+rtl)
await mkdir("/tmp/site-shots", { recursive: true });
await page.goto(`${base}dialog.html`, { waitUntil: "load" }); await wait(150);
await page.screenshot({ path: "/tmp/site-shots/dialog-default.png" });
await page.click('button[data-attr="data-ui-skin"][data-value="brutal"]');
await page.click('button[data-attr="data-ui-theme"][data-value="dark"]');
await page.click('button[data-attr="dir"][data-value="rtl"]'); await wait(150);
await page.click('[data-quickstart="dialog"] button'); await wait(250);
await page.screenshot({ path: "/tmp/site-shots/dialog-brutal-dark-rtl.png" });

// 4) the server itself refuses path traversal
const r = await fetch(`${base}..%2f..%2fpackage.json`);
check("server refuses traversal outside docs/site", r.status !== 200);

await browser.close(); server.close();
console.log(failed ? "\nSITE CHECK FAILED" : "\nsite check passed");
process.exit(failed ? 1 : 0);
