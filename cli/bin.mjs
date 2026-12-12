#!/usr/bin/env node
// @moeinmnia/ui CLI — zero dependencies (Node >= 18).
//   ui init [--root <dir>] [--skin soft,brutal]
//   ui add <item...> [--overwrite]
//   ui list
//   ui diff [item...]
import { parseArgs } from "node:util";
import { readFile, writeFile, mkdir, access } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";

const DEFAULT_REGISTRY = fileURLToPath(new URL("../registry/", import.meta.url));
const CONFIG = "ui.json";
const LOCK = "ui.lock.json";

const tty = process.stdout.isTTY;
const paint = (code) => (text) => (tty ? `\x1b[${code}m${text}\x1b[0m` : text);
const dim = paint(2), green = paint(32), yellow = paint(33), red = paint(31), bold = paint(1);

const sha = (text) => createHash("sha256").update(text.replace(/\r\n/g, "\n")).digest("hex");
const exists = (p) => access(p).then(() => true, () => false);
const posix = (p) => p.split(path.sep).join("/");

class CliError extends Error {}

/* ------------------------------------------------------------------ trust boundary: registry data is untrusted */

const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FILE_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/; // a bare file name: no separators, no leading dot, no NUL
const TYPES = new Set(["primitive", "component", "skin", "style"]);

function assertInside(base, abs, what) {
  const rel = path.relative(base, abs);
  if (rel === ".." || rel.startsWith(".." + path.sep) || path.isAbsolute(rel)) throw new CliError(`Refusing to write outside the target folder: ${what}`);
}

/** Integrity + shape check of one registry item. Runs before anything is written. */
function verifyItem(item, expectedName) {
  if (!item || typeof item !== "object" || item.name !== expectedName || !TYPES.has(item.type) || !Array.isArray(item.files) || !Array.isArray(item.dependencies))
    throw new CliError(`Registry item "${expectedName}" is malformed.`);
  for (const dep of item.dependencies) if (typeof dep !== "string" || !NAME_RE.test(dep)) throw new CliError(`Item "${expectedName}" lists an invalid dependency name.`);
  for (const file of item.files) {
    if (typeof file?.name !== "string" || !FILE_RE.test(file.name) || file.name.includes("..") || typeof file.content !== "string")
      throw new CliError(`Item "${expectedName}" contains an unsafe file name: ${JSON.stringify(file?.name)}`);
    if (sha(file.content) !== file.hash) throw new CliError(`Integrity check failed for ${expectedName}/${file.name} (sha256 mismatch). Nothing was written.`);
  }
  if (sha(item.files.map((f) => f.hash).join("")) !== item.hash) throw new CliError(`Integrity check failed for item "${expectedName}" (item hash mismatch). Nothing was written.`);
}

/* ------------------------------------------------------------------ registry access (path or URL) */

async function fetchJson(source, rel) {
  if (/^https?:\/\//.test(source)) {
    const url = source.replace(/\/?$/, "/") + rel;
    const res = await fetch(url);
    if (!res.ok) throw new CliError(`Could not fetch ${url} (${res.status})`);
    return res.json();
  }
  const file = path.join(source, rel);
  if (!(await exists(file))) throw new CliError(`Registry file not found: ${file}`);
  return JSON.parse(await readFile(file, "utf8"));
}

/** Resolve names + dependencies, dependencies first. */
async function resolve(source, names) {
  const index = await fetchJson(source, "index.json");
  const known = new Set(index.items.map((i) => i.name));
  const ordered = [];
  const seen = new Set();
  const visit = async (name, via) => {
    if (seen.has(name)) return;
    if (typeof name !== "string" || !NAME_RE.test(name)) throw new CliError(`Invalid item name ${JSON.stringify(name)}${via ? ` (required by ${via})` : ""}.`);
    if (!known.has(name)) {
      throw new CliError(`Unknown item "${name}"${via ? ` (required by ${via})` : ""}. Run "ui list" to see what exists.`);
    }
    seen.add(name);
    const item = await fetchJson(source, `r/${name}.json`);
    verifyItem(item, name);
    for (const dep of item.dependencies) await visit(dep, name);
    ordered.push(item);
  };
  for (const name of names) await visit(name);
  return ordered;
}

/* ------------------------------------------------------------------ project state */

