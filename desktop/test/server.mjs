// Místní web s novou verzí pro zkoušku aktualizace, včetně stahování po částech.
import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { basename, join } from "node:path";
const [dir, port] = process.argv.slice(2);
createServer((q, r) => {
  const file = join(dir, basename(new URL(q.url, "http://x").pathname)); if (!existsSync(file)) return void r.writeHead(404).end();
  const size = statSync(file).size, m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range ?? ""), a = m ? Number(m[1]) : 0, b = m && m[2] ? Number(m[2]) : size - 1;
  r.writeHead(m ? 206 : 200, { "content-length": b - a + 1, "accept-ranges": "bytes", ...(m && { "content-range": `bytes ${a}-${b}/${size}` }) }); createReadStream(file, { start: a, end: b }).pipe(r);
}).listen(Number(port), "127.0.0.1");
