// Čas sestavení: web chvíli po nahrání podává střídavě starou a novou verzi a podle něj se pozná, která je která.
const TIME = 1798740206550;
const CACHE = `zs2-${TIME}-b95e5191f4c3`;
const FILES = ["./", "./assets/HavokPhysics-BqNY-4N9.wasm","./assets/buzzy-XZEdXuTz.glb","./assets/cedule-CSpL-hNW.bin","./assets/cepice-BYNwF60m.webp","./assets/diamant-tyrkys-D_O88B7s.webp","./assets/diamanty-otaceni-B4kV-hcB.webp","./assets/dlazba-5D3bkloZ.webp","./assets/drevo-CoXOL8RV.webp","./assets/faustina-latin-700-normal-Qj8SH0F8.woff2","./assets/faustina-latin-ext-700-normal-CQHUdCMt.woff2","./assets/index-CtaHjcN5.js","./assets/index-DmgGMn_K.css","./assets/kamen-UyrXn_Z3.webp","./assets/klic-gGZzCYRB.webp","./assets/koruna-DHmw3rsO.webp","./assets/krunyr-CN_nP4E7.webp","./assets/kuze-CGiUtpZl.webp","./assets/kvitek-C7BHDrNk.webp","./assets/lak-BA8uop1W.webp","./assets/latka-C3XWRlk6.webp","./assets/led-HhAudNbK.webp","./assets/list-BprtYy3H.webp","./assets/lista-CTUvxnIu.webp","./assets/logo-ByzKW0eS.webp","./assets/masle-BGqNKimI.webp","./assets/mech-Bg_jyBB9.webp","./assets/motylek-DJXAza_I.webp","./assets/moucha-Cou8cp55.webp","./assets/nepratele-BOsjbPie.bin","./assets/obchod-Cmig1bQu.bin","./assets/polozka-B1F-IoO2.webp","./assets/priroda-DsyfpFG2.bin","./assets/prstynky-DeSRpK9U.webp","./assets/sala-BQXDGdYD.webp","./assets/snih-wOQuaVO9.webp","./assets/srdicko-BAF6GrCk.webp","./assets/srst-CsrLIpEO.webp","./assets/strazce-D3fkDf0i.bin","./assets/venecek-oqPo7_A5.webp","./assets/zdivo-DL683eWP.webp","./assets/zippy-Jlr8BrP4.glb","./assets/zlato-Czec_RkH.webp","./icon-192.png","./icon-512.png","./index.html","./manifest.webmanifest"];
const install = async () => {
  // Verze z prvních dnů prototypu neuměly aktualizaci potvrdit, proto se nahradí hned.
  if ((await caches.keys()).some((k) => k.startsWith("zs-"))) self.skipWaiting();
  // Starší verze nikdy nenahradí novější.
  if ((await caches.keys()).some((k) => Number(/^zs2-(\d+)-/.exec(k)?.[1] ?? 0) > TIME)) throw new Error("starší verze");
  // Stránka musí patřit k téhle verzi, jinak se instalace zahodí a zkusí později.
  const page = await (await fetch("./", { cache: "reload" })).text(), script = FILES.find((f) => /index-[^/]*\.js$/.test(f));
  if (!script || !page.includes(script)) throw new Error("web ještě nepodává celou novou verzi");
  await (await caches.open(CACHE)).addAll(FILES.map((f) => new Request(f, { cache: "reload" })));
};
// "reload" obchází mezipaměť prohlížeče, jinak by se mohla smíchat stará stránka s novými soubory.
self.addEventListener("install", (e) => e.waitUntil(install()));
self.addEventListener("message", (e) => { if (e.data === "aktualizovat") self.skipWaiting(); else if (e.data === "cas") e.ports[0]?.postMessage(TIME); });
// Nová verze naběhne po potvrzení hráčem nebo po zavření hry, nikdy uprostřed hraní.
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("zs") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true, ignoreVary: true })).then((hit) => hit || fetch(e.request)));
});
