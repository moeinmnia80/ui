// Static docs site -> docs/site/ (index.html, <item>.html, app.js, ui.css, site.css).
// Self-contained and relative-linked: drop the folder on any host. Needs `npm run playground` + `build:quickstarts` first.
import { build } from "esbuild";
import { readdir, readFile, writeFile, mkdir, rm, cp } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "docs", "site");
const tmp = path.join(root, "site", ".dist");
const common = { bundle: true, jsx: "automatic", target: "es2022", logLevel: "error", define: { "process.env.NODE_ENV": '"production"' } };

await rm(out, { recursive: true, force: true });
await rm(tmp, { recursive: true, force: true });
await mkdir(out, { recursive: true });

// 1) client bundle (live Quickstarts + toolbar) and the library CSS, exactly what the CLI installs
await build({ ...common, entryPoints: { app: path.join(root, "site", "entry-client.tsx") }, outdir: out, format: "iife", minify: true });
await build({ ...common, entryPoints: { "ui": path.join(root, "playground", "components", "ui", "ui.css") }, outdir: out, minify: true, loader: { ".css": "css" } });
await cp(path.join(root, "site", "site.css"), path.join(out, "site.css"));

// 2) server bundle for page templates (react-dom/server is a devDependency, never shipped)
await build({ ...common, entryPoints: { render: path.join(root, "site", "render.tsx") }, outdir: tmp, format: "cjs", platform: "node", outExtension: { ".js": ".cjs" } });
const { renderIndex, renderItem } = createRequire(import.meta.url)(path.join(tmp, "render.cjs"));

const itemsDir = path.join(root, "registry", "items");
const items = [];
for (const dir of (await readdir(itemsDir)).sort()) items.push(JSON.parse(await readFile(path.join(itemsDir, dir, "meta.json"), "utf8")));

await writeFile(path.join(out, "index.html"), renderIndex(items));
for (const item of items) await writeFile(path.join(out, `${item.name}.html`), renderItem(item, items));
await rm(tmp, { recursive: true, force: true });
console.log(`site: ${items.length + 1} pages -> docs/site/`);
