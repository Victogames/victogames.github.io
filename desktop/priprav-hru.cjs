// Na webu zůstávají ještě soubory předchozí verze. Do instalačky patří jen to, co je v seznamu v sw.js.
const fs = require("node:fs"), path = require("node:path");
const [from, to] = process.argv.slice(2), list = [...fs.readFileSync(path.join(from, "sw.js"), "utf8").matchAll(/"\.\/([^"]+)"/g)].map((m) => m[1]);
if (!list.includes("index.html")) throw new Error("sw.js nemá seznam souborů");
fs.rmSync(to, { recursive: true, force: true });
for (const f of [...new Set([...list, "sw.js", "licence-knihoven.txt"])]) { fs.mkdirSync(path.dirname(path.join(to, f)), { recursive: true }); fs.copyFileSync(path.join(from, f), path.join(to, f)); }
console.log(`Hra: ${list.length} souborů`);
