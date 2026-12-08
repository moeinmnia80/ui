#!/usr/bin/env node
// @moeinmnia/ui MCP server — hand-written JSON-RPC 2.0 over stdio (newline-delimited). Zero dependencies.
// Read-only by design: reads registry JSON, never writes files, never executes registry code, no network, no telemetry.
import { readFile } from "node:fs/promises";
import { realpathSync } from "node:fs";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import path from "node:path";

const PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];
const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/; // also blocks path traversal ("../x", "a/b")
const DEFAULT_REGISTRY = fileURLToPath(new URL("../registry/", import.meta.url));

class RpcError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

const TOOLS = [
  {
    name: "list_items",
    description: "List registry items (name, type, description). Optionally filter by type.",
    inputSchema: { type: "object", properties: { type: { type: "string", enum: ["primitive", "component", "style", "skin"] } }, additionalProperties: false },
  },
  {
    name: "search_items",
    description: "Search items by words in name/description. Returns best matches first.",
    inputSchema: { type: "object", properties: { query: { type: "string", minLength: 1, maxLength: 100 } }, required: ["query"], additionalProperties: false },
  },
  {
    name: "get_item",
    description: "Get one item: description, dependencies, files, size budget, a11y notes, usage (if any). Set include_source to also get file contents.",
    inputSchema: { type: "object", properties: { name: { type: "string" }, include_source: { type: "boolean" } }, required: ["name"], additionalProperties: false },
  },
  {
    name: "install_command",
    description: "Return the one-line install command and the full dependency-ordered list of items that will be copied.",
    inputSchema: { type: "object", properties: { names: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 20 } }, required: ["names"], additionalProperties: false },
  },
];

export function createServer({ registry = DEFAULT_REGISTRY } = {}) {
  let indexCache;
  const readJson = async (rel) => JSON.parse(await readFile(path.join(registry, rel), "utf8"));
  const index = async () => (indexCache ??= (await readJson("index.json")).items);
  const assertName = (name) => {
    if (typeof name !== "string" || !NAME_RE.test(name)) throw new RpcError(-32602, `Invalid item name: ${JSON.stringify(name)}`);
  };
  const item = async (name) => {
    assertName(name);
    if (!(await index()).some((i) => i.name === name)) throw new RpcError(-32602, `Unknown item "${name}". Use list_items or search_items.`);
    return readJson(`r/${name}.json`);
  };
  const text = (value) => ({ content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }] });
  const toolError = (message) => ({ isError: true, content: [{ type: "text", text: message }] });

  const handlers = {
    async list_items({ type } = {}) {
      return text((await index()).filter((i) => !type || i.type === type).map(({ name, type, description }) => ({ name, type, description })));
    },
    async search_items({ query } = {}) {
      if (typeof query !== "string" || !query.trim()) throw new RpcError(-32602, "query must be a non-empty string");
      const words = query.toLowerCase().split(/\s+/).filter(Boolean);
      const scored = (await index())
        .map((i) => {
          const name = i.name.toLowerCase(), desc = i.description.toLowerCase();
          let score = 0;
          for (const w of words) { if (name === w) score += 10; else if (name.includes(w)) score += 5; if (desc.includes(w)) score += 1; }
          return { i, score };
        })
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score || a.i.name.localeCompare(b.i.name));
      return text(scored.slice(0, 10).map(({ i }) => ({ name: i.name, type: i.type, description: i.description })));
    },
    async get_item({ name, include_source = false } = {}) {
      const { hash, files, ...meta } = await item(name);
      return text({ ...meta, hash, files: files.map((f) => (include_source ? { name: f.name, hash: f.hash, content: f.content } : { name: f.name, hash: f.hash })) });
    },
    async install_command({ names } = {}) {
      if (!Array.isArray(names) || names.length === 0) throw new RpcError(-32602, "names must be a non-empty array");
      names.forEach(assertName);
      const ordered = [], seen = new Set();
      const visit = async (n) => {
        if (seen.has(n)) return;
        seen.add(n);
        for (const d of (await item(n)).dependencies) await visit(d);
        ordered.push(n);
      };
      for (const n of names) await visit(n);
      return text({ command: `npx @moeinmnia/ui add ${names.join(" ")}`, willCopy: ordered });
    },
  };

  /** Handle one parsed JSON-RPC message. Returns a response object, or null for notifications. */
  async function handle(msg) {
    const isRequest = msg && typeof msg === "object" && "id" in msg && typeof msg.method === "string";
    if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
      return { jsonrpc: "2.0", id: msg?.id ?? null, error: { code: -32600, message: "Invalid Request" } };
    }
    if (!isRequest) return null; // notification: never answer
    const reply = (result) => ({ jsonrpc: "2.0", id: msg.id, result });
    try {
      switch (msg.method) {
        case "initialize": {
          const wanted = msg.params?.protocolVersion;
          return reply({
            protocolVersion: PROTOCOL_VERSIONS.includes(wanted) ? wanted : PROTOCOL_VERSIONS[0],
            capabilities: { tools: {} },
            serverInfo: { name: "moeinmnia-ui", version: "0.1.0" },
          });
        }
        case "ping": return reply({});
        case "tools/list": return reply({ tools: TOOLS });
        case "tools/call": {
          const handler = Object.hasOwn(handlers, msg.params?.name) ? handlers[msg.params.name] : null;
          if (!handler) throw new RpcError(-32602, `Unknown tool: ${msg.params?.name}`);
          try { return reply(await handler(msg.params.arguments ?? {})); }
          catch (e) { if (e instanceof RpcError && e.code === -32602) return reply(toolError(e.message)); throw e; }
        }
        default: throw new RpcError(-32601, `Method not found: ${msg.method}`);
      }
    } catch (e) {
      if (e instanceof RpcError) return { jsonrpc: "2.0", id: msg.id, error: { code: e.code, message: e.message } };
      return { jsonrpc: "2.0", id: msg.id, error: { code: -32603, message: "Internal error" } };
    }
  }

  return { handle };
}

/** Wire the server to a pair of streams (stdin/stdout by default). Logs go to stderr only. */
export function serve({ input = process.stdin, output = process.stdout, registry } = {}) {
  const server = createServer({ registry });
  const rl = createInterface({ input, crlfDelay: Infinity });
  const send = (obj) => output.write(JSON.stringify(obj) + "\n");
  rl.on("line", async (line) => {
    if (!line.trim()) return;
    let msg;
    try { msg = JSON.parse(line); } catch { return send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }); }
    const batch = Array.isArray(msg);
    const out = [];
    for (const m of batch ? msg : [msg]) { const r = await server.handle(m); if (r) out.push(r); }
    if (out.length) send(batch ? out : out[0]);
  });
  return rl;
}

// argv[1] is the symlink in node_modules/.bin when launched via npx; import.meta.url is the real file, so compare real paths.
const isMain = (() => { try { return !!process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (isMain) serve();
