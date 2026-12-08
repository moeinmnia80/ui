import { test } from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile, access } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const site = path.join(root, "docs", "site");
const items = [];
for (const d of await readdir(path.join(root, "registry", "items"))) items.push(JSON.parse(await readFile(path.join(root, "registry", "items", d, "meta.json"), "utf8")));
const pages = new Map();
for (const f of await readdir(site)) if (f.endsWith(".html")) pages.set(f, await readFile(path.join(site, f), "utf8"));
const exists = (p) => access(p).then(() => true, () => false);

test("one page per item plus index", () => {
  assert.equal(pages.size, items.length + 1);
  for (const i of items) assert.ok(pages.has(`${i.name}.html`), `missing page for ${i.name}`);
});

test("CSP-safe: only external scripts, no inline code, no event attributes, no inline style", () => {
  for (const [f, html] of pages) {
    const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
    for (const [, attrs, body] of scripts) { assert.match(attrs, /\bsrc="app\.js"/, f); assert.equal(body.trim(), "", `${f}: inline script`); }
    assert.doesNotMatch(html, /<[^<>]*\son[a-z]+\s*=/i, `${f}: event attribute`); // only inside real tags: text has < escaped
    assert.doesNotMatch(html, /<[^<>]*\sstyle\s*=/i, `${f}: inline style`);
  }
});

test("links: internal only, all resolve, no javascript:/data: URLs", async () => {
  for (const [f, html] of pages) {
    for (const [, href] of html.matchAll(/\b(?:href|src)="([^"]*)"/g)) {
      assert.doesNotMatch(href, /^\s*(javascript|data|vbscript):/i, `${f}: ${href}`);
      assert.doesNotMatch(href, /^(?:[a-z]+:)?\/\//i, `${f}: external link ${href}`);
      if (href.startsWith("#")) continue;
      assert.ok(await exists(path.join(site, href.split("#")[0])), `${f}: broken link ${href}`);
    }
  }
});

test("documented items get a live stage; undocumented say so honestly", () => {
  for (const i of items) {
    const html = pages.get(`${i.name}.html`);
    if (i.usage) assert.match(html, new RegExp(`data-quickstart="${i.name}"`), i.name);
    else { assert.doesNotMatch(html, /data-quickstart/, i.name); assert.match(html, /Not documented yet/, i.name); }
  }
});

test("page text is escaped (descriptions with < or & never become markup)", () => {
  for (const i of items) {
    if (!/[<>&]/.test(i.description)) continue;
    const html = pages.get(`${i.name}.html`);
    assert.ok(!html.includes(i.description), `${i.name}: raw description in HTML`);
  }
});
