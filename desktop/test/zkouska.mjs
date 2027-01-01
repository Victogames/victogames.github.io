// Spustí desktopovou aplikaci dvakrát a ověří start, pohyb a zachování uložené hry.
// Použití: node zkouska.mjs <program> [argumenty...]
// S AKTUALIZACE=1 počká na nabídku nové verze a klepne na ni. S POSTUP=1 ověří, že uložená hra zůstala.
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const [cmd, ...args] = process.argv.slice(2), PORT = 9333;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function session(work) {
  const app = spawn(cmd, [...args, `--remote-debugging-port=${PORT}`, "--enable-unsafe-swiftshader"], { stdio: "ignore" });
  let page;
  for (let i = 0; i < 60 && !page; i++) {
    await sleep(500);
    page = await fetch(`http://127.0.0.1:${PORT}/json`).then((r) => r.json()).then((l) => l.find((p) => p.type === "page" && p.url.startsWith("zs://"))).catch(() => undefined);
  }
  assert(page, "okno hry se neotevřelo");
  const ws = new WebSocket(page.webSocketDebuggerUrl), waiting = new Map();
  let id = 0;
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  ws.onmessage = (m) => { const d = JSON.parse(m.data); waiting.get(d.id)?.(d); };
  const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); assert(!r.result.exceptionDetails, JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
  const until = async (expression, what) => { for (let i = 0; i < 120; i++) { if (await run(expression)) return; await sleep(250); } throw new Error(`nenastalo: ${what}; stránka: ${await run("document.getElementById('load-text').textContent")}`); };
  await until("!!window.__zs && __zs.player.state === 'ground'", "start hry");
  await work(run, until);
  const closed = new Promise((r) => app.once("exit", r));
  void send("Browser.close");
  await Promise.race([closed, sleep(8000)]);
  if (app.exitCode === null) app.kill();
  await sleep(1000);
}
const count = "__zs.save.levels['zkusebni-hriste'].collected.length";
let before;
if (process.env.AKTUALIZACE) {
  await session(async (run, until) => {
    await until("!document.getElementById('update-title').hidden", "nabídka nové verze");
    void run("document.getElementById('update-title').click()").catch(() => undefined); await sleep(12000);
  });
  console.log("OK: hra nabídla novou verzi a spustila aktualizaci"); process.exit(0);
}
await session(async (run, until) => {
  before = await run(count); if (process.env.POSTUP) assert(before > 0, "aktualizace smazala postup");
  await run("__zs.player.teleport([18, 0.2, 0], 0)");
  await until("__zs.save.levels['zkusebni-hriste'].collected.includes('krystal-led-1')", "sebrání krystalu");
  before = await run(count);
  await sleep(1000);
});
await session(async (run) => assert.equal(await run(count), before, "postup se po restartu ztratil"));
console.log(`OK: aplikace se spustila, sebrala krystal a po restartu má ${before} krystal`);
