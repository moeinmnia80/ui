// One place that knows where everything lives. Every tooling script imports from here,
// so moving a folder means changing one line, not fifteen.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const at = (...p) => path.join(repo, ...p);

export const P = {
  // sources (hand-written)
  src: at("src"),
  docsApp: at("docs-app"),
  browserTests: at("tests", "browser"),
  // shipped to npm (generated, committed so CI can diff them)
  registry: at("registry"),
  docs: at("docs"),
  // scratch output, never committed (see .gitignore)
  build: at("build"),
  playground: at("build", "playground"),
  quickstarts: at("build", "quickstarts"),
  site: at("build", "site"),
  demo: at("build", "demo"),
  shots: at("build", "shots"),
  browserOut: at("build", "browser"),
};

/** Folder under src/ -> the registry `type` it must contain. */
export const GROUPS = { tokens: "style", skins: "skin", primitives: "primitive", components: "component" };

/** Registry item name for a folder: skins keep their public `skin-` prefix, the token file is `base`. */
const itemName = (group, folder) => (group === "skins" ? `skin-${folder}` : folder);

/** Every item under src/, validated. Returns [{ group, folder, dir, meta }] sorted by item name. */
export async function readItems() {
  const items = [];
  for (const [group, type] of Object.entries(GROUPS)) {
    for (const folder of await readdir(path.join(P.src, group))) {
      const dir = path.join(P.src, group, folder);
      const meta = JSON.parse(await readFile(path.join(dir, "meta.json"), "utf8"));
      if (meta.name !== itemName(group, folder)) throw new Error(`src/${group}/${folder}: meta.name must be "${itemName(group, folder)}", got "${meta.name}"`);
      if (meta.type !== type) throw new Error(`src/${group}/${folder}: meta.type must be "${type}", got "${meta.type}"`);
      items.push({ group, folder, dir, meta });
    }
  }
  return items.sort((a, b) => (a.meta.name < b.meta.name ? -1 : 1));
}
