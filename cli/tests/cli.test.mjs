import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync, cpSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const cli = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "bin.mjs");
const sandbox = () => mkdtempSync(path.join(tmpdir(), "ui-cli-"));
const run = (cwd, ...args) => spawnSync("node", [cli, ...args], { cwd, encoding: "utf8" });
const read = (cwd, rel) => readFileSync(path.join(cwd, rel), "utf8");

test("init writes config, tokens, chosen skins and a generated ui.css", () => {
  const cwd = sandbox();
  const r = run(cwd, "init", "--skin", "brutal");
  assert.equal(r.status, 0, r.stderr);
  assert.ok(existsSync(path.join(cwd, "ui.json")));
  assert.equal(JSON.parse(read(cwd, "ui.json")).root, "components/ui");
  assert.match(read(cwd, "components/ui/ui.css"), /@import "\.\/base\.css";\n@import "\.\/skins\/brutal\.css";/);
  rmSync(cwd, { recursive: true });
});

test("init picks src/components/ui when src/ exists, and refuses to run twice", () => {
  const cwd = sandbox();
  execFileSync("mkdir", [path.join(cwd, "src")]);
  assert.equal(run(cwd, "init").status, 0);
  assert.equal(JSON.parse(read(cwd, "ui.json")).root, "src/components/ui");
  assert.notEqual(run(cwd, "init").status, 0);
  rmSync(cwd, { recursive: true });
});

test("add copies a component with its dependency graph and registers its css", () => {
  const cwd = sandbox();
  run(cwd, "init");
  const r = run(cwd, "add", "dialog");
  assert.equal(r.status, 0, r.stderr);
  for (const f of ["dialog.tsx", "dialog.css", "primitives/slot.tsx", "primitives/compose-refs.ts", "primitives/use-presence.ts"])
    assert.ok(existsSync(path.join(cwd, "components/ui", f)), f);
  assert.ok(!existsSync(path.join(cwd, "components/ui/button.tsx")), "unrelated components are not installed");
  assert.match(read(cwd, "components/ui/ui.css"), /@import "\.\/dialog\.css";/);
  assert.ok(JSON.parse(read(cwd, "ui.lock.json")).items.dialog);
  rmSync(cwd, { recursive: true });
});

test("add is idempotent and never clobbers local edits", () => {
  const cwd = sandbox();
  run(cwd, "init");
  run(cwd, "add", "button");
  const file = path.join(cwd, "components/ui/button.tsx");
  writeFileSync(file, read(cwd, "components/ui/button.tsx") + "\n// my edit\n");

  const again = run(cwd, "add", "button");
  assert.equal(again.status, 0);
  assert.match(read(cwd, "components/ui/button.tsx"), /my edit/);

  const diff = run(cwd, "diff", "button");
  assert.match(diff.stdout, /modified locally/);

  assert.equal(run(cwd, "add", "button", "--overwrite").status, 0);
  rmSync(cwd, { recursive: true });
});

test("add restores a deleted file", () => {
  const cwd = sandbox();
  run(cwd, "init");
  run(cwd, "add", "button");
  rmSync(path.join(cwd, "components/ui/button.css"));
  run(cwd, "add", "button");
  assert.ok(existsSync(path.join(cwd, "components/ui/button.css")));
  rmSync(cwd, { recursive: true });
});

test("a user's own pre-existing file is not overwritten", () => {
  const cwd = sandbox();
  run(cwd, "init");
  execFileSync("mkdir", ["-p", path.join(cwd, "components/ui")]);
  writeFileSync(path.join(cwd, "components/ui/button.tsx"), "// mine");
  run(cwd, "add", "button");
  assert.equal(read(cwd, "components/ui/button.tsx"), "// mine");
  rmSync(cwd, { recursive: true });
});

test("unknown items and missing init fail with a helpful message", () => {
  const cwd = sandbox();
  const noInit = run(cwd, "add", "button");
  assert.equal(noInit.status, 1);
  assert.match(noInit.stderr, /ui init/);
  run(cwd, "init");
  const unknown = run(cwd, "add", "nope");
  assert.equal(unknown.status, 1);
  assert.match(unknown.stderr, /Unknown item "nope"/);
  rmSync(cwd, { recursive: true });
});

test("list shows installed state", () => {
  const cwd = sandbox();
  run(cwd, "init");
  run(cwd, "add", "button");
  const out = run(cwd, "list").stdout;
  assert.match(out, /button/);
  assert.match(out, /dialog/);
  rmSync(cwd, { recursive: true });
});

