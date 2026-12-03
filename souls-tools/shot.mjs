// Takes still pictures of the souls page in a hidden browser, at any size.
//
//   node souls-tools/shot.mjs --out phone.png --width 390 --height 844 --scale 2 --touch 1
//   node souls-tools/shot.mjs --out og.jpg --width 1200 --height 630 --path "index.html?card"
//   node souls-tools/shot.mjs --out soul.png --path "index.html#4203118557" --wait 9
//   node souls-tools/shot.mjs --out live.png --url "https://ssi.design/souls/#4203118557" --wait 12
//   node souls-tools/shot.mjs --out read.png --path "index.html#4203118557" --wait 9 --run "document.getElementById('read').click()"
//
// It needs Node 22 or later and Chrome or Edge. It installs nothing.

import { spawn } from "node:child_process";
import { createReadStream, existsSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const site = resolve(here, "../public"); // served as the site's root

const options = { out: "shot.png", width: 1280, height: 720, scale: 1, touch: 0, path: "index.html", wait: 4, run: "", after: 1, url: "" };
for (let i = 2; i < process.argv.length; i += 2) {
  const name = process.argv[i].replace(/^--/, "");
  if (!(name in options)) throw new Error(`Unknown option ${process.argv[i]}. Options: ${Object.keys(options).join(", ")}`);
  options[name] = typeof options[name] === "number" ? Number(process.argv[i + 1]) : process.argv[i + 1];
}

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

const TYPES = { ".html": "text/html; charset=utf-8", ".json": "application/json", ".jpg": "image/jpeg", ".md": "text/markdown; charset=utf-8", ".js": "text/javascript", ".svg": "image/svg+xml" };
const server = createServer((request, response) => {
  const path = normalize(join(site, decodeURIComponent(new URL(request.url, "http://x").pathname)));
  if (!path.startsWith(site) || !existsSync(path) || !statSync(path).isFile()) return response.writeHead(404).end();
  response.writeHead(200, { "content-type": TYPES[extname(path)] || "application/octet-stream" });
  createReadStream(path).pipe(response);
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const address = options.url || `http://127.0.0.1:${server.address().port}/souls/${options.path}`; // --url looks at the live site instead

const profile = mkdtempSync(join(tmpdir(), "souls-shot-"));
const browser = spawn(browserPath, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, `--window-size=${options.width},${options.height}`, "--hide-scrollbars", "--mute-audio", "--no-first-run", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11", "about:blank"]);
const debugAddress = await new Promise((found, failed) => {
  let seen = "";
  browser.stderr.on("data", (chunk) => {
    seen += chunk;
    const match = seen.match(/DevTools listening on (ws:\/\/\S+)/);
    if (match) found(match[1]);
  });
  setTimeout(() => failed(new Error("The browser did not start within 30 seconds.")), 30000);
});
const pages = await (await fetch(`http://127.0.0.1:${new URL(debugAddress).port}/json/list`)).json();
const socket = new WebSocket(pages.find((page) => page.type === "page").webSocketDebuggerUrl);
await new Promise((opened) => (socket.onopen = opened));
let nextId = 0;
const waiting = new Map();
const problems = [];
socket.onmessage = (message) => {
  const reply = JSON.parse(message.data);
  if (reply.method === "Runtime.exceptionThrown") problems.push(reply.params.exceptionDetails.exception?.description || reply.params.exceptionDetails.text);
  if (reply.method === "Runtime.consoleAPICalled" && reply.params.type === "error") problems.push(reply.params.args.map((a) => a.value || a.description).join(" "));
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
const sleep = (seconds) => new Promise((later) => setTimeout(later, seconds * 1000));

try {
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: options.width, height: options.height, deviceScaleFactor: options.scale, mobile: !!options.touch });
  if (options.touch) await send("Emulation.setTouchEmulationEnabled", { enabled: true });
  await send("Page.enable");
  await send("Page.navigate", { url: address });
  await sleep(options.wait);
  if (options.run) {
    const { result, exceptionDetails } = await send("Runtime.evaluate", { expression: options.run, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) problems.push(exceptionDetails.exception?.description || exceptionDetails.text);
    else if (result.value !== undefined) console.log("→", typeof result.value === "string" ? result.value : JSON.stringify(result.value));
    await sleep(options.after);
  }
  const jpeg = /\.jpe?g$/i.test(options.out);
  const { data } = await send("Page.captureScreenshot", jpeg ? { format: "jpeg", quality: 90 } : { format: "png" });
  writeFileSync(resolve(options.out), Buffer.from(data, "base64"));
  console.log(resolve(options.out));
  if (problems.length) console.log("Problems on the page:\n  " + problems.join("\n  "));
} finally {
  socket.close();
  browser.kill();
  server.close();
  setTimeout(() => {
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 400 });
    } catch {
      // The browser still holds its folder. It is in the temp folder, so the system clears it.
    }
  }, 800);
}
