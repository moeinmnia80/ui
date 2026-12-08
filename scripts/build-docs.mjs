// Generates agent-facing docs from registry/items/*/meta.json (single source of truth):
//   docs/llms.txt            short index (llmstxt.org format)
//   docs/llms-full.txt       every item with a11y, budget, deps, usage
//   docs/skill/SKILL.md      skill file for coding agents
// Zero dependencies, deterministic output (no timestamps) so CI can diff it.
import { readdir, readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const itemsDir = path.join(root, "registry", "items");
const outDir = path.join(root, "docs");

const metas = [];
for (const dir of (await readdir(itemsDir)).sort()) metas.push(JSON.parse(await readFile(path.join(itemsDir, dir, "meta.json"), "utf8")));

const byType = (t) => metas.filter((m) => m.type === t);
const withUsage = metas.filter((m) => m.usage).length;
const line = (m) => `- ${m.name}: ${m.description}`;

const llms = [
  "# @moeinmnia/ui",
  "",
  "> Zero-dependency, copy-in React UI components (like shadcn/ui, but no Tailwind, no Radix, no runtime packages). Native-first (dialog, popover), CSS-skinnable via tokens, accessible, RTL and i18n first-class.",
  "",
  "Install one item: `npx @moeinmnia/ui add <name>` (copies source into your project, dependencies included). Never edit node_modules: you own the copied code.",
  "",
  "## Components",
  ...byType("component").map(line),
  "",
  "## Primitives (installed automatically as dependencies)",
  ...byType("primitive").map(line),
  "",
  "## Skins and styles (CSS tokens only)",
  ...[...byType("skin"), ...byType("style")].map(line),
  "",
  "## Optional",
  "- llms-full.txt: accessibility notes, size budgets and dependencies for every item",
  "",
].join("\n");

const full = [
  "# @moeinmnia/ui — full reference",
  "",
  ...metas.flatMap((m) => [
    `## ${m.name} (${m.type})`,
    m.description,
    `Install: npx @moeinmnia/ui add ${m.name}`,
    `Depends on: ${m.dependencies.length ? m.dependencies.join(", ") : "nothing"}`,
    `Budget (gzip bytes): js ${m.budget?.gzipJs ?? "-"}, css ${m.budget?.gzipCss ?? "-"}`,
    ...(m.a11y?.length ? ["Accessibility:", ...m.a11y.map((a) => `- ${a}`)] : []),
    ...(m.usage ? ["Usage:", "```tsx", m.usage, "```"] : ["Usage: (not documented yet)"]),
    "",
  ]),
].join("\n");

const skill = `---
name: moeinmnia-ui
description: Use when adding or customizing UI components from @moeinmnia/ui (zero-dependency copy-in React components). Covers install, skins, RTL, and the rules the code follows.
---

# @moeinmnia/ui

Components are copied into the project (like shadcn/ui). There are ${metas.length} registry items; ${withUsage} have a documented Quickstart.

## Do
- Install with \`npx @moeinmnia/ui add <name>\`; dependencies are resolved for you. Run \`npx @moeinmnia/ui list\` to see everything.
- Import the one CSS file once, then import components from the copied folder (relative imports).
- Switch look with attributes on \`<html>\` or any subtree: \`data-ui-skin\`, \`data-ui-theme\`, \`data-ui-shape="sharp"\`, \`data-ui-contrast="more"\`, \`dir="rtl"\`.
- Override styles with your own unlayered CSS; library CSS lives in \`@layer ui.*\`, so yours wins without \`!important\`.
- Pass every visible label as a prop (no hard-coded strings); use logical CSS properties only.
- Run \`npx @moeinmnia/ui diff\` before upgrading; \`add\` does not overwrite local edits.

## Do not
- Do not add runtime dependencies for things the library already has.
- Do not use innerHTML, dangerouslySetInnerHTML, eval, new Function or inline style strings; set CSS variables via style.setProperty.
- Do not branch on the skin inside TSX; skins are token files.

## Items
${metas.map(line).join("\n")}

Full details per item (accessibility, budgets, usage): see llms-full.txt.
`;

await mkdir(path.join(outDir, "skill"), { recursive: true });
await writeFile(path.join(outDir, "llms.txt"), llms);
await writeFile(path.join(outDir, "llms-full.txt"), full);
await writeFile(path.join(outDir, "skill", "SKILL.md"), skill);
console.log(`docs: ${metas.length} items, ${withUsage} with usage -> docs/{llms.txt,llms-full.txt,skill/SKILL.md}`);
