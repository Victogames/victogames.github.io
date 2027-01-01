// Zamčený editor: soubory leží na webu zašifrované a rozšifrují se až tady, klíčem uloženým v zařízení po zadání hesla.
const ROOT = new URL("./", self.location.href).pathname, APP = `${ROOT}app/`, CACHE = "zippy-stavba";
let key = null, list = null;
const stored = () => new Promise((ok, no) => { const r = indexedDB.open("zippy-stavba", 1); r.onupgradeneeded = () => r.result.createObjectStore("klic"); r.onerror = () => no(r.error); r.onsuccess = () => { const db = r.result, q = db.transaction("klic").objectStore("klic").get("klic"); q.onsuccess = () => { db.close(); ok(q.result ?? null); }; q.onerror = () => { db.close(); no(q.error); }; }; });
const open = async (buffer) => crypto.subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(buffer, 0, 12) }, key, new Uint8Array(buffer, 12));
async function files(fresh) {
  if (fresh || !list) {
    const at = `${ROOT}data/seznam.bin`, kept = await caches.open(CACHE), r = await fetch(at, { cache: "no-cache" }).then((q) => { if (!q.ok) throw new Error(`seznam ${q.status}`); return q; }).catch(async (e) => { const old = await kept.match(at); if (old) return old; throw e; });
    /* Když síť vypadne, poslouží poslední známý seznam. */ await kept.put(at, r.clone()).catch(() => {}); list = JSON.parse(new TextDecoder().decode(await open(await r.arrayBuffer())));
    const names = new Set(Object.values(list).map((f) => f[0])), c = await caches.open(CACHE); for (const q of await c.keys()) if (!q.url.endsWith("/seznam.bin") && !names.has(q.url.split("/").pop())) await c.delete(q);
  }
  return list;
}
async function raw(name) {
  const url = `${ROOT}data/${name}`, c = await caches.open(CACHE), had = await c.match(url); if (had) return had.arrayBuffer();
  const r = await fetch(url); if (!r.ok) throw new Error(`${name} ${r.status}`); const copy = r.clone(); await c.put(url, copy).catch(() => {}); return r.arrayBuffer();
}
async function serve(request, path) {
  const page = request.mode === "navigate"; key = (await stored()) ?? null; if (!key) { list = null; return page ? Response.redirect(ROOT) : new Response("zamčeno", { status: 403 }); }
  if (path === "" || path.endsWith("/")) path += "index.html";
  let l; try { l = await files(page); } catch (e) { if (e.name === "OperationError") { list = null; return page ? Response.redirect(`${ROOT}#zamknout`) : new Response("zamčeno", { status: 403 }); } throw e; }
  const f = l[path]; if (!f) return new Response("není", { status: 404 }); return new Response(await open(await raw(f[0])), { headers: { "content-type": f[1], "cache-control": "no-store" } });
}
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => { const u = new URL(e.request.url); if (e.request.method === "GET" && u.origin === self.location.origin && u.pathname.startsWith(APP)) e.respondWith(serve(e.request, decodeURIComponent(u.pathname.slice(APP.length)))); });
