// Klinik-App Service Worker – hält alles für den Offline-Betrieb bereit.
const VERSION = "fb8a902a37";
// eigener Präfix je App, weil private App und Team-App dieselbe Domain nutzen
const PFX = "klinik-" + new URL(self.registration.scope).pathname.replace(/\W+/g, "") + "-";
const CACHE = PFX + VERSION;
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-180.png", "icon-512.png",
  "pdf.min.mjs", "pdf.worker.min.mjs", "key.json", "data/inhalt.bin", "version.json"];
const PDFS = ["data/p/31b3e7826c5d548b6f1a40ee.bin", "data/p/a09fd2e28b8409033856bd97.bin", "data/p/eb13c974015b4ffb9559b349.bin", "data/p/0fc6de6f0713401ee6e21f34.bin", "data/p/9e16db7223f8e90796d10c98.bin", "data/p/75ce3b54f460e6db32a7a894.bin", "data/p/fbbf233b7d549e1f0348ea09.bin", "data/p/8651d8620bbdc327c2403a9b.bin", "data/p/b1953ca5a26bfc27e2f8859e.bin", "data/p/9017e9bedf1f77a34fc5501a.bin", "data/p/9d6908ac76517a64f59c1842.bin", "data/p/9f4cd4dc583a83ee8fcf5f06.bin", "data/p/bf8b907cf01079914f716221.bin", "data/p/e57e6850893e7e411377821d.bin", "data/p/db3c567460da8fa7d1326ad2.bin"];

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })));
    // PDFs einzeln, damit ein Fehler nicht alles abbricht
    for (const u of PDFS) { try { await c.add(new Request(u, { cache: "reload" })); } catch (_) {} }
    self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE && (k.startsWith(PFX) || /^klinik-[0-9a-f]{10}$/.test(k) && PFX === "klinik-klinikapp-")) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // version.json immer frisch versuchen (zum Erkennen von Updates)
  if (url.pathname.endsWith("version.json")) {
    e.respondWith(fetch(e.request, { cache: "no-store" }).catch(() => caches.open(CACHE).then((c) => c.match(e.request))));
    return;
  }
  e.respondWith(
    caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request).then((r) => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return r;
    }))
  );
});
