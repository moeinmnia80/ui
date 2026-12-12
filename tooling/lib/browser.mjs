// One way to start a browser for every check, on every OS.
//  1. CHROME_PATH (any Chrome/Chromium/Edge executable) wins.
//  2. Windows/macOS: the Chrome or Edge you already have installed.
//  3. Linux/CI: the Chromium bundled by @sparticuz/chromium (a Linux-only binary).
import { existsSync } from "node:fs";
import puppeteer from "puppeteer-core";

const env = process.env;
const CANDIDATES = {
  win32: [
    `${env.PROGRAMFILES}\\Google\\Chrome\\Application\\chrome.exe`,
    `${env["PROGRAMFILES(X86)"]}\\Google\\Chrome\\Application\\chrome.exe`,
    `${env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`,
    `${env.PROGRAMFILES}\\Microsoft\\Edge\\Application\\msedge.exe`,
    `${env["PROGRAMFILES(X86)"]}\\Microsoft\\Edge\\Application\\msedge.exe`,
  ],
  darwin: [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
  ],
};

export async function launchBrowser() {
  const local = env.CHROME_PATH || (CANDIDATES[process.platform] ?? []).find((p) => p && existsSync(p));
  if (local) return puppeteer.launch({ executablePath: local, headless: true });
  if (process.platform === "win32" || process.platform === "darwin")
    throw new Error("No Chrome/Edge found. Install one, or set CHROME_PATH to its executable.");
  const { default: chromium } = await import("@sparticuz/chromium");
  return puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: "shell" });
}
