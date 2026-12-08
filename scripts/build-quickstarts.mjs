// Turns every meta.json "usage" into a real .tsx file so Quickstarts are type-checked (tsc) and rendered (vitest).
// usage format: lines starting with "import" + ONE JSX expression, max 5 lines in total.
// "@/components/ui/x" in docs is rewritten to the playground copy that the real CLI installed.
import { readdir, readFile, writeFile, mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const itemsDir = path.join(root, "registry", "items");
const outDir = path.join(root, "tests", "quickstarts");
export const MAX_LINES = 5;

await rm(outDir, { recursive: true, force: true });
await mkdir(outDir, { recursive: true });

const names = [];
for (const dir of (await readdir(itemsDir)).sort()) {
  const meta = JSON.parse(await readFile(path.join(itemsDir, dir, "meta.json"), "utf8"));
  if (!meta.usage) continue;
  const lines = meta.usage.split("\n");
  if (lines.length > MAX_LINES) throw new Error(`${meta.name}: usage has ${lines.length} lines (max ${MAX_LINES})`);
  const imports = lines.filter((l) => l.startsWith("import "));
  const jsx = lines.filter((l) => !l.startsWith("import ")).join("\n");
  if (!imports.length || !jsx.trim()) throw new Error(`${meta.name}: usage needs import line(s) and a JSX expression`);
  const fixed = imports.map((l) => l.replace('"@/components/ui/', '"../../playground/components/ui/'));
  const file = `// GENERATED from registry/items/${meta.name}/meta.json — do not edit.\n${fixed.join("\n")}\n\nexport default function Quickstart() {\n  return (\n${jsx}\n  );\n}\n`;
  await writeFile(path.join(outDir, `${meta.name}.tsx`), file);
  names.push(meta.name);
}
const idx = names.map((n, i) => `import q${i} from "./${n}";`).join("\n") + `\n\nexport const quickstarts = { ${names.map((n, i) => `${JSON.stringify(n)}: q${i}`).join(", ")} } as const;\n`;
await writeFile(path.join(outDir, "index.ts"), idx);
console.log(`quickstarts: ${names.length} generated`);
