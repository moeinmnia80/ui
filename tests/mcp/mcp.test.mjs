import { test } from "node:test";
import assert from "node:assert/strict";
import { PassThrough } from "node:stream";
import { createServer, serve } from "../../mcp/server.mjs";

const s = createServer();
const call = (name, args) => s.handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } });
const body = (r) => JSON.parse(r.result.content[0].text);

test("initialize negotiates version and advertises only tools", async () => {
  const r = await s.handle({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26" } });
  assert.equal(r.result.protocolVersion, "2025-03-26");
  assert.deepEqual(Object.keys(r.result.capabilities), ["tools"]);
  const unknown = await s.handle({ jsonrpc: "2.0", id: 2, method: "initialize", params: { protocolVersion: "1999-01-01" } });
  assert.equal(unknown.result.protocolVersion, "2025-06-18");
});

test("notifications get no response", async () => {
  assert.equal(await s.handle({ jsonrpc: "2.0", method: "notifications/initialized" }), null);
});

test("unknown method -> -32601, invalid request -> -32600", async () => {
  assert.equal((await s.handle({ jsonrpc: "2.0", id: 3, method: "nope" })).error.code, -32601);
  assert.equal((await s.handle({ id: 4 })).error.code, -32600);
});

test("tools/list exposes four read-only tools", async () => {
  const r = await s.handle({ jsonrpc: "2.0", id: 1, method: "tools/list" });
  assert.deepEqual(r.result.tools.map((t) => t.name), ["list_items", "search_items", "get_item", "install_command"]);
});

test("search finds popover; list filters by type", async () => {
  assert.equal(body(await call("search_items", { query: "popover" }))[0].name, "popover");
  assert.ok(body(await call("list_items", { type: "skin" })).every((i) => i.type === "skin"));
});

test("get_item hides source unless asked", async () => {
  const plain = body(await call("get_item", { name: "button" }));
  assert.equal(plain.files[0].content, undefined);
  const full = body(await call("get_item", { name: "button", include_source: true }));
  assert.ok(full.files[0].content.length > 0);
});

test("install_command resolves dependencies first", async () => {
  const r = body(await call("install_command", { names: ["popover"] }));
  assert.equal(r.command, "npx @moeinmnia/ui add popover");
  assert.equal(r.willCopy.at(-1), "popover");
  assert.ok(r.willCopy.includes("use-floating-layer"));
});

test("path traversal and junk names are rejected as tool errors", async () => {
  for (const bad of ["../package", "a/b", "..", "BUTTON", "", "button\u0000", 5]) {
    const r = await call("get_item", { name: bad });
    assert.equal(r.result.isError, true, `accepted ${JSON.stringify(bad)}`);
  }
});

test("tool name lookup ignores prototype keys", async () => {
  const r = await s.handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "constructor", arguments: {} } });
  assert.equal(r.error.code, -32602);
});

test("stdio framing: parse error, batch, one line per message", async () => {
  const input = new PassThrough(), output = new PassThrough();
  const rl = serve({ input, output });
  const lines = [];
  output.on("data", (d) => lines.push(...String(d).split("\n").filter(Boolean)));
  input.write("{broken\n");
  input.write(JSON.stringify([{ jsonrpc: "2.0", id: 1, method: "ping" }, { jsonrpc: "2.0", id: 2, method: "ping" }]) + "\n");
  await new Promise((r) => setTimeout(r, 100));
  rl.close();
  assert.equal(JSON.parse(lines[0]).error.code, -32700);
  assert.equal(JSON.parse(lines[1]).length, 2);
});

test("starts when launched through a symlink (how npx / node_modules/.bin runs it)", async (t) => {
  const { symlinkSync, mkdtempSync, rmSync } = await import("node:fs");
  const { spawnSync } = await import("node:child_process");
  const { tmpdir } = await import("node:os");
  const { fileURLToPath } = await import("node:url");
  const real = fileURLToPath(new URL("../../mcp/server.mjs", import.meta.url));
  const dir = mkdtempSync(`${tmpdir()}/ui-mcp-link-`), link = `${dir}/ui-mcp`;
  try { symlinkSync(real, link); } catch (e) {
    rmSync(dir, { recursive: true });
    if (e.code === "EPERM") return t.skip("creating symlinks needs Developer Mode or admin on Windows");
    throw e;
  }
  const r = spawnSync("node", [link], { input: '{"jsonrpc":"2.0","id":1,"method":"ping"}\n', encoding: "utf8", timeout: 5000 });
  rmSync(dir, { recursive: true });
  assert.equal(r.stdout.trim(), '{"jsonrpc":"2.0","id":1,"result":{}}');
});
