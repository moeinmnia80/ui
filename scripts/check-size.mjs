// Size budgets: gzip(minified JS) and gzip(minified CSS) per registry item vs meta.budget.
import { readFile, readdir } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { transform } from "esbuild";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "registry", "r");
const items = {};
for (const f of await readdir(dir)) {
  const item = JSON.parse(await readFile(path.join(dir, f), "utf8"));
  let js = 0, css = 0;
  for (const file of item.files) {
    const ext = path.extname(file.name);
    const loader = { ".ts": "ts", ".tsx": "tsx", ".css": "css" }[ext];
    const out = await transform(file.content, { loader, minify: true, jsx: "automatic", format: "esm", target: "es2022" });
    const size = gzipSync(out.code, { level: 9 }).length;
    if (ext === ".css") css += size; else js += size;
  }
  items[item.name] = { item, js, css };
}

const closure = (name, seen = new Set()) => {
  if (seen.has(name)) return seen;
  seen.add(name);
  items[name].item.dependencies.forEach((d) => closure(d, seen));
  return seen;
};

let failed = false;
console.log("item".padEnd(24), "js(gz)".padStart(8), "css(gz)".padStart(8), "  budget      with deps (js/css)");
for (const [name, { item, js, css }] of Object.entries(items)) {
  const b = item.budget ?? {};
  const over = (b.gzipJs !== undefined && js > b.gzipJs) || (b.gzipCss !== undefined && css > b.gzipCss);
  if (over) failed = true;
  const deps = [...closure(name)].reduce((a, n) => [a[0] + items[n].js, a[1] + items[n].css], [0, 0]);
  console.log(
    name.padEnd(24), String(js).padStart(8), String(css).padStart(8),
    `  ${over ? "OVER " : "ok   "} ${(b.gzipJs ?? "-") + "/" + (b.gzipCss ?? "-")}`.padEnd(14),
    `${deps[0]}/${deps[1]}`
  );
}
if (failed) { console.error("\nSize budget exceeded."); process.exit(1); }