async function readJsonIfExists(file, fallback) {
  return (await exists(file)) ? JSON.parse(await readFile(file, "utf8")) : fallback;
}

async function loadProject(cwd) {
  const config = await readJsonIfExists(path.join(cwd, CONFIG), null);
  if (!config) throw new CliError(`No ${CONFIG} found. Run "ui init" first.`);
  const lock = await readJsonIfExists(path.join(cwd, LOCK), { version: 1, items: {} });
  if (typeof config.root !== "string" || !config.root) throw new CliError(`${CONFIG}: "root" must be a relative folder.`);
  assertInside(cwd, path.resolve(cwd, config.root), `${CONFIG} root ${JSON.stringify(config.root)}`);
  return { cwd, config, lock, source: config.registry ?? DEFAULT_REGISTRY };
}

const saveLock = (project) => writeFile(path.join(project.cwd, LOCK), JSON.stringify(project.lock, null, 2) + "\n");

function targetOf(config, item, file) {
  const sub = { primitive: "primitives", skin: "skins", component: "", style: "" }[item.type];
  return posix(path.join(config.root, sub, file.name));
}

/** ui.css is generated from the lock: base -> skins -> components, so it never drifts. */
async function writeAggregator(project) {
  const { config, lock, cwd } = project;
  const rank = { style: 0, skin: 1, component: 2 };
  const imports = Object.values(lock.items)
    .filter((entry) => rank[entry.type] !== undefined)
    .sort((a, b) => rank[a.type] - rank[b.type] || a.name.localeCompare(b.name))
    .flatMap((entry) => Object.keys(entry.files).filter((f) => f.endsWith(".css")))
    .map((f) => `@import "./${posix(path.relative(config.root, f))}";`);
  const body = `/* Generated by @moeinmnia/ui — import this file once. Edit the component files, not this one. */\n${imports.join("\n")}\n`;
  const file = path.join(cwd, config.root, "ui.css");
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, body);
}

/* ------------------------------------------------------------------ commands */

async function install(project, names, { overwrite }) {
  const items = await resolve(project.source, names);
  for (const item of items) {
    const prior = project.lock.items[item.name];
    const entry = { type: item.type, name: item.name, hash: item.hash, files: {} };
    let note = green("added");

    const missing = prior ? await missingFiles(project, prior) : [];
    if (prior && prior.hash === item.hash && !missing.length) {
      const modified = await modifiedFiles(project, prior);
      note = modified.length ? yellow(`up to date (local edits kept: ${modified.join(", ")})`) : dim("up to date");
      console.log(`  ${item.name.padEnd(24)} ${note}`);
      continue;
    }

    for (const file of item.files) {
      const target = targetOf(project.config, item, file);
      const abs = path.join(project.cwd, target);
      assertInside(path.resolve(project.cwd, project.config.root), abs, target);
      const current = (await exists(abs)) ? await readFile(abs, "utf8") : null;
      const lockedHash = prior?.files[target];

      const userChanged = current !== null && (lockedHash ? sha(current) !== lockedHash : sha(current) !== file.hash);
      if (userChanged && !overwrite) {
        entry.files[target] = lockedHash ?? sha(current);
        note = yellow(`skipped ${target} (modified locally — use --overwrite, or "ui diff ${item.name}")`);
        continue;
      }
      await mkdir(path.dirname(abs), { recursive: true });
      await writeFile(abs, file.content);
      entry.files[target] = file.hash;
      if (prior) note = green("updated");
    }
    project.lock.items[item.name] = entry;
    console.log(`  ${item.name.padEnd(24)} ${note}`);
  }
  await saveLock(project);
  await writeAggregator(project);
}

async function missingFiles(project, entry) {
  const out = [];
  for (const target of Object.keys(entry.files)) if (!(await exists(path.join(project.cwd, target)))) out.push(target);
  return out;
}

async function modifiedFiles(project, entry) {
  const out = [];
  for (const [target, hash] of Object.entries(entry.files)) {
    const abs = path.join(project.cwd, target);
    if (!(await exists(abs)) || sha(await readFile(abs, "utf8")) !== hash) out.push(path.basename(target));
  }
  return out;
}

