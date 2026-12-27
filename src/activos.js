// Activos del juego (UX-1). Cada `import x from "….webp"` llega aquí como
// su clave (tools/build.js la pone en vez del data URL) y src/cargador.js ya
// está bajando el paquete donde vive (inicio, calle o canal). Este módulo
// crea las <img> al momento (los módulos guardan la referencia) y les pone
// src cuando llega su paquete.
//
// El arranque espera inicio (y todo, si hay guardado). Tras el primer
// cuadro se bajan calle y canal; las pantallas que los usan los esperan con
// un aviso (conResto). Un tazo fuera de inicio solo entra al juego por esas
// pantallas (sobres, rivales, Canal 99, logros), así que lo demás ya puede
// dibujarlo cuando aparece.
const C = globalThis.tazosCarga;
const { grupos } = globalThis.TAZOS;
const enGrupo = (key) =>
  Object.keys(grupos).find((g) => key in grupos[g].items);
const pendientes = Object.fromEntries(Object.keys(grupos).map((g) => [g, []]));
const urls = {};
const abiertos = {};
const listos = new Set();

export function imagen(key) {
  const i = new Image();
  if (urls[key]) i.src = urls[key];
  else pendientes[enGrupo(key)].push([i, key]);
  return i;
}
// La URL (blob:) de un activo ya llegado, para <img> en el HTML del juego.
export const url = (key) => urls[key];

function abrir(name, arranque) {
  return (abiertos[name] ??= C.grupo(name, arranque).then(
    ({ bytes, items }) => {
      for (const [key, [at, n]] of Object.entries(items))
        urls[key] = URL.createObjectURL(
          new Blob([bytes.subarray(at, at + n)], { type: "image/webp" }),
        );
      const imgs = pendientes[name].map(([i, key]) => ((i.src = urls[key]), i));
      pendientes[name] = [];
      for (const el of document.querySelectorAll("img[data-activo]"))
        if (urls[el.dataset.activo] && !el.getAttribute("src"))
          imgs.push(((el.src = urls[el.dataset.activo]), el));
      return Promise.all(imgs.map((i) => i.decode())).then(() =>
        listos.add(name),
      );
    },
  ));
}
// Calle primero (sobres y rivales), luego Canal 99: de a uno, para que el
// primero no comparta la red con el segundo.
let cola = Promise.resolve();
const turnos = {};
function diferido(name) {
  if (abiertos[name]) return abiertos[name];
  if (!turnos[name]) {
    const turno = cola.catch(() => {}).then(() => abrir(name));
    cola = turnos[name] = turno;
  }
  return turnos[name];
}

// Las imágenes que el arranque espera.
export const loaded = Promise.all([
  abrir("inicio", true),
  ...(C.todo ? C.diferidos.map((g) => abrir(g, true)) : []),
]);

// El arranque del juego: lo que antes era un Promise.all en game.js, con
// cada promesa contada como etapa en la barra. Tras el primer cuadro baja
// lo diferido y después registra el service worker, para que su precarga
// salga de la caché HTTP y no compita con la primera descarga.
export function arranque(lista) {
  C.etapas(lista.length);
  const todo = Promise.all(lista.map((p) => p.then((v) => (C.etapa(), v))));
  // Si el arranque falla, game.js lo dice en el loader (booted).
  todo.then(
    () =>
      requestAnimationFrame(() =>
        setTimeout(() => {
          void Promise.allSettled(C.diferidos.map(diferido)).then(registrar);
        }, 300),
      ),
    () => {},
  );
  return todo;
}

function registrar() {
  if (
    "serviceWorker" in navigator &&
    (location.protocol === "https:" || location.hostname === "localhost")
  )
    navigator.serviceWorker.register("sw.js").catch(() => {});
}

// Envuelve una pantalla que usa lo diferido. Si todavía no llega, muestra
// el aviso con su avance y abre la pantalla al terminar; sin señal, lo dice
// y un toque recarga (la versión nueva, si un deploy dejó viejo este HTML).
export function conResto(abre, texto = "Juntando los tazos…", g = ["calle"]) {
  return (...args) => {
    if (g.every((n) => listos.has(n))) return abre(...args);
    if (document.getElementById("sintoniza")) return;
    const aviso = document.createElement("div");
    aviso.id = "sintoniza";
    aviso.setAttribute("role", "status");
    aviso.innerHTML = `<span>${texto}</span><div class="barra"><i></i></div>`;
    document.body.append(aviso);
    const t = setInterval(
      () => aviso.style.setProperty("--avance", C.progreso(g)),
      100,
    );
    Promise.all(g.map(diferido))
      .then(() => {
        aviso.remove();
        abre(...args);
      })
      .catch(() => {
        aviso.classList.add("failed");
        aviso.querySelector("span").textContent =
          "Sin señal · toca para reintentar";
        aviso.onclick = () => location.reload();
      })
      .finally(() => clearInterval(t));
  };
}
// Canal 99 y logros usan los dos paquetes diferidos.
export const conCanal = (abre) =>
  conResto(abre, "Sintonizando Canal 99…", C.diferidos);
