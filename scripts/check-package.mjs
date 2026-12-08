// Release gate: inspects the REAL tarball, installs it into a clean project, and exercises what users (and agents) will run.
//   node scripts/check-package.mjs [--require-repository]
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, rmSync, readFileSync, writeFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(path.join(repo, "package.json"), "utf8"));
const requireRepository = process.argv.includes("--require-repository");
const SIZE_BUDGET = 400_000; // bytes, packed tarball

let failed = false;
const check = (name, ok, detail = "") => { failed ||= !ok; console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail ? " " + detail : ""}`); };
const warn = (msg) => console.log(`WARN ${msg}`);
// When we run inside `npm publish --dry-run`, npm exports npm_config_dry_run=true (and more) to children; the smoke test's own
// `npm install` would silently become a dry run. Children get a clean environment instead.
const cleanEnv = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^npm_(config|lifecycle|package|command)_?/i.test(k)));
const sh = (cmd, args, opts = {}) => spawnSync(cmd, args, { encoding: "utf8", timeout: 60_000, env: cleanEnv, ...opts });

/** Run npm without spawning "npm.cmd": on Windows, Node >= 20 refuses .cmd files without a shell (and "npm" alone is ENOENT). */
const npmCli = (() => {
  const fromEnv = process.env.npm_execpath;
  if (fromEnv && /npm-cli\.c?js$/.test(fromEnv) && existsSync(fromEnv)) return fromEnv;
  const bundled = path.join(path.dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js"); // official Windows layout
  return existsSync(bundled) ? bundled : null;
})();
const npm = (args, opts = {}) => (npmCli ? sh(process.execPath, [npmCli, ...args], opts) : sh("npm", args, { shell: process.platform === "win32", ...opts }));

/* 1) manifest hygiene */
const deps = ["dependencies", "peerDependencies", "optionalDependencies", "bundledDependencies"].filter((k) => pkg[k] && Object.keys(pkg[k]).length);
check("zero runtime dependencies in the manifest", deps.length === 0, deps.join(","));
const lifecycle = ["preinstall", "install", "postinstall", "prepare"].filter((k) => pkg.scripts?.[k]);
check("no install-time lifecycle scripts (supply-chain)", lifecycle.length === 0, lifecycle.join(","));
check("license field + LICENSE file", pkg.license === "MIT" && existsSync(path.join(repo, "LICENSE")));
check("publishConfig.access is public (scoped package)", pkg.publishConfig?.access === "public");
check("engines.node declared", /^>=\d+/.test(pkg.engines?.node ?? ""));
for (const [bin, rel] of Object.entries(pkg.bin ?? {})) {
  const file = path.join(repo, rel);
  check(`bin "${bin}" exists and has a node shebang`, existsSync(file) && readFileSync(file, "utf8").startsWith("#!/usr/bin/env node"));
}
if (!pkg.repository?.url) {
  const msg = "package.json has no repository.url — npm provenance / trusted publishing needs it to match your GitHub repo";
  if (requireRepository) check("repository.url present", false, msg); else warn(msg);
} else check("repository.url present", true);

/* 2) tarball contents (dry run, scripts disabled) */
const dryRun = npm(["pack", "--dry-run", "--json", "--ignore-scripts"], { cwd: repo });
if (dryRun.status !== 0) throw new Error(`npm pack --dry-run failed: ${dryRun.error?.message ?? dryRun.stderr}`);
const dry = JSON.parse(dryRun.stdout)[0];
const files = dry.files.map((f) => f.path);
const bad = files.filter((f) => /(^|\/)(tests?|tests-browser|node_modules|\.github|site|showcase|playground|demo|scripts)\//.test(f) || /\.(map|env)$|\.DS_Store$/.test(f));
check("tarball has no tests/site/playground/scripts/maps", bad.length === 0, bad.slice(0, 3).join(", "));
for (const must of ["package.json", "LICENSE", "README.md", "cli/bin.mjs", "mcp/server.mjs", "registry/index.json", "docs/llms.txt", "docs/llms-full.txt", "docs/skill/SKILL.md"])
  check(`tarball contains ${must}`, files.includes(must));
const index = JSON.parse(readFileSync(path.join(repo, "registry", "index.json"), "utf8")).items;
const missing = index.filter((i) => !files.includes(`registry/r/${i.name}.json`)).map((i) => i.name);
check(`all ${index.length} registry items are in the tarball`, missing.length === 0, missing.join(","));
check(`packed size ${dry.size} B within budget ${SIZE_BUDGET} B`, dry.size <= SIZE_BUDGET);

/* 3) install the real tarball in a clean project and use it like a user */
const tmp = mkdtempSync(path.join(tmpdir(), "ui-pkg-"));
try {
  const pack = npm(["pack", "--ignore-scripts", "--pack-destination", tmp], { cwd: repo });
  const tgz = path.join(tmp, pack.stdout.trim().split("\n").pop());
  const proj = path.join(tmp, "proj");
  mkdirSync(proj, { recursive: true }); writeFileSync(path.join(proj, "package.json"), '{"name":"smoke","version":"1.0.0","private":true}');
  const inst = npm(["install", tgz, "--ignore-scripts", "--no-audit", "--no-fund"], { cwd: proj });
  check("clean install adds exactly 1 package (no transitive deps)", /added 1 package/.test(inst.stdout + inst.stderr), (inst.stdout + inst.stderr).trim().split("\n").pop());
  const ui = (...args) => npm(["exec", "--no-install", "--", "@moeinmnia/ui", ...args], { cwd: proj }); // same resolution as `npx @moeinmnia/ui`

  check("`npx @moeinmnia/ui list` works offline from the tarball", ui("list").stdout.includes("popover"));
  check("`init` succeeds", ui("init").status === 0);
  const add = ui("add", "popover");
  check("`add popover` succeeds and pulls its dependencies", add.status === 0 && existsSync(path.join(proj, "components/ui/popover.tsx")) && existsSync(path.join(proj, "components/ui/primitives/use-floating-layer.ts")));
  check("`diff` reports everything in sync", /in sync/.test(ui("diff").stdout) && !/modified/.test(ui("diff").stdout));

  const lock = JSON.parse(readFileSync(path.join(proj, "ui.lock.json"), "utf8"));
  const sha = (t) => createHash("sha256").update(t.replace(/\r\n/g, "\n")).digest("hex");
  const lockedFiles = Object.values(lock.items).flatMap((i) => Object.entries(i.files));
  check("every installed file matches its sha256 in ui.lock.json", lockedFiles.length > 0 && lockedFiles.every(([f, h]) => sha(readFileSync(path.join(proj, f), "utf8")) === h), `(${lockedFiles.length} files)`);

  // installed source audit: only relative or React imports, none of the banned APIs
  const walk = (d) => readdirSync(d).flatMap((n) => (statSync(path.join(d, n)).isDirectory() ? walk(path.join(d, n)) : [path.join(d, n)]));
  const src = walk(path.join(proj, "components")).filter((f) => /\.(ts|tsx)$/.test(f));
  const specs = src.flatMap((f) => [...readFileSync(f, "utf8").matchAll(/(?:import|export)[^'"]*?from\s*["']([^"']+)["']|import\s*["']([^"']+)["']/g)].map((m) => m[1] ?? m[2]));
  const foreign = [...new Set(specs.filter((s) => !/^\.{1,2}\//.test(s) && !["react", "react/jsx-runtime", "react-dom"].includes(s)))];
  check("installed code imports only relative paths or React", foreign.length === 0, foreign.join(","));
  const banned = src.filter((f) => /\beval\s*\(|new Function\b|innerHTML|dangerouslySetInnerHTML/.test(readFileSync(f, "utf8")));
  check("installed code has no eval/new Function/innerHTML/dangerouslySetInnerHTML", banned.length === 0, banned.map((f) => path.basename(f)).join(","));

  // MCP server from the installed bin, over real stdio
  // POSIX: through the .bin symlink (the real npx path). Windows installs a .cmd shim, which cannot be spawned directly, so run the same file with node.
  const mcpFile = path.join(proj, "node_modules/@moeinmnia/ui/mcp/server.mjs");
  const mcp = (process.platform === "win32" ? (a) => sh(process.execPath, [mcpFile], a) : (a) => sh(path.join(proj, "node_modules/.bin/ui-mcp"), [], a))({
    input: ['{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18"}}', '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"install_command","arguments":{"names":["popover"]}}}'].join("\n") + "\n",
  });
  const replies = mcp.stdout.trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
  check("installed ui-mcp answers initialize + install_command", replies.length === 2 && replies[0].result?.serverInfo?.name === "moeinmnia-ui" && /add popover/.test(replies[1].result?.content?.[0]?.text ?? ""));

  // CLI security on the installed copy
  const before = readdirSync(tmp).join();
  const trav = ui("add", "../../evil");
  check("`add ../../evil` is rejected", trav.status !== 0 && readdirSync(tmp).join() === before);
  const regFile = path.join(proj, "node_modules/@moeinmnia/ui/registry/r/button.json");
  const tampered = JSON.parse(readFileSync(regFile, "utf8"));
  tampered.files[0].content += "\n// injected\n";
  writeFileSync(regFile, JSON.stringify(tampered));
  const t = ui("add", "button");
  check("tampered registry file is refused (sha256 mismatch) and nothing is written", t.status !== 0 && !existsSync(path.join(proj, "components/ui/button.tsx")), (t.stderr || t.stdout).trim().split("\n")[0]?.slice(0, 90));
} finally { rmSync(tmp, { recursive: true, force: true }); }

console.log(failed ? "\nPACKAGE CHECK FAILED" : "\npackage check passed");
process.exit(failed ? 1 : 0);
