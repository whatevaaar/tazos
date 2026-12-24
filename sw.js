// Service worker de Tazos. build.js pone el hash del build en CACHE:
// cada deploy cambia este archivo, el navegador instala la caché nueva y borra la vieja.
const CACHE = "tazos-VERSION";
const FILES = [
  "./",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-180.png",
];
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) =>
        c.addAll(FILES.map((f) => new Request(f, { cache: "reload" }))),
      ),
  );
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (e) => {
  if (
    e.request.method !== "GET" ||
    new URL(e.request.url).origin !== location.origin
  )
    return;
  e.respondWith(
    caches
      .match(e.request.mode === "navigate" ? "./" : e.request, {
        ignoreSearch: true,
      })
      .then((hit) => hit || fetch(e.request)),
  );
});
