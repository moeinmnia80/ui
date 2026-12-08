// Release gate: inspects the REAL tarball, installs it into a clean project, and exercises what users (and agents) will run.
//   node scripts/check-package.mjs [--require-repository]
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, rmSync, readFileSync, writeFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";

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
/** List file names inside an npm tarball (gzip + ustar/pax). Reads the artifact itself, so it does not depend on npm's --json output shape. */
function readTarEntries(file) {
  const buf = gunzipSync(readFileSync(file)), names = [];
  let paxPath = null;
  for (let off = 0; off + 512 <= buf.length; ) {
    const h = buf.subarray(off, off + 512);
    if (h.every((b) => b === 0)) break;
    const field = (a, b) => { const s = h.subarray(a, b), z = s.indexOf(0); return s.subarray(0, z < 0 ? s.length : z).toString("utf8"); };
    const size = parseInt(field(124, 136).trim() || "0", 8), type = String.fromCharCode(h[156]);
    const body = buf.subarray(off + 512, off + 512 + size);
    if (type === "x") paxPath = /(?:^|\n)\d+ path=([^\n]*)\n/.exec(body.toString("utf8"))?.[1] ?? null;
    else if (type === "0" || type === "\0") {
      const prefix = field(345, 500), name = paxPath ?? (prefix ? `${prefix}/${field(0, 100)}` : field(0, 100));
      names.push(name.replace(/^package\//, "")); paxPath = null;
    }
    off += 512 + Math.ceil(size / 512) * 512;
  }
  return names;
}

// Pack once, for real. Every check below inspects/installs this exact tarball.
const tmp = mkdtempSync(path.join(tmpdir(), "ui-pkg-"));
process.on("exit", () => rmSync(tmp, { recursive: true, force: true }));
const packRun = npm(["pack", "--ignore-scripts", "--pack-destination", tmp], { cwd: repo });
const tgzName = readdirSync(tmp).find((f) => f.endsWith(".tgz"));
if (packRun.status !== 0 || !tgzName) {
  console.log(`FAIL npm pack produced no tarball (status ${packRun.status}): ${packRun.error?.message ?? ""}\n${packRun.stderr ?? ""}\n${packRun.stdout ?? ""}`);
  process.exit(1);
}
const tgz = path.join(tmp, tgzName);
const packedSize = statSync(tgz).size;
const files = readTarEntries(tgz);
const bad = files.filter((f) => /(^|\/)(tests?|tests-browser|node_modules|\.github|site|showcase|playground|demo|scripts)\//.test(f) || /\.(map|env)$|\.DS_Store$/.test(f));
check("tarball has no tests/site/playground/scripts/maps", bad.length === 0, bad.slice(0, 3).join(", "));
for (const must of ["package.json", "LICENSE", "README.md", "cli/bin.mjs", "mcp/server.mjs", "registry/index.json", "docs/llms.txt", "docs/llms-full.txt", "docs/skill/SKILL.md"])
  check(`tarball contains ${must}`, files.includes(must));
const index = JSON.parse(readFileSync(path.join(repo, "registry", "index.json"), "utf8")).items;
const missing = index.filter((i) => !files.includes(`registry/r/${i.name}.json`)).map((i) => i.name);
check(`all ${index.length} registry items are in the tarball`, missing.length === 0, missing.join(","));
check(`packed size ${packedSize} B within budget ${SIZE_BUDGET} B`, packedSize <= SIZE_BUDGET);

/* 3) install the real tarball in a clean project and use it like a user */
try {
  const proj = path.join(tmp, "proj");
  mkdirSync(proj, { recursive: true }); writeFileSync(path.join(proj, "package.json"), '{"name":"smoke","version":"1.0.0","private":true}');
  const inst = npm(["install", tgz, "--ignore-scripts", "--no-audit", "--no-fund"], { cwd: proj });
  const installed = readdirSync(path.join(proj, "node_modules")).filter((n) => !n.startsWith("."));
  const scoped = existsSync(path.join(proj, "node_modules/@moeinmnia")) ? readdirSync(path.join(proj, "node_modules/@moeinmnia")) : [];
  check("clean install adds exactly 1 package (no transitive deps)", inst.status === 0 && installed.join() === "@moeinmnia" && scoped.join() === "ui", `(node_modules: ${installed.join(",")}; exit ${inst.status})`);
  const binFile = path.join(proj, "node_modules/@moeinmnia/ui/cli/bin.mjs");
  // `npx pkg` == `npm exec -- pkg`. npm versions differ on how "do not download" is spelled, so probe equivalent forms and report which worked.
  const probes = [["--no-install"], ["--no"], []].map((flags) => ({ label: flags.join(" ") || "(no flag)", run: (args) => npm(["exec", ...flags, "--", "@moeinmnia/ui", ...args], { cwd: proj }) }));
  let viaNpm = null; const diag = [];
  for (const probe of probes) {
    const r = probe.run(["list"]);
    if (r.status === 0 && r.stdout.includes("popover")) { viaNpm = probe; break; }
    diag.push(`    npm exec ${probe.label}: exit ${r.status}${r.error ? " " + r.error.message : ""} ${(r.stderr || r.stdout || "").trim().replace(/\s+/g, " ").slice(0, 280)}`);
  }
  check("`npm exec -- @moeinmnia/ui list` (what npx runs) resolves the bin and works offline", !!viaNpm, viaNpm ? `(flags: ${viaNpm.label})` : `\n${diag.join("\n")}`);
  if (viaNpm && viaNpm !== probes[0]) warn(`this npm does not accept "--no-install" for exec; it worked with: ${viaNpm.label}`);
  // later steps use the npm route when it works, otherwise run the same file directly so the remaining checks still report
  const ui = (...args) => (viaNpm ? viaNpm.run(args) : sh(process.execPath, [binFile, ...args], { cwd: proj }));
  check("bin \"ui\" is linked into node_modules/.bin (npx picks the bin named like the package)", existsSync(path.join(proj, "node_modules/.bin", process.platform === "win32" ? "ui.cmd" : "ui")));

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