/* ------------------------------------------------------------------ the registry is untrusted input */

const repoRegistry = path.resolve(path.dirname(cli), "..", "registry");
const sha = (t) => createHash("sha256").update(t.replace(/\r\n/g, "\n")).digest("hex");
/** A project whose ui.json points at a private copy of the registry that the test may corrupt. */
function evilProject(mutate) {
  const parent = sandbox(), cwd = path.join(parent, "proj"), reg = path.join(parent, "reg");
  mkdirSync(cwd); cpSync(repoRegistry, reg, { recursive: true });
  run(cwd, "init");
  const cfg = JSON.parse(read(cwd, "ui.json")); cfg.registry = reg; writeFileSync(path.join(cwd, "ui.json"), JSON.stringify(cfg));
  const rf = path.join(reg, "r", "button.json"), item = JSON.parse(readFileSync(rf, "utf8"));
  mutate(item, reg);
  writeFileSync(rf, JSON.stringify(item));
  return { parent, cwd, lockBefore: read(cwd, "ui.lock.json") };
}
const refused = (t, pattern) => {
  const r = run(t.cwd, "add", "button");
  assert.notEqual(r.status, 0, "must exit non-zero");
  assert.match(r.stderr, pattern);
  assert.equal(read(t.cwd, "ui.lock.json"), t.lockBefore, "lock untouched");
  assert.ok(!existsSync(path.join(t.cwd, "components/ui/button.tsx")), "nothing written");
};

test("tampered file content is refused (sha256 mismatch) before anything is written", () => {
  const t = evilProject((item) => { item.files[0].content += "\n// injected\n"; });
  refused(t, /Integrity check failed/);
  rmSync(t.parent, { recursive: true });
});

test("a mismatching item hash is refused", () => {
  const t = evilProject((item) => { item.hash = "0".repeat(64); });
  refused(t, /item hash mismatch/);
  rmSync(t.parent, { recursive: true });
});

test("path traversal in a file name is refused even when the attacker recomputes the hash", () => {
  for (const name of ["../../../ui-pwned.txt", "../ui-pwned.txt", "/tmp/ui-pwned.txt", "sub/ui-pwned.txt", ".hidden", "a\u0000b"]) {
    const t = evilProject((item) => {
      item.files[0].name = name; item.files[0].content = "pwned"; item.files[0].hash = sha("pwned");
      item.hash = sha(item.files.map((f) => f.hash).join(""));
    });
    refused(t, /unsafe file name/);
    for (const dir of [t.cwd, t.parent, path.dirname(t.parent), "/tmp"]) assert.ok(!existsSync(path.join(dir, "ui-pwned.txt")), `${name} escaped to ${dir}`);
    rmSync(t.parent, { recursive: true });
  }
});

test("an invalid dependency name (../ in the graph) is refused", () => {
  const t = evilProject((item, reg) => {
    item.dependencies = ["../../index"];
    const idx = path.join(reg, "index.json"), j = JSON.parse(readFileSync(idx, "utf8")); j.items.push({ name: "../../index", type: "primitive", description: "x", dependencies: [], hash: "x" }); writeFileSync(idx, JSON.stringify(j));
  });
  refused(t, /invalid dependency name/);
  rmSync(t.parent, { recursive: true });
});

test("ui.json root outside the project is refused", () => {
  const parent = sandbox(), cwd = path.join(parent, "proj"); // private parent: no dependence on shared /tmp state
  mkdirSync(cwd); run(cwd, "init");
  const cfg = JSON.parse(read(cwd, "ui.json")); cfg.root = "../outside"; writeFileSync(path.join(cwd, "ui.json"), JSON.stringify(cfg));
  const r = run(cwd, "add", "button");
  assert.notEqual(r.status, 0); assert.match(r.stderr, /outside the target folder/);
  assert.ok(!existsSync(path.join(parent, "outside")));
  rmSync(parent, { recursive: true });
});

test("the untampered registry still installs (guards against over-blocking)", () => {
  const t = evilProject(() => {});
  const r = run(t.cwd, "add", "button");
  assert.equal(r.status, 0, r.stderr); assert.ok(existsSync(path.join(t.cwd, "components/ui/button.tsx")));
  rmSync(t.parent, { recursive: true });
});
