#!/usr/bin/env node
// @ts-check
/**
 * Screenshots of a page at desktop and phone width, with the Chrome that is
 * already installed. Why it exists and the traps it gets around are in
 * docs/context/screenshots.md; `--help` has the usage.
 *
 * No dependencies on purpose: it drives Chrome over the DevTools protocol with
 * Node's own `WebSocket` and `fetch`, so it costs nothing to install and works
 * where the Playwright MCP's bundled browser isn't there.
 */
// Every `await` in a loop here is sequential on purpose: there is one tab, and
// each step —navigate, emulate, scroll, capture— needs the previous one done.
// Parallelising them would capture one page with another's viewport.
/* oxlint-disable no-await-in-loop */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";

const USAGE = `Usage: pnpm screenshot <route-or-url>... [options]

  <route-or-url>   /portfolio/ (resolved against --base) or a full URL

Options:
  --base <url>     Where routes are served. Default: http://localhost:4321
                   (start it with \`pnpm build && pnpm preview\` or \`pnpm dev\`)
  --widths <list>  Comma-separated widths. Default: 1440,390. Below 768 is
                   emulated as a phone: touch, no hover, mobile viewport.
  --hover <css>    Hover over this element before capturing (desktop widths).
  --full           The whole page, not just the first screen.
  --out <dir>      Where the PNGs go. Default: a folder in the OS temp dir.

Chrome is looked for in the usual places; set CHROME_PATH to override.`;

/** Below this width the viewport is emulated as a phone. */
const PHONE_BELOW = 768;

/** Height of the first screen for each kind of device. */
const HEIGHT = { desktop: 900, phone: 844 };

const CHROME_CANDIDATES = [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
];

/** @param {number} ms */
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** @param {string} message @returns {never} */
const die = (message) => {
  console.error(`✗ ${message}`);
  process.exit(1);
};

const { values: options, positionals: targets } = parseArgs({
  allowPositionals: true,
  options: {
    base: { type: "string", default: "http://localhost:4321" },
    widths: { type: "string", default: "1440,390" },
    hover: { type: "string" },
    full: { type: "boolean", default: false },
    out: { type: "string", default: join(tmpdir(), "site-screenshots") },
    help: { type: "boolean", short: "h", default: false },
  },
});

if (options.help || targets.length === 0) {
  console.log(USAGE);
  process.exit(options.help ? 0 : 1);
}

const widths = options.widths.split(",").map(Number);
if (widths.some((width) => !Number.isInteger(width) || width < 200)) {
  die(`--widths has to be a list of integers of at least 200: ${options.widths}`);
}

const chromePath =
  process.env.CHROME_PATH ?? CHROME_CANDIDATES.find((candidate) => existsSync(candidate));
if (!chromePath || !existsSync(chromePath)) {
  die("Chrome not found. Install it or point CHROME_PATH at its binary.");
}

