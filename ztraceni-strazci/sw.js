const CACHE = "zs2-255779e09084";
const FILES = ["./", "./assets/HavokPhysics-BqNY-4N9.wasm","./assets/buzzy-XZEdXuTz.glb","./assets/index-Coy6XKvR.js","./assets/index-DUuVoXs-.css","./assets/zippy-BGloWil8.glb","./icon-192.png","./icon-512.png","./index.html","./manifest.webmanifest"];
const install = async () => {
  // Verze z prvních dnů prototypu neuměly aktualizaci potvrdit, proto se nahradí hned.
  if ((await caches.keys()).some((k) => k.startsWith("zs-"))) self.skipWaiting();
  await (await caches.open(CACHE)).addAll(FILES.map((f) => new Request(f, { cache: "reload" })));
};
// "reload" obchází mezipaměť prohlížeče, jinak by se mohla smíchat stará stránka s novými soubory.
self.addEventListener("install", (e) => e.waitUntil(install()));
self.addEventListener("message", (e) => { if (e.data === "aktualizovat") self.skipWaiting(); });
// Nová verze naběhne po potvrzení hráčem nebo po zavření hry, nikdy uprostřed hraní.
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("zs") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true, ignoreVary: true })).then((hit) => hit || fetch(e.request)));
});
