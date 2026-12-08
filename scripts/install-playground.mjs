// Dogfood: install every registry item into ./playground with the real CLI.
import { rm, mkdir, readdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(repo, "playground");
const cli = path.join(repo, "cli", "bin.mjs");

await rm(dir, { recursive: true, force: true });
await mkdir(dir, { recursive: true });
const run = (...args) => execFileSync("node", [cli, ...args], { cwd: dir, stdio: "pipe" }).toString();

run("init", "--skin", "violet,soft,brutal,paper,glass");
const items = (await readdir(path.join(repo, "registry", "r"))).map((f) => f.replace(".json", ""));
run("add", ...items.filter((n) => !n.startsWith("skin-") && n !== "base"));
console.log(`playground: installed ${items.length} items`);