// --- Chrome and the protocol ------------------------------------------------
// Port 0 lets Chrome pick a free one and write it to `DevToolsActivePort` in
// the profile: no fixed port that a previous run left busy.
const profile = mkdtempSync(join(tmpdir(), "screenshot-profile-"));
const chrome = spawn(
  chromePath,
  [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--no-first-run",
    "--no-default-browser-check",
    "--remote-debugging-port=0",
    `--user-data-dir=${profile}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);
const exited = new Promise((done) => chrome.once("exit", done));
// Chrome keeps writing to its profile for a moment after the signal: the
// directory is removed once the process is gone, never before.
const shutDown = async () => {
  chrome.kill();
  await exited;
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
};

/** @returns {Promise<string>} The page target's WebSocket URL. */
const pageSocketUrl = async () => {
  const portFile = join(profile, "DevToolsActivePort");
  for (let attempt = 0; attempt < 100; attempt++) {
    if (existsSync(portFile)) {
      const [port] = readFileSync(portFile, "utf8").split("\n");
      try {
        /** @type {{ type: string, webSocketDebuggerUrl: string }[]} */
        const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
        const page = list.find((target) => target.type === "page");
        if (page) return page.webSocketDebuggerUrl;
      } catch {
        // Not listening yet.
      }
    }
    await sleep(100);
  }
  throw new Error("Chrome didn't open its DevTools port in 10 s");
};

/**
 * @typedef {(method: string, params?: object) => Promise<any>} Send
 * @typedef {(event: string) => Promise<void>} Once
 */

/** @returns {Promise<{ send: Send, once: Once, close: () => void }>} */
const connect = async () => {
  const socket = new WebSocket(await pageSocketUrl());
  await new Promise((open) => socket.addEventListener("open", open, { once: true }));
  let lastId = 0;
  /** @type {Map<number, { resolve: (value: any) => void, reject: (error: Error) => void }>} */
  const pending = new Map();
  /** @type {Map<string, () => void>} */
  const waiting = new Map();
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(String(event.data));
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id) ?? {};
      pending.delete(message.id);
      if (message.error) reject?.(new Error(message.error.message));
      else resolve?.(message.result);
    } else if (message.method && waiting.has(message.method)) {
      waiting.get(message.method)?.();
      waiting.delete(message.method);
    }
  });
  return {
    send: (method, params = {}) =>
      new Promise((resolve, reject) => {
        const id = ++lastId;
        pending.set(id, { resolve, reject });
        socket.send(JSON.stringify({ id, method, params }));
      }),
    once: (event) => new Promise((resolve) => waiting.set(event, () => resolve())),
    close: () => socket.close(),
  };
};

/**
 * Runs an expression in the page and returns its value.
 *
 * @param {Send} send
 * @param {string} expression
 */
const evaluate = async (send, expression) => {
  const { result, exceptionDetails } = await send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? expression);
  return result.value;
};

// Scrolls the whole page in steps so every `loading="lazy"` image enters the
// viewport, waits for all of them, and goes back to the top. Without this a
// full-page capture shows blank boxes below the first screen.
const SETTLE_PAGE = `(async () => {
  const pause = (ms) => new Promise((done) => setTimeout(done, ms));
  for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) {
    scrollTo(0, y);
    await pause(60);
  }
  await Promise.all([...document.images].map((image) =>
    image.complete ? null : new Promise((done) => { image.onload = image.onerror = done; })));
  scrollTo(0, 0);
  await document.fonts.ready;
  await pause(150);
})()`;

/** @param {string} selector */
const centreOf = (selector) => `(() => {
  const element = document.querySelector(${JSON.stringify(selector)});
  if (!element) return null;
  const box = element.getBoundingClientRect();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
})()`;

/** @param {string} target */
const slug = (target) =>
  new URL(target).pathname.replace(/^\/+|\/+$/g, "").replace(/[^a-z0-9]+/gi, "-") || "home";

// --- The run ----------------------------------------------------------------
mkdirSync(options.out, { recursive: true });
const written = /** @type {string[]} */ ([]);
try {
  const { send, once, close } = await connect();
  await send("Page.enable");
  for (const target of targets) {
    const url = /^https?:\/\//.test(target) ? target : new URL(target, options.base).href;
    // Asked before Chrome navigates, because Chrome doesn't fail on a server
    // that isn't there: it renders its own error page, and that gets captured
    // as if it were the site. A 404 is still captured —the 404 page is a page
    // too— but said out loud.
    const response = await fetch(url).catch(() => null);
    if (!response) throw new Error(`${url} isn't reachable. Is the site being served?`);
    if (!response.ok) console.warn(`⚠ ${url} answered ${response.status}`);
    for (const width of widths) {
      const phone = width < PHONE_BELOW;
      const height = phone ? HEIGHT.phone : HEIGHT.desktop;
      await send("Emulation.setDeviceMetricsOverride", {
        width,
        height,
        deviceScaleFactor: phone ? 2 : 1,
        mobile: phone,
      });
      await send("Emulation.setTouchEmulationEnabled", { enabled: phone, maxTouchPoints: 5 });
      const loaded = once("Page.loadEventFired");
      const { errorText } = await send("Page.navigate", { url });
      if (errorText) throw new Error(`${url}: ${errorText}. Is the site being served?`);
      await loaded;
      await evaluate(send, SETTLE_PAGE);

      if (options.hover && !phone) {
        const point = await evaluate(send, centreOf(options.hover));
        if (!point) throw new Error(`--hover: nothing matches ${options.hover} on ${url}`);
        await send("Input.dispatchMouseEvent", { type: "mouseMoved", ...point });
        await sleep(400);
      }

      /** @type {Record<string, unknown>} */
      const capture = { format: "png" };
      if (options.full) {
        const { cssContentSize } = await send("Page.getLayoutMetrics");
        capture.captureBeyondViewport = true;
        capture.clip = { x: 0, y: 0, width, height: cssContentSize.height, scale: 1 };
      }
      const { data } = await send("Page.captureScreenshot", capture);
      const file = join(options.out, `${slug(url)}-${width}${options.full ? "-full" : ""}.png`);
      writeFileSync(file, Buffer.from(data, "base64"));
      written.push(file);
    }
  }
  close();
} catch (error) {
  await shutDown();
  die(error instanceof Error ? error.message : String(error));
}
await shutDown();
for (const file of written) console.log(file);
