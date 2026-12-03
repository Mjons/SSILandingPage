// Renders the guided tour of the souls page to a video file.
//
//   node souls-tools/tour/render.mjs
//   node souls-tools/tour/render.mjs --fps 30 --out draft.mp4
//
// It needs Node 22 or later, ffmpeg on the PATH, and Chrome or Edge. It
// installs nothing. It opens its own hidden browser, plays the tour one
// frame at a time, and hands each frame to ffmpeg, so the video is smooth
// however long each frame takes to draw.

import { spawn } from "node:child_process";
import { createReadStream, existsSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const site = resolve(here, "../../public"); // served as the site's root

// ── Options ──────────────────────────────────────────────────────────
const options = { fps: 60, width: 1280, height: 720, scale: 1.5, out: join(here, "souls-tour.mp4"), seconds: 0 };
for (let i = 2; i < process.argv.length; i += 2) {
  const name = process.argv[i].replace(/^--/, "");
  if (!(name in options)) throw new Error(`Unknown option ${process.argv[i]}. Options: ${Object.keys(options).join(", ")}`);
  options[name] = name === "out" ? resolve(process.argv[i + 1]) : Number(process.argv[i + 1]);
}
const pixels = [Math.round(options.width * options.scale), Math.round(options.height * options.scale)];

// ── The browser ──────────────────────────────────────────────────────
const browsers = [
  process.env.CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
];
const browserPath = browsers.find((path) => path && existsSync(path));
if (!browserPath) throw new Error("No Chrome or Edge found. Set CHROME to the browser's full path.");

// ── A small server for the site's own files ── ─────────────────────
const TYPES = { ".html": "text/html; charset=utf-8", ".json": "application/json", ".jpg": "image/jpeg", ".md": "text/markdown; charset=utf-8", ".js": "text/javascript", ".svg": "image/svg+xml" };
const server = createServer((request, response) => {
  const path = normalize(join(site, decodeURIComponent(new URL(request.url, "http://x").pathname)));
  if (!path.startsWith(site) || !existsSync(path) || !statSync(path).isFile()) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { "content-type": TYPES[extname(path)] || "application/octet-stream" });
  createReadStream(path).pipe(response);
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const address = `http://127.0.0.1:${server.address().port}/souls/index.html?tour=render`;

// ── Start the browser and talk to it ─────────────────────────────────
const profile = mkdtempSync(join(tmpdir(), "souls-tour-"));
const browser = spawn(browserPath, [
  "--headless=new",
  "--remote-debugging-port=0",
  `--user-data-dir=${profile}`,
  `--window-size=${options.width},${options.height}`,
  "--hide-scrollbars",
  "--mute-audio",
  "--no-first-run",
  "--enable-gpu",
  "--ignore-gpu-blocklist",
  "--use-angle=d3d11",
  "about:blank",
]);
// The browser prints the address to reach it on once it is up.
const debugAddress = await new Promise((found, failed) => {
  let seen = "";
  browser.stderr.on("data", (chunk) => {
    seen += chunk;
    const match = seen.match(/DevTools listening on (ws:\/\/\S+)/);
    if (match) found(match[1]);
  });
  browser.on("exit", () => failed(new Error("The browser closed before it could be reached.\n" + seen)));
  setTimeout(() => failed(new Error("The browser did not start within 30 seconds.")), 30000);
});
const port = new URL(debugAddress).port;
const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const socket = new WebSocket(pages.find((page) => page.type === "page").webSocketDebuggerUrl);
await new Promise((opened, failed) => {
  socket.onopen = opened;
  socket.onerror = () => failed(new Error("Could not connect to the browser."));
});
let nextId = 0;
const waiting = new Map();
socket.onmessage = (message) => {
  const reply = JSON.parse(message.data);
  if (!waiting.has(reply.id)) return;
  const { done, failed } = waiting.get(reply.id);
  waiting.delete(reply.id);
  reply.error ? failed(new Error(reply.error.message)) : done(reply.result);
};
const send = (method, params = {}) =>
  new Promise((done, failed) => {
    waiting.set(++nextId, { done, failed });
    socket.send(JSON.stringify({ id: nextId, method, params }));
  });
// Run something in the page and bring back what it returns.
const inPage = async (expression) => {
  const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
  return result.value;
};

let encoder = null;
try {
  await send("Emulation.setDeviceMetricsOverride", { width: options.width, height: options.height, deviceScaleFactor: options.scale, mobile: false });
  await send("Page.enable");
  await send("Page.navigate", { url: address });
  // Wait for the page, its fonts, the written life and the paintings.
  for (let tries = 0; ; tries++) {
    if (await inPage("!!window.__tour").catch(() => false)) break;
    if (tries > 200) throw new Error("The page did not load. It needs WebGL2.");
    await new Promise((later) => setTimeout(later, 100));
  }
  await inPage("window.__tour.ready");
  console.log(`Drawing with: ${await inPage("(() => { const g = document.createElement('canvas').getContext('webgl2'); const x = g.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'unknown'; })()")}`);

  // ── The encoder ────────────────────────────────────────────────────
  encoder = spawn(
    "ffmpeg",
    ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(options.fps), "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", "15", "-pix_fmt", "yuv420p", "-movflags", "+faststart", options.out],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const encoded = new Promise((done, failed) => {
    encoder.on("error", () => failed(new Error("ffmpeg could not be started. Is it on the PATH?")));
    encoder.on("exit", (code) => (code === 0 ? done() : failed(new Error(`ffmpeg stopped with code ${code}.`))));
  });

  // ── Frame by frame ─────────────────────────────────────────────────
  const limit = options.seconds ? Math.round(options.seconds * options.fps) : Infinity;
  const began = Date.now();
  let frames = 0;
  for (let done = false; !done && frames < limit; frames++) {
    done = await inPage(`window.__tour.step(${options.fps})`);
    const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 97, optimizeForSpeed: true });
    if (!encoder.stdin.write(Buffer.from(data, "base64"))) await new Promise((drained) => encoder.stdin.once("drain", drained));
    if (frames % options.fps === 0) {
      const each = (Date.now() - began) / (frames + 1) / 1000;
      process.stdout.write(`\r${(frames / options.fps).toFixed(0)}s of video drawn, ${each.toFixed(2)}s a frame   `);
    }
  }
  encoder.stdin.end();
  await encoded;
  console.log(`\n${options.out}\n${pixels.join(" x ")}, ${options.fps} frames a second, ${(frames / options.fps).toFixed(1)} seconds, drawn in ${((Date.now() - began) / 60000).toFixed(1)} minutes.`);
} finally {
  if (encoder && encoder.exitCode === null) encoder.kill();
  socket.close();
  browser.kill();
  server.close();
  // The browser can hold its folder for a moment after it closes.
  setTimeout(() => {
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 400 });
    } catch {
      // The browser still holds its folder. It is in the temp folder, so the system clears it.
    }
  }, 800);
}
