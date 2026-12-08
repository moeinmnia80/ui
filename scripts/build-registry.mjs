// Builds registry/index.json and registry/r/<name>.json from registry/items/*.
// Each item JSON embeds file contents + sha256 hashes so the CLI needs only static files (works from a CDN).
import { readdir, readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "registry");
const itemsDir = path.join(root, "items");
const outDir = path.join(root, "r");

const sha = (text) => createHash("sha256").update(text.replace(/\r\n/g, "\n")).digest("hex");
const TYPES = new Set(["primitive", "component", "style", "skin"]);

await rm(outDir, { recursive: true, force: true });
await mkdir(outDir, { recursive: true });

const index = [];
const names = new Set();

for (const dir of (await readdir(itemsDir)).sort()) {
  const meta = JSON.parse(await readFile(path.join(itemsDir, dir, "meta.json"), "utf8"));
  if (meta.name !== dir) throw new Error(`${dir}: meta.name must equal the folder name`);
  if (!TYPES.has(meta.type)) throw new Error(`${dir}: unknown type "${meta.type}"`);
  names.add(meta.name);

  const files = [];
  for (const name of meta.files) {
    const content = await readFile(path.join(itemsDir, dir, name), "utf8");
    files.push({ name, hash: sha(content), content });
  }
  const hash = sha(files.map((f) => f.hash).join(""));
  await writeFile(path.join(outDir, `${meta.name}.json`), JSON.stringify({ ...meta, hash, files }, null, 2) + "\n");
  index.push({ name: meta.name, type: meta.type, description: meta.description, dependencies: meta.dependencies, hash });
}

for (const item of index)
  for (const dep of item.dependencies)
    if (!names.has(dep)) throw new Error(`${item.name} depends on unknown item "${dep}"`);

await writeFile(path.join(root, "index.json"), JSON.stringify({ version: 1, items: index }, null, 2) + "\n");
console.log(`registry: ${index.length} items`);