async function cmdInit(args, cwd) {
  const { values } = parseArgs({ args, options: { root: { type: "string" }, skin: { type: "string" }, registry: { type: "string" } } });
  if (await exists(path.join(cwd, CONFIG))) throw new CliError(`${CONFIG} already exists.`);
  const root = values.root ?? ((await exists(path.join(cwd, "src"))) ? "src/components/ui" : "components/ui");
  const config = { root: posix(root), ...(values.registry ? { registry: values.registry } : {}) };
  await writeFile(path.join(cwd, CONFIG), JSON.stringify(config, null, 2) + "\n");

  const project = await loadProject(cwd);
  const skins = (values.skin ?? "").split(",").filter(Boolean).map((s) => `skin-${s}`);
  console.log(bold("Initializing @moeinmnia/ui"));
  await install(project, ["base", ...skins], { overwrite: false });
  console.log(`\nNext:\n  1. import "./${config.root}/ui.css" once (e.g. in your app entry)\n  2. ${dim('<html data-ui-skin="brutal">')} to pick a skin (default is the neutral zinc look)\n  3. npx @moeinmnia/ui add button dialog`);
}

async function cmdAdd(args, cwd) {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { overwrite: { type: "boolean", default: false } } });
  if (!positionals.length) throw new CliError("Usage: ui add <item...>");
  const project = await loadProject(cwd);
  await install(project, positionals, { overwrite: values.overwrite });
}

async function cmdList(_args, cwd) {
  const config = await readJsonIfExists(path.join(cwd, CONFIG), {});
  const index = await fetchJson(config.registry ?? DEFAULT_REGISTRY, "index.json");
  const lock = await readJsonIfExists(path.join(cwd, LOCK), { items: {} });
  for (const type of ["component", "primitive", "style", "skin"]) {
    console.log(bold(`\n${type}s`));
    for (const item of index.items.filter((i) => i.type === type)) {
      const mark = lock.items[item.name] ? green("●") : dim("○");
      console.log(`  ${mark} ${item.name.padEnd(24)} ${dim(item.description)}`);
    }
  }
}

async function cmdDiff(args, cwd) {
  const { positionals } = parseArgs({ args, allowPositionals: true, options: {} });
  const project = await loadProject(cwd);
  const names = positionals.length ? positionals : Object.keys(project.lock.items);
  let drift = false;
  for (const name of names) {
    const entry = project.lock.items[name];
    if (!entry) throw new CliError(`"${name}" is not installed.`);
    const upstream = await fetchJson(project.source, `r/${name}.json`);
    const upstreamHashes = Object.fromEntries(upstream.files.map((f) => [targetOf(project.config, upstream, f), f.hash]));
    for (const [target, lockedHash] of Object.entries(entry.files)) {
      const abs = path.join(project.cwd, target);
      const local = (await exists(abs)) ? sha(await readFile(abs, "utf8")) : null;
      const flags = [];
      if (local === null) flags.push(red("missing locally"));
      else if (local !== lockedHash) flags.push(yellow("modified locally"));
      if (upstreamHashes[target] && upstreamHashes[target] !== lockedHash) flags.push(yellow("upstream changed"));
      if (flags.length) drift = true;
      console.log(`  ${target.padEnd(44)} ${flags.join(", ") || dim("in sync")}`);
    }
  }
  if (drift) console.log(dim('\nRe-run "ui add <item> --overwrite" to take upstream (your edits are replaced).'));
}

/* ------------------------------------------------------------------ entry */

const COMMANDS = { init: cmdInit, add: cmdAdd, list: cmdList, diff: cmdDiff };
const HELP = `${bold("@moeinmnia/ui")}
  init [--root dir] [--skin soft,brutal]   set up config, tokens and skins
  add <item...> [--overwrite]              copy components (+ dependencies) into your project
  list                                     show everything available
  diff [item...]                           show local edits and upstream changes`;

const [command, ...rest] = process.argv.slice(2);
try {
  if (!command || command === "--help" || command === "-h") console.log(HELP);
  else if (!COMMANDS[command]) throw new CliError(`Unknown command "${command}".\n\n${HELP}`);
  else await COMMANDS[command](rest, process.cwd());
} catch (error) {
  console.error(red(error instanceof CliError ? error.message : error?.stack ?? String(error)));
  process.exit(1);
}
