// Service worker de Tazos. build.js pone el hash del build en CACHE:
// cada deploy cambia este archivo, el navegador instala la caché nueva y borra la vieja.
const CACHE = "tazos-VERSION";
// UX-1: build.js pone aquí los archivos con hash en el nombre (a/…): juego,
// Rapier y los paquetes de arte, Canal 99 incluido, para jugar offline.
// Son inmutables: si una caché anterior ya tiene uno, se copia sin bajarlo.
const ACTIVOS = [];
// C2: los paquetes que no se precargan para todos (el del Club). No se
// bajan al instalar: se guardan cuando el juego los pide (fetch, abajo) y,
// si una caché anterior ya tiene uno, pasa a la nueva sin bajarlo.
const OPCIONALES = [];
const FILES = [
  "./",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-180.png",
];
async function precache() {
  const c = await caches.open(CACHE);
  await Promise.all([
    c.addAll(FILES.map((f) => new Request(f, { cache: "reload" }))),
    // Sin `reload`: el juego ya los bajó en esta visita y la caché HTTP
    // (inmutable, ver vercel.json) los entrega sin volver a la red.
    ...ACTIVOS.map(async (f) => {
      const hit = await caches.match(f);
      return hit ? c.put(f, hit) : c.add(f);
    }),
    ...OPCIONALES.map(async (f) => {
      const hit = await caches.match(f);
      if (hit) await c.put(f, hit);
    }),
  ]);
}
self.addEventListener("install", (e) => {
  e.waitUntil(precache());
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
// Un paquete opcional que el juego pidió: se guarda para jugar sin red.
async function guardar(request) {
  const r = await fetch(request);
  if (r.ok) {
    const copia = r.clone();
    // Sin esperar: la respuesta sigue su curso; si no se guarda, se pide
    // otra vez la próxima.
    caches
      .open(CACHE)
      .then((c) => c.put(request, copia))
      .catch(() => {});
  }
  return r;
}
self.addEventListener("fetch", (e) => {
  if (
    e.request.method !== "GET" ||
    new URL(e.request.url).origin !== location.origin
  )
    return;
  // La página de privacidad no es el juego: siempre de la red, sin guardarla.
  if (new URL(e.request.url).pathname.endsWith("/privacidad.html")) return;
  const opcional = OPCIONALES.some((f) => e.request.url.endsWith("/" + f));
  e.respondWith(
    caches
      .match(e.request.mode === "navigate" ? "./" : e.request, {
        ignoreSearch: true,
      })
      .then((hit) => hit || (opcional ? guardar(e.request) : fetch(e.request))),
  );
});
