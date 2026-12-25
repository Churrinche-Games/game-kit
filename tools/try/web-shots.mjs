// Opens a web build in headless Chrome as a phone, drags a finger, and saves pictures: does it really run?
//   node tools/try/web-shots.mjs <url> <out prefix> [x,y x,y ...]
// The points are the drag, on a 540x960 screen. Writes <prefix>1.png (once loaded) and <prefix>2.png
// (after the drag), and prints what the game writes to the console. Node 22 or later (WebSocket).
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9333;
const [url, prefix, ...points] = process.argv.slice(2);
if (!prefix) {
  console.error("usage: web-shots.mjs <url> <out prefix> [x,y x,y ...]");
  process.exit(2);
}

const nap = (ms) => new Promise((done) => setTimeout(done, ms));
const chrome = spawn(CHROME, [
  "--headless=new", `--user-data-dir=${mkdtempSync(join(tmpdir(), "try-"))}`, "--no-first-run",
  "--ignore-certificate-errors", "--enable-unsafe-swiftshader", "--window-size=540,960",
  `--remote-debugging-port=${PORT}`, url,
], { stdio: "ignore" });
process.on("exit", () => chrome.kill());
setTimeout(() => { console.error("gave up after 55 s"); process.exit(1); }, 55000);

let page;
while (!page) {
  await nap(300);
  try {
    page = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((p) => p.type === "page");
  } catch {} // Chrome isn't up yet
}
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((done) => (socket.onopen = done));
let last = 0;
const waiting = {};
socket.onmessage = (message) => {
  const data = JSON.parse(message.data);
  if (data.id) waiting[data.id]?.(data.result);
  else if (data.method === "Runtime.consoleAPICalled")
    console.log("console", data.params.type, data.params.args.map((a) => a.value).join(" ").slice(0, 200));
};
const send = (method, params = {}) => new Promise((done) => {
  waiting[++last] = done;
  socket.send(JSON.stringify({ id: last, method, params }));
});
const shot = async (n) =>
  writeFileSync(`${prefix}${n}.png`, Buffer.from((await send("Page.captureScreenshot")).data, "base64"));
const touch = (type, at) => send("Input.dispatchTouchEvent", { type, touchPoints: at ? [at] : [] });

await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 540, height: 960, deviceScaleFactor: 1, mobile: true });
await send("Emulation.setTouchEmulationEnabled", { enabled: true });
await nap(15000);
await shot(1);
if (points.length) {
  const drag = points.map((point) => { const [x, y] = point.split(",").map(Number); return { x, y }; });
  await touch("touchStart", drag[0]);
  for (const at of drag.slice(1)) { await nap(60); await touch("touchMove", at); }
  await touch("touchEnd");
  await nap(1500);
  await shot(2);
}
process.exit(0);
