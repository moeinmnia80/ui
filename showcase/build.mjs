import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const r = await build({ entryPoints: { app: "showcase/main.tsx" }, bundle: true, write: false, outdir: "showcase/.dist", jsx: "automatic", format: "iife", target: "es2022", minify: true, loader: { ".css": "css" }, define: { "process.env.NODE_ENV": '"production"' }, logLevel: "error" });
const js = r.outputFiles.find((f) => f.path.endsWith(".js")).text, css = r.outputFiles.find((f) => f.path.endsWith(".css")).text + readFileSync("showcase/page.css", "utf8");
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>@moeinmnia/ui — live showcase</title>
<meta name="claude:search" content="Live showcase of a zero-dependency React UI library. Real settings form, team list with menus and tooltips, deploy stepper and docs card. Switch between six skins, dark mode, RTL (Persian) and sharp corners. Similar to shadcn/ui.">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<style>:root{box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}${css}</style></head>
<body><div id="root"></div><script>${js.replace(/<\/script>/g, "<\\/script>")}</script></body></html>`;
mkdirSync("/mnt/user-data/outputs", { recursive: true });
writeFileSync("/mnt/user-data/outputs/moeinmnia-ui-showcase.html", html);
console.log("bytes", html.length);
